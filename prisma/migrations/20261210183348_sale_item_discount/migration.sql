-- AlterTable
ALTER TABLE "SaleItem" ADD COLUMN     "discount" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- ─── One-time correction: share past register discounts with consignors ───────
-- Until now a discount on the whole sale came off the store's half only: the
-- consignor was credited their split of the full tag price. From now on the
-- discount is shared. For past, un-refunded sales that had a discount, record each
-- line's share of it and add a correcting "Discount share" credit (negative) so the
-- consignor's balance and total earned reflect what the item really sold for.
-- (Past sales didn't record how much of a discount was loyalty points, so the
-- whole discount is treated as shared.) The correction has no itemId, so editing
-- the item later never mistakes it for a manual sale credit.

UPDATE "SaleItem" si
SET "discount" = LEAST(si."price", ROUND((si."price" * s."discountAmount" / s."subtotal")::numeric, 2)::double precision)
FROM "Sale" s
WHERE si."saleId" = s."id"
  AND s."discountAmount" > 0
  AND s."subtotal" > 0
  AND si."refundedAt" IS NULL;

WITH lines AS (
  SELECT si."saleId", i."consignorId", i."title", si."discount", si."splitPercent",
         ROUND((si."price" * si."splitPercent" / 100)::numeric, 2) AS old_credit,
         ROUND(((si."price" - si."discount") * si."splitPercent" / 100)::numeric, 2) AS new_credit
  FROM "SaleItem" si
  JOIN "Item" i ON i."id" = si."itemId"
  WHERE si."discount" > 0
    AND si."refundedAt" IS NULL
    AND i."type" = 'CONSIGNED'
    AND i."consignorId" IS NOT NULL
),
ins AS (
  INSERT INTO "LedgerEntry" ("id", "consignorId", "saleId", "type", "amount", "note", "createdAt")
  SELECT gen_random_uuid()::text, "consignorId", "saleId", 'SALE_CREDIT'::"LedgerType",
         (new_credit - old_credit)::double precision,
         'Discount share on sale of "' || "title" || '" — $' || to_char("discount", 'FM999990.00') || ' of the register discount, ' || "splitPercent" || '% split',
         NOW()
  FROM lines
  WHERE new_credit <> old_credit
  RETURNING "consignorId", "amount"
)
UPDATE "Consignor" c
SET "balance" = c."balance" + t.total
FROM (SELECT "consignorId", SUM("amount") AS total FROM ins GROUP BY "consignorId") t
WHERE c."id" = t."consignorId";
