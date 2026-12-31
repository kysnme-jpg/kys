import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureWebsiteCategories } from "@/lib/site";
import { WEBSITE_DEPARTMENTS } from "@/lib/site-content";
import { guessWebsiteCategory, WEBSITE_CATEGORY_SLUGS } from "@/lib/website-sort";

export const runtime = "nodejs";

const MODEL = "claude-opus-5-5";
const MAX_ITEMS = 120;

const bodySchema = z.object({ ids: z.array(z.string()).min(1).max(MAX_ITEMS) });

const SECTIONS = WEBSITE_DEPARTMENTS.flatMap((d) => d.children.map(([name, slug]) => `${slug} — ${name}`)).join("\n");

const SYSTEM = `You sort a consignment boutique's inventory into the sections of its online shop. For each item, choose the one section a shopper would look in, from this list (answer with the slug before the dash):

${SECTIONS}

Decide men's vs women's from the item type, brand, cut and sizing: men's suit/jacket sizes look like 40R or 42L and men's shirts like 16 34/35; tuxedos, sport coats, neckties and cufflinks are men's; dresses, skirts, blouses, gowns and heels are women's. Brands that make only menswear (e.g. Jos. A. Bank, Pal Zileri, Brooks Brothers suits) are men's. Suits, blazers and tuxedo jackets go in Suits & Blazers. Handbags, belts, scarves and costume jewelry go in Accessories; gold, sterling, diamond or pearl jewelry goes in Fine Jewelry. Set "sure" to false when the text doesn't make the section clear.`;

const Answer = z.object({
  items: z.array(z.object({
    id: z.string(),
    section: z.string().describe("One section slug from the list"),
    sure: z.boolean(),
  })),
});

type Suggestion = { categoryId: string | null; slug: string | null; source: "current" | "ai" | "guess" | "none"; sure: boolean };

// POST /api/site/categorize { ids } — suggest a website section for each item
// (staff confirm before anything changes).
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const storeId = (session.user as any).storeId;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: `Choose 1–${MAX_ITEMS} items` }, { status: 400 });

  await ensureWebsiteCategories(storeId);
  const [items, cats] = await Promise.all([
    db.item.findMany({
      where: { id: { in: parsed.data.ids }, storeId },
      select: { id: true, title: true, brand: true, size: true, description: true, category: { select: { slug: true } } },
    }),
    db.category.findMany({ where: { storeId, slug: { in: WEBSITE_CATEGORY_SLUGS } }, select: { id: true, slug: true } }),
  ]);
  const idOf = new Map(cats.map((c) => [c.slug, c.id]));

  const out: Record<string, Suggestion> = {};
  const toSort: typeof items = [];
  for (const it of items) {
    const current = it.category?.slug;
    if (current && idOf.has(current)) out[it.id] = { categoryId: idOf.get(current)!, slug: current, source: "current", sure: true };
    else toSort.push(it);
  }

  // Ask Claude for the rest; fall back to the keyword guess for anything it
  // doesn't answer (or when AI isn't set up).
  let ai: Record<string, { slug: string; sure: boolean }> = {};
  let aiUsed = false;
  if (toSort.length && process.env.ANTHROPIC_API_KEY) {
    try {
      const client = new Anthropic();
      const list = toSort.map((it) => JSON.stringify({ id: it.id, title: it.title, brand: it.brand, size: it.size, description: (it.description || "").slice(0, 300) })).join("\n");
      const response = await client.beta.messages.parse({
        model: MODEL,
        max_tokens: 16000,
        // A declined request is retried on a fallback model in the same call.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format: betaZodOutputFormat(Answer) },
        system: SYSTEM,
        messages: [{ role: "user", content: `Sort these items (one JSON object per line):\n${list}` }],
      });
      if (response.stop_reason !== "refusal" && response.parsed_output) {
        aiUsed = true;
        for (const a of response.parsed_output.items) {
          const slug = a.section.trim().toLowerCase().split(/\s/)[0];
          if (WEBSITE_CATEGORY_SLUGS.includes(slug)) ai[a.id] = { slug, sure: a.sure };
        }
      }
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) console.warn("[site/categorize] rate limited; using keyword guesses");
      else if (err instanceof Anthropic.APIError) console.error(`[site/categorize] API error ${err.status}:`, err.message);
      else console.error("[site/categorize] failed:", err instanceof Error ? err.message : err);
      ai = {};
    }
  }

  for (const it of toSort) {
    const a = ai[it.id];
    if (a && idOf.has(a.slug)) { out[it.id] = { categoryId: idOf.get(a.slug)!, slug: a.slug, source: "ai", sure: a.sure }; continue; }
    const g = guessWebsiteCategory(it);
    out[it.id] = g && idOf.has(g) ? { categoryId: idOf.get(g)!, slug: g, source: "guess", sure: false } : { categoryId: null, slug: null, source: "none", sure: false };
  }

  return NextResponse.json({ suggestions: out, ai: aiUsed });
}
