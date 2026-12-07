-- Store every US phone number as 443-815-1047 (new saves are formatted by the app;
-- this updates numbers saved before). Numbers that aren't plain 10-digit US
-- numbers — international, or with an extension or notes — are left as typed.

UPDATE "Store"
SET "phone" = regexp_replace(right(regexp_replace("phone", '\D', '', 'g'), 10), '^(\d{3})(\d{3})(\d{4})$', '\1-\2-\3')
WHERE "phone" IS NOT NULL
  AND "phone" !~* '[a-z]'
  AND (length(regexp_replace("phone", '\D', '', 'g')) = 10
       OR (length(regexp_replace("phone", '\D', '', 'g')) = 11 AND regexp_replace("phone", '\D', '', 'g') LIKE '1%'));

UPDATE "User"
SET "phone" = regexp_replace(right(regexp_replace("phone", '\D', '', 'g'), 10), '^(\d{3})(\d{3})(\d{4})$', '\1-\2-\3')
WHERE "phone" IS NOT NULL
  AND "phone" !~* '[a-z]'
  AND (length(regexp_replace("phone", '\D', '', 'g')) = 10
       OR (length(regexp_replace("phone", '\D', '', 'g')) = 11 AND regexp_replace("phone", '\D', '', 'g') LIKE '1%'));

UPDATE "Consignor"
SET "phone" = regexp_replace(right(regexp_replace("phone", '\D', '', 'g'), 10), '^(\d{3})(\d{3})(\d{4})$', '\1-\2-\3')
WHERE "phone" IS NOT NULL
  AND "phone" !~* '[a-z]'
  AND (length(regexp_replace("phone", '\D', '', 'g')) = 10
       OR (length(regexp_replace("phone", '\D', '', 'g')) = 11 AND regexp_replace("phone", '\D', '', 'g') LIKE '1%'));

UPDATE "Customer"
SET "phone" = regexp_replace(right(regexp_replace("phone", '\D', '', 'g'), 10), '^(\d{3})(\d{3})(\d{4})$', '\1-\2-\3')
WHERE "phone" IS NOT NULL
  AND "phone" !~* '[a-z]'
  AND (length(regexp_replace("phone", '\D', '', 'g')) = 10
       OR (length(regexp_replace("phone", '\D', '', 'g')) = 11 AND regexp_replace("phone", '\D', '', 'g') LIKE '1%'));

UPDATE "WorkLog"
SET "phone" = regexp_replace(right(regexp_replace("phone", '\D', '', 'g'), 10), '^(\d{3})(\d{3})(\d{4})$', '\1-\2-\3')
WHERE "phone" IS NOT NULL
  AND "phone" !~* '[a-z]'
  AND (length(regexp_replace("phone", '\D', '', 'g')) = 10
       OR (length(regexp_replace("phone", '\D', '', 'g')) = 11 AND regexp_replace("phone", '\D', '', 'g') LIKE '1%'));

UPDATE "Layaway"
SET "phone" = regexp_replace(right(regexp_replace("phone", '\D', '', 'g'), 10), '^(\d{3})(\d{3})(\d{4})$', '\1-\2-\3')
WHERE "phone" IS NOT NULL
  AND "phone" !~* '[a-z]'
  AND (length(regexp_replace("phone", '\D', '', 'g')) = 10
       OR (length(regexp_replace("phone", '\D', '', 'g')) = 11 AND regexp_replace("phone", '\D', '', 'g') LIKE '1%'));

UPDATE "BorrowedGarment"
SET "phone" = regexp_replace(right(regexp_replace("phone", '\D', '', 'g'), 10), '^(\d{3})(\d{3})(\d{4})$', '\1-\2-\3')
WHERE "phone" IS NOT NULL
  AND "phone" !~* '[a-z]'
  AND (length(regexp_replace("phone", '\D', '', 'g')) = 10
       OR (length(regexp_replace("phone", '\D', '', 'g')) = 11 AND regexp_replace("phone", '\D', '', 'g') LIKE '1%'));

UPDATE "SipShopEvent"
SET "phone" = regexp_replace(right(regexp_replace("phone", '\D', '', 'g'), 10), '^(\d{3})(\d{3})(\d{4})$', '\1-\2-\3')
WHERE "phone" IS NOT NULL
  AND "phone" !~* '[a-z]'
  AND (length(regexp_replace("phone", '\D', '', 'g')) = 10
       OR (length(regexp_replace("phone", '\D', '', 'g')) = 11 AND regexp_replace("phone", '\D', '', 'g') LIKE '1%'));

UPDATE "ConsignAppointment"
SET "phone" = regexp_replace(right(regexp_replace("phone", '\D', '', 'g'), 10), '^(\d{3})(\d{3})(\d{4})$', '\1-\2-\3')
WHERE "phone" IS NOT NULL
  AND "phone" !~* '[a-z]'
  AND (length(regexp_replace("phone", '\D', '', 'g')) = 10
       OR (length(regexp_replace("phone", '\D', '', 'g')) = 11 AND regexp_replace("phone", '\D', '', 'g') LIKE '1%'));

UPDATE "SiteRequest"
SET "phone" = regexp_replace(right(regexp_replace("phone", '\D', '', 'g'), 10), '^(\d{3})(\d{3})(\d{4})$', '\1-\2-\3')
WHERE "phone" IS NOT NULL
  AND "phone" !~* '[a-z]'
  AND (length(regexp_replace("phone", '\D', '', 'g')) = 10
       OR (length(regexp_replace("phone", '\D', '', 'g')) = 11 AND regexp_replace("phone", '\D', '', 'g') LIKE '1%'));
