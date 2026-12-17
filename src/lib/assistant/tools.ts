import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { db } from "@/lib/db";
import { dayRange, todayIn } from "@/lib/day-range";
import { lineCredit } from "@/lib/sale-discount";
import { payoutEstimate } from "@/lib/payout-estimate";

// The Store Assistant's tools. Every one is READ-ONLY and limited to the signed-in
// staffer's store: the assistant can look things up and suggest, never change
// anything. Results are compact JSON (capped) so answers stay quick and cheap.

const MAX_CHARS = 14000;
const out = (data: unknown) => {
  const s = JSON.stringify(data);
  return s.length > MAX_CHARS ? s.slice(0, MAX_CHARS) + ' …(truncated — narrow the search for the rest)"' : s;
};
const money = (n: number) => Math.round(n * 100) / 100;
const daysSince = (d: Date | string) => Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
const fullName = (c?: { firstName: string; lastName: string } | null) => (c ? `${c.firstName} ${c.lastName}`.trim() : null);
const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export function storeTools(storeId: string, timeZone: string) {
  const range = (from: string, to: string) => ({ gte: dayRange(from, timeZone).start, lt: dayRange(to, timeZone).end });

  const storeOverview = betaZodTool({
    name: "store_overview",
    description: "A snapshot of the store right now: items in the store and online, consignors and how much is owed to them, today's and this month's sales, new website requests and upcoming drop-off appointments. Use it for general 'how are we doing' questions.",
    inputSchema: z.object({}),
    run: async () => {
      const today = todayIn(timeZone);
      const monthStart = `${today.slice(0, 7)}-01`;
      const [active, online, consignors, owed, todaySales, monthSales, newRequests, appts] = await Promise.all([
        db.item.count({ where: { storeId, status: "ACTIVE" } }),
        db.item.count({ where: { storeId, status: "ACTIVE", listedOnline: true } }),
        db.consignor.count({ where: { storeId } }),
        db.consignor.aggregate({ where: { storeId, balance: { gt: 0 } }, _sum: { balance: true }, _count: true }),
        db.sale.aggregate({ where: { storeId, createdAt: range(today, today) }, _sum: { total: true, refundedAmount: true }, _count: true }),
        db.sale.aggregate({ where: { storeId, createdAt: range(monthStart, today) }, _sum: { total: true, refundedAmount: true }, _count: true }),
        db.siteRequest.count({ where: { storeId, status: "NEW" } }),
        db.consignAppointment.count({ where: { storeId, date: { gte: new Date(`${today}T00:00:00Z`), lt: new Date(Date.parse(`${today}T00:00:00Z`) + 8 * 86400000) } } }),
      ]);
      return out({
        today,
        itemsInStore: active, itemsOnWebsite: online, consignors,
        owedToConsignors: { total: money(owed._sum.balance ?? 0), consignorsOwed: owed._count },
        salesToday: { count: todaySales._count, totalIncludingTax: money((todaySales._sum.total ?? 0) - (todaySales._sum.refundedAmount ?? 0)) },
        salesThisMonth: { count: monthSales._count, totalIncludingTax: money((monthSales._sum.total ?? 0) - (monthSales._sum.refundedAmount ?? 0)) },
        newWebsiteRequests: newRequests,
        dropOffAppointmentsNext7Days: appts,
      });
    },
  });

  const findItems = betaZodTool({
    name: "find_items",
    description: "Search the inventory. Filter by words in the title/brand/SKU/size/description, status, consignor name, how long it has been in the store, or marked-down items. Use min_days_in_store to find items that have sat a while (markdown or pick-up candidates). Returns the total count and up to `limit` items.",
    inputSchema: z.object({
      text: z.string().max(80).optional().describe("Words to look for, e.g. 'leather jacket' or 'Tesoro'"),
      status: z.enum(["ACTIVE", "SOLD", "RETURNED", "DONATED", "EXPIRED", "ANY"]).optional().describe("Default ACTIVE (in the store)"),
      consignor: z.string().max(80).optional().describe("Part of the consignor's name"),
      min_days_in_store: z.number().int().min(0).max(3650).optional(),
      marked_down_only: z.boolean().optional(),
      sort: z.enum(["newest", "oldest", "price_high", "price_low"]).optional(),
      limit: z.number().int().min(1).max(50).optional(),
    }),
    run: async (i) => {
      const status = i.status ?? "ACTIVE";
      const words = (i.text || "").trim().split(/\s+/).filter(Boolean).slice(0, 5);
      const where = {
        storeId,
        ...(status !== "ANY" ? { status } : {}),
        ...(i.min_days_in_store ? { createdAt: { lte: new Date(Date.now() - i.min_days_in_store * 86400000) } } : {}),
        ...(i.consignor ? { consignor: { OR: i.consignor.trim().split(/\s+/).map((w) => ({ OR: [{ firstName: { contains: w, mode: "insensitive" as const } }, { lastName: { contains: w, mode: "insensitive" as const } }] })) } } : {}),
        AND: words.map((w) => ({ OR: ["title", "brand", "sku", "size", "description"].map((f) => ({ [f]: { contains: w, mode: "insensitive" as const } })) })),
      };
      const orderBy = i.sort === "oldest" ? { createdAt: "asc" as const } : i.sort === "price_high" ? { price: "desc" as const } : i.sort === "price_low" ? { price: "asc" as const } : { createdAt: "desc" as const };
      let rows = await db.item.findMany({
        where, orderBy, take: i.marked_down_only ? 500 : (i.limit ?? 20),
        select: { title: true, brand: true, size: true, sku: true, price: true, originalPrice: true, status: true, createdAt: true, soldAt: true, listedOnline: true, type: true, consignor: { select: { firstName: true, lastName: true } } },
      });
      if (i.marked_down_only) rows = rows.filter((r) => r.originalPrice != null && r.originalPrice > r.price + 0.004).slice(0, i.limit ?? 20);
      const total = i.marked_down_only ? rows.length : await db.item.count({ where });
      return out({
        total,
        items: rows.map((r) => ({
          title: r.title, brand: r.brand, size: r.size, sku: r.sku, price: r.price,
          ...(r.originalPrice != null && r.originalPrice > r.price + 0.004 ? { wasPrice: r.originalPrice } : {}),
          status: r.status, daysInStore: daysSince(r.createdAt), ...(r.soldAt ? { soldOn: r.soldAt.toISOString().slice(0, 10) } : {}),
          onWebsite: r.listedOnline, consignor: r.type === "OWNED" ? "store-owned" : fullName(r.consignor),
        })),
      });
    },
  });

  const consignorLookup = betaZodTool({
    name: "consignor_lookup",
    description: "Everything about one consignor (search by part of their name): contact, split, balance owed now, total earned, items in the store and sold, oldest items, last payout, and the estimated payout if everything in the store sells at today's prices. Returns up to 5 matches.",
    inputSchema: z.object({ name: z.string().min(1).max(80) }),
    run: async ({ name }) => {
      const words = name.trim().split(/\s+/).slice(0, 4);
      const matches = await db.consignor.findMany({
        where: { storeId, AND: words.map((w) => ({ OR: [{ firstName: { contains: w, mode: "insensitive" as const } }, { lastName: { contains: w, mode: "insensitive" as const } }, { email: { contains: w, mode: "insensitive" as const } }] })) },
        take: 5,
        select: {
          id: true, firstName: true, lastName: true, email: true, phone: true, splitPercent: true, balance: true, createdAt: true, payoutMethod: true, unsoldPreference: true,
          items: { select: { id: true, title: true, brand: true, size: true, status: true, price: true, originalPrice: true, splitPercent: true, createdAt: true, fees: { where: { chargedAt: null }, select: { label: true, amount: true } } } },
          payouts: { orderBy: { createdAt: "desc" }, take: 1, select: { amount: true, createdAt: true, method: true, status: true } },
        },
      });
      if (!matches.length) return out({ matches: 0, note: "No consignor with that name." });
      const result = [];
      for (const c of matches) {
        const earned = await db.ledgerEntry.aggregate({ where: { consignorId: c.id, type: "SALE_CREDIT" }, _sum: { amount: true } });
        const est = payoutEstimate(c.items, c.splitPercent);
        const active = c.items.filter((i) => i.status === "ACTIVE").sort((a, b) => +a.createdAt - +b.createdAt);
        result.push({
          name: fullName(c), email: c.email, phone: c.phone, splitPercent: c.splitPercent, memberSince: c.createdAt.toISOString().slice(0, 10),
          balanceOwedNow: money(c.balance), totalEarned: money(earned._sum.amount ?? 0),
          itemsInStore: active.length, itemsSold: c.items.filter((i) => i.status === "SOLD").length,
          estimatedPayoutIfAllSell: money(Math.max(0, c.balance) + est.totalNet), shareOfItemsInStore: est.totalNet, markedDown: est.markedDown,
          oldestItemsInStore: active.slice(0, 5).map((i) => ({ title: i.title, size: i.size, price: i.price, daysInStore: daysSince(i.createdAt) })),
          lastPayout: c.payouts[0] ? { amount: c.payouts[0].amount, date: c.payouts[0].createdAt.toISOString().slice(0, 10), method: c.payouts[0].method, status: c.payouts[0].status } : null,
          payoutMethod: c.payoutMethod, whenItemsDontSell: c.unsoldPreference,
        });
      }
      return out({ matches: result.length, consignors: result });
    },
  });

  const listConsignors = betaZodTool({
    name: "list_consignors",
    description: "List consignors, e.g. who is owed money (sort 'owed'), who has the most items in the store, or the newest.",
    inputSchema: z.object({
      sort: z.enum(["owed", "items_in_store", "newest"]).optional(),
      owed_only: z.boolean().optional().describe("Only consignors with a balance owed"),
      limit: z.number().int().min(1).max(50).optional(),
    }),
    run: async (i) => {
      const rows = await db.consignor.findMany({
        where: { storeId, ...(i.owed_only ? { balance: { gt: 0 } } : {}) },
        select: { firstName: true, lastName: true, balance: true, splitPercent: true, createdAt: true, _count: { select: { items: { where: { status: "ACTIVE" } } } } },
        orderBy: i.sort === "newest" ? { createdAt: "desc" } : i.sort === "owed" || !i.sort ? { balance: "desc" } : undefined,
        take: i.sort === "items_in_store" ? 500 : (i.limit ?? 20),
      });
      const list = rows.map((r) => ({ name: fullName(r), balanceOwed: money(r.balance), itemsInStore: r._count.items, splitPercent: r.splitPercent, memberSince: r.createdAt.toISOString().slice(0, 10) }));
      if (i.sort === "items_in_store") list.sort((a, b) => b.itemsInStore - a.itemsInStore);
      return out({ total: await db.consignor.count({ where: { storeId, ...(i.owed_only ? { balance: { gt: 0 } } : {}) } }), consignors: list.slice(0, i.limit ?? 20) });
    },
  });

  const salesReport = betaZodTool({
    name: "sales_report",
    description: "Sales between two dates (inclusive, store's local days): number of sales and items, subtotal, discounts, tax, refunds and net, optionally grouped by day, consignor (with what each consignor earned), brand or payment method. Register sales only.",
    inputSchema: z.object({
      from: dateKey.describe("YYYY-MM-DD"),
      to: dateKey.describe("YYYY-MM-DD"),
      group_by: z.enum(["none", "day", "consignor", "brand", "payment_method"]).optional(),
    }),
    run: async ({ from, to, group_by }) => {
      const sales = await db.sale.findMany({
        where: { storeId, createdAt: range(from, to) },
        select: {
          createdAt: true, subtotal: true, discountAmount: true, taxAmount: true, total: true, refundedAmount: true, paymentMethod: true,
          items: { select: { price: true, discount: true, splitPercent: true, refundedAt: true, item: { select: { title: true, brand: true, type: true, consignor: { select: { firstName: true, lastName: true } } } } } },
        },
        take: 5000,
      });
      const sum = (f: (s: (typeof sales)[number]) => number) => money(sales.reduce((a, s) => a + f(s), 0));
      const totals = {
        sales: sales.length, itemsSold: sales.reduce((a, s) => a + s.items.filter((l) => !l.refundedAt).length, 0),
        subtotal: sum((s) => s.subtotal), discounts: sum((s) => s.discountAmount), tax: sum((s) => s.taxAmount),
        totalCollected: sum((s) => s.total), refunds: sum((s) => s.refundedAmount), net: sum((s) => s.total - s.refundedAmount),
      };
      const groups = new Map<string, { key: string; items: number; sales: number; consignorEarned?: number }>();
      const add = (key: string, sales = 0, earned = 0) => {
        const g = groups.get(key) ?? { key, items: 0, sales: 0, ...(group_by === "consignor" ? { consignorEarned: 0 } : {}) };
        g.items++; g.sales = money(g.sales + sales); if (g.consignorEarned !== undefined) g.consignorEarned = money(g.consignorEarned + earned);
        groups.set(key, g);
      };
      if (group_by && group_by !== "none") {
        for (const s of sales) {
          if (group_by === "day") { groups.set(todayIn(timeZone, s.createdAt), { ...(groups.get(todayIn(timeZone, s.createdAt)) ?? { key: todayIn(timeZone, s.createdAt), items: 0, sales: 0 }) }); const g = groups.get(todayIn(timeZone, s.createdAt))!; g.items += s.items.length; g.sales = money(g.sales + s.total - s.refundedAmount); continue; }
          if (group_by === "payment_method") { const k = s.paymentMethod; const g = groups.get(k) ?? { key: k, items: 0, sales: 0 }; g.items += s.items.length; g.sales = money(g.sales + s.total - s.refundedAmount); groups.set(k, g); continue; }
          for (const l of s.items) {
            if (l.refundedAt) continue;
            const net = l.price - (l.discount || 0);
            if (group_by === "brand") add(l.item.brand || "(no brand)", net);
            else add(l.item.type === "OWNED" ? "Store-owned" : fullName(l.item.consignor) || "(no consignor)", net, l.item.type === "OWNED" ? 0 : lineCredit(l.price, l.discount || 0, l.splitPercent));
          }
        }
      }
      const grouped = [...groups.values()].sort((a, b) => (group_by === "day" ? a.key.localeCompare(b.key) : b.sales - a.sales)).slice(0, 40);
      return out({ from, to, totals, ...(grouped.length ? { groups: grouped } : {}), note: group_by === "consignor" || group_by === "brand" ? "Group 'sales' = item price after its share of any discount, before tax." : undefined });
    },
  });

  const websiteRequests = betaZodTool({
    name: "website_requests",
    description: "Booking and item-hold requests sent from the website (status NEW = not answered yet).",
    inputSchema: z.object({ status: z.enum(["NEW", "DONE", "ANY"]).optional(), limit: z.number().int().min(1).max(50).optional() }),
    run: async (i) => {
      const rows = await db.siteRequest.findMany({
        where: { storeId, ...(i.status && i.status !== "ANY" ? { status: i.status } : { status: "NEW" }) },
        orderBy: { createdAt: "desc" }, take: i.limit ?? 20,
        select: { kind: true, service: true, stylist: true, itemTitle: true, date: true, time: true, firstName: true, lastName: true, email: true, phone: true, note: true, status: true, createdAt: true },
      });
      return out({ requests: rows.map((r) => ({ ...r, date: r.date?.toISOString().slice(0, 10) ?? null, sent: r.createdAt.toISOString().slice(0, 10), createdAt: undefined })) });
    },
  });

  const appointments = betaZodTool({
    name: "dropoff_appointments",
    description: "Consignment drop-off appointments booked between two dates (inclusive).",
    inputSchema: z.object({ from: dateKey, to: dateKey }),
    run: async ({ from, to }) => {
      const rows = await db.consignAppointment.findMany({
        where: { storeId, date: { gte: new Date(`${from}T00:00:00Z`), lte: new Date(`${to}T00:00:00Z`) } },
        orderBy: [{ date: "asc" }, { slot: "asc" }], take: 100,
        select: { date: true, slot: true, startTime: true, name: true, phone: true, email: true, note: true },
      });
      const SLOTS = ["12:00", "12:45", "1:30", "2:15"];
      return out({ appointments: rows.map((r) => ({ date: r.date.toISOString().slice(0, 10), time: r.startTime || SLOTS[r.slot] || null, name: r.name, phone: r.phone, email: r.email, note: r.note })) });
    },
  });

  return [storeOverview, findItems, consignorLookup, listConsignors, salesReport, websiteRequests, appointments];
}
