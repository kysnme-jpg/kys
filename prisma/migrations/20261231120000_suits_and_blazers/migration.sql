-- Website sections: "Suits" becomes "Suits & Blazers" (slugs, links and items stay the same).
-- Only renames the original names, so a name the store already changed is left alone.
UPDATE "Category" SET "name" = 'Women''s Suits & Blazers' WHERE "slug" = 'women-suits' AND "name" = 'Women''s Suits';
UPDATE "Category" SET "name" = 'Men''s Suits & Blazers' WHERE "slug" = 'men-suits' AND "name" = 'Men''s Suits';
