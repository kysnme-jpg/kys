-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "retailPrice" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "SiteContent" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteContent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GalleryPost" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "mediaUrl" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL DEFAULT 'IMAGE',
    "eventDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
    "submittedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GalleryPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteRequest" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "service" TEXT,
    "itemId" TEXT,
    "itemTitle" TEXT,
    "date" TIMESTAMP(3),
    "time" TEXT,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL DEFAULT '',
    "email" TEXT,
    "phone" TEXT,
    "notifyEmail" BOOLEAN NOT NULL DEFAULT true,
    "notifyText" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SiteContent_storeId_key" ON "SiteContent"("storeId");

-- CreateIndex
CREATE INDEX "GalleryPost_storeId_status_idx" ON "GalleryPost"("storeId", "status");

-- CreateIndex
CREATE INDEX "SiteRequest_storeId_status_createdAt_idx" ON "SiteRequest"("storeId", "status", "createdAt");

-- AddForeignKey
ALTER TABLE "SiteContent" ADD CONSTRAINT "SiteContent_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GalleryPost" ADD CONSTRAINT "GalleryPost_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteRequest" ADD CONSTRAINT "SiteRequest_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Website shop departments: "Women" and "Men" with their categories, for every
-- store (skipped where a category with the same slug already exists). Child
-- names carry the department ("Women's Suits") so they read clearly in the
-- inventory category pickers; the website shows them without the prefix.
INSERT INTO "Category" ("id", "storeId", "name", "slug", "parentId")
SELECT 'cat_' || md5(random()::text || clock_timestamp()::text || s."id" || d.slug), s."id", d.name, d.slug, NULL
FROM "Store" s
CROSS JOIN (VALUES ('Women', 'women'), ('Men', 'men')) AS d(name, slug)
ON CONFLICT ("storeId", "slug") DO NOTHING;

INSERT INTO "Category" ("id", "storeId", "name", "slug", "parentId")
SELECT 'cat_' || md5(random()::text || clock_timestamp()::text || p."id" || c.slug), p."storeId", c.name, c.slug, p."id"
FROM "Category" p
JOIN (VALUES
  ('women', 'Women''s Suits', 'women-suits'),
  ('women', 'Women''s Dresses', 'women-dresses'),
  ('women', 'Women''s Tops', 'women-tops'),
  ('women', 'Women''s Sweaters', 'women-sweaters'),
  ('women', 'Women''s Skirts', 'women-skirts'),
  ('women', 'Women''s Pants', 'women-pants'),
  ('women', 'Women''s Evening Wear', 'women-evening-wear'),
  ('women', 'Women''s Coats & Jackets', 'women-coats-jackets'),
  ('women', 'Women''s Accessories', 'women-accessories'),
  ('women', 'Women''s Fine Jewelry', 'women-fine-jewelry'),
  ('women', 'Women''s Shoes & Boots', 'women-shoes-boots'),
  ('men', 'Men''s Suits', 'men-suits'),
  ('men', 'Men''s Shirts', 'men-shirts'),
  ('men', 'Men''s Pants', 'men-pants'),
  ('men', 'Men''s Sweaters', 'men-sweaters'),
  ('men', 'Men''s Coats & Jackets', 'men-coats-jackets'),
  ('men', 'Men''s Shoes & Accessories', 'men-shoes-accessories')
) AS c(dept, name, slug) ON p.slug = c.dept AND p."parentId" IS NULL
ON CONFLICT ("storeId", "slug") DO NOTHING;
