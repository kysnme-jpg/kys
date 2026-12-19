import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";
import { formatPhone } from "@/lib/phone";

// Blank optional fields arrive as "" from the form — treat them as absent so
// e.g. an empty email doesn't fail .email() validation.
const emptyToUndef = (v: unknown) => (v === "" ? undefined : v);

const createConsignorSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.preprocess(emptyToUndef, z.string().email().optional()),
  phone: z.preprocess(emptyToUndef, z.string().optional()),
  address: z.preprocess(emptyToUndef, z.string().optional()),
  splitPercent: z.number().min(0).max(100).default(50),
  notes: z.preprocess(emptyToUndef, z.string().optional()),
  portalEnabled: z.boolean().default(true),
  payoutMethod: z.preprocess(emptyToUndef, z.enum(["CHECK", "CASH", "ACH", "ZELLE", "CASHAPP"]).optional()),
  zelleHandle: z.preprocess(emptyToUndef, z.string().optional()),
  cashAppHandle: z.preprocess(emptyToUndef, z.string().optional()),
  unsoldPreference: z.preprocess(emptyToUndef, z.enum(["PICKUP", "DONATE", "CONTINUE"]).optional()),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const storeId = (session.user as any).storeId;
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";

  const consignors = await db.consignor.findMany({
    where: {
      storeId,
      ...(search && {
        OR: [
          { firstName: { contains: search, mode: "insensitive" } },
          { lastName: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
        ],
      }),
    },
    include: {
      _count: { select: { items: true } },
    },
    omit: { portalPassword: false }, // read only to report whether a login exists
    orderBy: { lastName: "asc" },
  });
  // Per-consignor counts for the list's "Show" dropdown: items still in the
  // store, ones past their consignment period, and ones asked back via the portal.
  const ids = consignors.map((c) => c.id);
  const countBy = async (where: object) => {
    const g = await db.item.groupBy({ by: ["consignorId"], where: { storeId, consignorId: { in: ids }, status: "ACTIVE", ...where }, _count: { _all: true } });
    return new Map(g.map((r) => [r.consignorId, r._count._all]));
  };
  const [inStore, expired, askedBack] = ids.length
    ? await Promise.all([countBy({}), countBy({ expiresAt: { lt: new Date() } }), countBy({ returnRequestedAt: { not: null } })])
    : [new Map(), new Map(), new Map()];
  // Never send the hash — only whether a portal login has been set up.
  const safeConsignors = consignors.map(({ portalPassword, ...c }) => ({
    ...c,
    portalLoginSet: !!portalPassword,
    inStoreCount: inStore.get(c.id) || 0,
    expiredCount: expired.get(c.id) || 0,
    returnRequestedCount: askedBack.get(c.id) || 0,
  }));

  return NextResponse.json({ consignors: safeConsignors });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createConsignorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  }
  const storeId = (session.user as any).storeId;

  // Possible duplicate? Same email, phone, or first + last name as someone already
  // here. The page shows who and offers "Add anyway" (allowDuplicate: true).
  if (body.allowDuplicate !== true) {
    const d = parsed.data;
    const phone = d.phone ? formatPhone(d.phone) : null;
    const matches = await db.consignor.findMany({
      where: {
        storeId,
        OR: [
          ...(d.email ? [{ email: { equals: d.email.trim(), mode: "insensitive" as const } }] : []),
          ...(phone ? [{ phone }] : []),
          { firstName: { equals: d.firstName.trim(), mode: "insensitive" as const }, lastName: { equals: d.lastName.trim(), mode: "insensitive" as const } },
        ],
      },
      select: { id: true, firstName: true, lastName: true, email: true, phone: true, _count: { select: { items: true } } },
      take: 5,
    });
    if (matches.length) {
      return NextResponse.json({
        error: "This looks like a consignor you already have.",
        duplicates: matches.map((m) => ({
          id: m.id, name: `${m.firstName} ${m.lastName}`.trim(), email: m.email, phone: m.phone, items: m._count.items,
          same: [
            d.email && m.email && m.email.toLowerCase() === d.email.trim().toLowerCase() ? "email" : "",
            phone && m.phone === phone ? "phone" : "",
            m.firstName.toLowerCase() === d.firstName.trim().toLowerCase() && m.lastName.toLowerCase() === d.lastName.trim().toLowerCase() ? "name" : "",
          ].filter(Boolean),
        })),
      }, { status: 409 });
    }
  }

  const consignor = await db.consignor.create({
    data: { ...parsed.data, storeId },
  });

  return NextResponse.json(consignor, { status: 201 });
}
