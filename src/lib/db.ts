import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { formatPhone } from "@/lib/phone";

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }
  const adapter = new PrismaPg({ connectionString });
  const client = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    // Password hashes are never returned by a query unless it explicitly opts
    // in with `omit: { ...: false }` — so no API response can leak one by
    // accident, including routes written later.
    omit: {
      user: { passwordHash: true },
      consignor: { portalPassword: true },
    },
  });
  // Every phone number is saved as 443-815-1047, whichever screen it came from.
  const fix = (data: any) => {
    if (Array.isArray(data)) data.forEach(fix);
    else if (data && typeof data === "object" && typeof data.phone === "string") data.phone = formatPhone(data.phone);
  };
  // A new item remembers the price it was first tagged at, so a markdown later
  // shows as "was $150 → $75" (on the consignor's Payout tab and portal).
  const firstPrice = (data: any) => {
    if (Array.isArray(data)) data.forEach(firstPrice);
    else if (data && typeof data === "object" && typeof data.price === "number" && data.originalPrice === undefined) data.originalPrice = data.price;
  };
  return client.$extends({
    query: {
      $allModels: {
        create({ model, args, query }) { fix((args as any).data); if (model === "Item") firstPrice((args as any).data); return query(args); },
        createMany({ model, args, query }) { fix((args as any).data); if (model === "Item") firstPrice((args as any).data); return query(args); },
        update({ args, query }) { fix((args as any).data); return query(args); },
        updateMany({ args, query }) { fix((args as any).data); return query(args); },
        upsert({ args, query }) { fix((args as any).create); fix((args as any).update); return query(args); },
      },
    },
  }) as unknown as PrismaClient;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function getClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}

// Lazy proxy: the real PrismaClient (which requires DATABASE_URL and a driver
// adapter) is constructed on first property access — never at import time. This
// lets `next build` evaluate route modules during page-data collection without a
// database connection, while runtime calls get a fully configured client.
export const db = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getClient();
    const value = (client as any)[prop];
    return typeof value === "function" ? value.bind(client) : value;
  },
});
