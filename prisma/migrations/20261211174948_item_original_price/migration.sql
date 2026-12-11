-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "originalPrice" DOUBLE PRECISION;

-- Existing items start from their current price (earlier markdowns weren't recorded).
UPDATE "Item" SET "originalPrice" = "price" WHERE "originalPrice" IS NULL;
