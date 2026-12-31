# QA regression suite

End-to-end checks that drive a **running copy of the app against a scratch
database** — never point these at the live site: they create a store, staff,
consignors, sales, refunds and payouts.

## Run

1. Start an empty Postgres and apply migrations:
   `DATABASE_URL=postgresql://postgres@127.0.0.1:55440/qa npx prisma migrate deploy`
2. Build and start the app on port 3055 with that `DATABASE_URL`, plus
   `NEXTAUTH_SECRET`, `PORTAL_JWT_SECRET`, `NEXTAUTH_URL=http://localhost:3055`.
3. Run, in order (each builds on the state the previous one saved to
   `state.json`; reset the database between full runs):

   ```
   node scripts/qa/01-core.mjs           # setup, sign-in, items, sale, loyalty, refund, payout
   node scripts/qa/02-portal-comms.mjs   # portal, messaging isolation, preview, roles, tags, feed, team chat
   node scripts/qa/03-modules.mjs        # every page, booking, kiosk, layaway, borrowed, contracts, reports
   node scripts/qa/04-browser.cjs        # real browser: portal on a clean phone, every staff page
   node scripts/qa/05-roles-money.mjs    # report: what the lowest role is allowed to do
   ```

`06-reminders.mjs` checks the layaway (every 14 days) and borrowed (3 days)
reminder rules. It needs the app started with `EMAIL_DRY_RUN=1` (records sends
without emailing anyone), `CRON_SECRET=qa-cron` and
`DISABLE_REMINDER_SCHEDULER=1`, and `psql` access to the scratch database
(override with `QA_PSQL`).

`07-split.mjs` checks splitting an item into pieces (pieces, original removed,
selling one piece credits the consignor, and the safety rules).

`08-item-fees.mjs` checks consignor charges on items (deducted only when the
item sells, given back on a refund and charged again on resale, added/removed
after a sale, manual and bulk "sold", shared across split pieces, and the rules).

`09-day-sales.mjs` checks the POS "Sold today" list (register, hand-marked and
store-owned sales with consignor names, refunds flagged and left out of the
total, other days, and sign-in).

`10-website.mjs` checks the public website: every page loads without a login,
staff are sent to the dashboard (and `/?site=1` previews), the Website manager
saves content that appears live (unsafe links dropped), uploads (photo, video,
PDF; video byte ranges), the shop by category with retail/savings, search and
sort, item pages (unlisted 404, sold), email sign-ups (tags, duplicates, spam
trap), booking and hold requests (validation, emails, handled), the gallery, and
the spam limit. Needs `EMAIL_DRY_RUN=1`, and a freshly started app (the spam limit
remembers earlier runs). It also covers the Sponsorship and Testimonials pages,
stylists and social posts; to include the live Google reviews checks, start the app
with `GOOGLE_PLACES_API_KEY=qa GOOGLE_PLACES_BASE=http://127.0.0.1:3099` (the suite
runs a stand-in Google on port 3099).

Set `QA_BASE_URL` to use a different port. Every script prints `PASS`/`FAIL`
lines and a summary; `05` is informational (it reports, it does not assert).

`11-phones.mjs` checks that phone numbers are saved as 443-815-1047 from every
entry point (customers, consignors, kiosk, website), international numbers are
kept as typed, and the kiosk still finds returning customers.

`12-consignor-show.mjs` checks the Consignors **Show** dropdown: per-consignor item
counts (in store / past their period / asked back) and that each choice filters the
list in the browser, together with search.

`13-photo-storage.mjs` checks photos are shrunk on upload (2000 px max, PNG logos
kept, small photos untouched) and Settings → Photo storage (report + "Shrink older
photos" in place, same link). Run the app with `UPLOAD_DIR=<scratch dir>` and pass
the same `UPLOAD_DIR` to the test.

`14-visitors.mjs` checks website visitor counting: a real browser visit and API page
views are counted (sources, devices, pages, items), bots and signed-in staff aren't,
the report is private, and the Website → Visitors tab shows the chart and table.

`15-site-review.mjs` checks the website review fixes: phone/email/directions and the
Contact page, the 6-link menu, the hero headline, tidy grouped size filters, empty
sections hidden, the Google profile link, consignment terms, item titles without a
repeated brand, sharing tags and structured data, and (in a browser) the phone
menu/search buttons, ticker pause, two-per-row phone grid, folded phone filters and
the later pop-up (~40 s real time).

`16-import.mjs` checks the import: items for an existing consignor (matched by email)
get short 8-character SKUs, that consignor's split, stay off the website, and a
second run adds nothing.

`17-consignor-items.mjs` checks the consignor page's Items tab: search (title, brand,
size), Show (status), Sort (price, size), Select all shown, Show all, and that the
sort is remembered.

`18-discount-share.mjs` checks that register discounts are shared with consignors
($150 item, $75 off, 50% → $37.50), across a mixed sale, that loyalty points aren't
shared, that refunds take back exactly what was credited, and that full-price sales
are unchanged. The migration `*_sale_item_discount` also corrects past discounted
sales once (a "Discount share" ledger line per affected sale).

`19-email-flyer.mjs` checks the Email blast flyer: upload a picture (shown and in the
preview), send a test with it, upload a PDF instead, and that only the store's own
uploads can be used.

`20-gallery-remove.mjs` checks the Website → Gallery tab: removing a picked file before
adding it (✕ and Remove), and Hide / delete on an added photo.

`21-payout-tab.mjs` checks the Payout tab on the consignor page and in the portal:
balance + share of items in the store (less pending charges) = estimated total, and
that marking an item down lowers it and shows the old price crossed out.

`22-photo-order.mjs` checks reordering an item's photos on the edit page (arrows,
★ make main, drag) and that the saved order sticks.

`23-gallery-whole.mjs` checks that gallery photos and flyers show whole (their own
shape, not cropped) on the Gallery page — computer and phone — and in the home
page preview.

`24-tag-title.mjs` prints a KYS tag for an item whose consignor has a long name and
checks (Avery pre-punched and single-tag layouts) that the title shows, the SKU
isn't cut off, and the consignor name stays within two lines.

`25-assistant.mjs` checks the Store Assistant against a stand-in Claude API it runs on
port 3098 — start the app with `ANTHROPIC_API_KEY=qa ANTHROPIC_BASE_URL=http://127.0.0.1:3098`.
It checks owners/managers only, the request (model, the 7 read-only tools, refusal
fallback), that each tool returns the store's real data (balances, payout estimate,
inventory, sales by consignor after discounts), and the chat page.

`26-email-blast-fix.mjs` checks Email blast with bad addresses: Email check (typos with
suggestions, two addresses in a box, spaces, missing @, no email), that bad addresses
don't block anyone else, per-person results and reasons, fixing a typo and re-sending
only to those who missed it (nobody twice), and checking an older blast with the email
service then sending to the rest. Run the app with `EMAIL_DRY_RUN=1
QA_LEGACY_RECEIVED=old1@ok.test,old2@ok.test` (dry-run treats `@fail.test` as rejected).

`27-request-reply.mjs` checks replying to website requests from Website → Requests:
sign-in required, empty replies refused, the reply email goes to the customer, replies
are saved in order (email and text), Mark handled after sending, and the Reply box with
starter wording on the page.

`28-inventory-report.mjs` checks Inventory → Print report: small photo copies
(`?w=160`), the columns (photo, item/SKU, brand, style type, size, consignor, price,
added), that it follows the search, grouping by style type with counts and value, the
no-photo option, and printing only ticked items.

`29-bulk-delete.mjs` checks deleting several items at once from a consignor's page
(asks first; Cancel keeps them) and that sold items are never deleted.

`30-consignor-duplicates.mjs` checks the Possible duplicate warning (same email, phone
typed differently, or name; Add anyway), that an empty duplicate can be deleted even
after its page was opened, and that a consignor with items can't be (with the reason).

`31-unsubscribe.mjs` checks blast emails carry a signed Unsubscribe link, the public
`/unsubscribe` page (confirm, done, tampered link), the one-click POST, that
unsubscribed people are left out of the count and the send, that a website sign-up
re-subscribes, and the Customers page **Show** filter (Website sign-up, Unsubscribed).
Run with `EMAIL_DRY_RUN=1` and `APP_LOG=<app log>`; `AUTH_SECRET` must match the app's.

`32-payout-search.mjs` checks the Payouts page search and filters: name, phone and email
search, balance filters and sort, select-all ticking only the people shown, ticks
clearing when a filter changes, and Payout History search by check number with method
and date filters.

`33-photo-rotate.mjs` checks the rotate left/right buttons on item photos: the turned
copy replaces the photo (JPEG and PNG), nothing changes until Save, phone rotation info
is respected, and the rotate API refuses other stores' photos, paths outside the photo
folder, and non-quarter turns.

`34-photo-replace.mjs` checks the ✎ Replace button on item photos: the new picture takes
the old one's spot, nothing changes until Save, the item and SKU stay the same, and it
works at the 10-photo limit.

`35-tile-fit.mjs` checks the home page shop tiles' **Show the whole photo** option: on by
default (a tall photo's top stays in view, blurred fill beside it), off fills the tile,
and the Website manager checkbox saves it.

`36-luxury-home-signup.mjs` checks Shop → Luxury (designer list, brand box or title, the $300+ price rule,
editable list, menu/footer/side-panel links), that the home page has no New arrivals
grid and shows Shop the boutique right after the intro, and that website sign-up
requires first name, last name, email and a valid phone.

`37-hero-photos.mjs` checks the home page photos: up to 8 kept, all 8 take turns on the
home page, each floats (slow zoom and drift, four directions) inside the photo area,
still photos for visitors who turn off motion, and the Website manager shows 8 slots.

`38-suits-blazers.mjs` checks the "Suits" → "Suits & Blazers" rename: the migration renames
the original names (and leaves a name the store changed alone), the shop side panel and
heading show the new name on the same link, and the home page tiles say it too.
