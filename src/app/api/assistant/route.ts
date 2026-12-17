import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireInternal } from "@/lib/authz";
import { rateLimit } from "@/lib/rate-limit";
import { todayIn } from "@/lib/day-range";
import { storeTools } from "@/lib/assistant/tools";

export const runtime = "nodejs";
export const maxDuration = 120;

// POST /api/assistant — the Store Assistant (More → Assistant). Owners and
// managers ask questions in plain English; Claude answers by calling READ-ONLY
// lookups into this store's data (src/lib/assistant/tools.ts). It never changes
// anything. The chat history lives in the browser and is sent with each turn.

const Body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(6000) })).min(1).max(30),
});

const SYSTEM = (storeName: string, today: string, timeZone: string) => `You are the Store Assistant for ${storeName}, a women's and men's consignment boutique. You help the owner and managers understand their store: inventory, consignors, sales, payouts, website requests and drop-off appointments.

Today is ${today} (store time zone ${timeZone}). "This week" means Monday to today; "this month" means the 1st to today.

How you work:
- Answer from the store's data using your tools. Never guess or invent numbers, names or items; if the tools don't have it, say so.
- You can only look things up. You cannot change anything (prices, payouts, items, messages). When the user wants something done, explain where to do it in the platform, e.g. "Open the consignor's page → Payout tab", "Inventory → edit the item → change the price", "Payouts → Issue payout", "Website → Requests".
- When asked for suggestions (what to mark down, who to call, who to pay), look up the facts first, then suggest clearly and briefly why.
- Money is US dollars; write it like $1,234.50. Dates like Dec 13, 2026.
- Keep answers short and easy to scan: a one-line answer first, then a few "- " bullet points if useful. You may use **bold**. No tables, no headings.
- Consignor contact details are private: share them only when the user asks for them.`;

export async function POST(req: NextRequest) {
  const g = await requireInternal(req);
  if (!g.ok) return g.res;
  const actor = g.actor;
  if (actor.role !== "owner" && actor.role !== "manager") {
    return NextResponse.json({ error: "The Store Assistant is for owners and managers." }, { status: 403 });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "The Store Assistant isn't set up yet (ANTHROPIC_API_KEY is missing in Railway)." }, { status: 503 });
  }
  if (!rateLimit(`assistant:${actor.userId}`, 60, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "That's a lot of questions in an hour — please try again a little later." }, { status: 429 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const messages = parsed.data.messages;
  if (messages[0].role !== "user" || messages[messages.length - 1].role !== "user") {
    return NextResponse.json({ error: "Invalid conversation" }, { status: 400 });
  }

  const store = await db.store.findUnique({ where: { id: actor.storeId }, select: { name: true, timezone: true } });
  const timeZone = store?.timezone || "America/New_York";

  try {
    const client = new Anthropic();
    const final = await client.beta.messages.toolRunner({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      max_iterations: 10,
      output_config: { effort: "medium" },
      // If Claude declines a request, retry it on a fallback model automatically.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      cache_control: { type: "ephemeral" },
      system: SYSTEM(store?.name || "the store", todayIn(timeZone), timeZone),
      tools: storeTools(actor.storeId, timeZone),
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    });

    if (final.stop_reason === "refusal") {
      return NextResponse.json({ reply: "Sorry — I can't help with that one. Try asking about your items, consignors, sales or payouts." });
    }
    const reply = final.content
      .filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n\n")
      .trim();
    if (final.stop_reason === "tool_use" || !reply) {
      return NextResponse.json({ reply: "That one needed more digging than I could finish — could you ask a narrower question (for example one consignor, or one week)?" });
    }
    return NextResponse.json({ reply });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "The AI service is busy right now — try again in a minute." }, { status: 429 });
    }
    if (err instanceof Anthropic.AuthenticationError) {
      return NextResponse.json({ error: "The AI key in Railway (ANTHROPIC_API_KEY) isn't working." }, { status: 503 });
    }
    if (err instanceof Anthropic.APIError) {
      console.error("[assistant] API error", err.status, err.message);
      return NextResponse.json({ error: "The AI service had a problem — please try again." }, { status: 502 });
    }
    console.error("[assistant]", err);
    return NextResponse.json({ error: "Something went wrong — please try again." }, { status: 500 });
  }
}
