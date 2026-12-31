# Classic Consigns by KYS — Admin & Operations Guide

For the store owner / administrator. Covers hosting, configuration, accounts,
security, integrations, data import/export, backups, and troubleshooting.

---

## 1. Architecture at a glance

| Layer | Technology |
|---|---|
| App | Next.js 16 (App Router, TypeScript), React 19 |
| Database | PostgreSQL via Prisma 7 (pg driver adapter) |
| Auth (staff) | NextAuth v5 (JWT sessions, credentials) |
| Auth (consignor/dealer portal) | separate JWT (`jose`) |
| Hosting | Railway (app + Postgres + a Volume for photos) |
| Photo storage | Railway Volume (served via `/api/photos`) |
| Payments | Clover REST API |
| Email | Resend |
| AI item entry | Anthropic Claude (`claude-opus-5-5`) vision |
| Barcodes | Code128 labels via JsBarcode |

The code lives in the GitHub repo and **auto-deploys to Railway** on every push
to the connected branch.

---

## 2. Hosting on Railway

The project (e.g. "patient-dream") contains two services:
1. **App service** — deployed from the GitHub repo. Has a **Volume** mounted
   (e.g. at `/data`) for item photos.
2. **Postgres** — the database.

**Build/run config** lives in `railway.json`:
- Build: Nixpacks, `npm run build`.
- Start: `bash scripts/deploy-migrate.sh` (applies database migrations, then
  starts the server — see **Database migrations** below).
- Healthcheck path: `/login`.

> The app binds to Railway's `$PORT` automatically. The Prisma client is created
> lazily, so the **build** does not require a database connection, but the
> **running app** and the start command do (via `DATABASE_URL`).

### Deploying changes
Push to the connected branch → Railway rebuilds and redeploys automatically.
Watch the **Deployments** tab; a healthy deploy ends **Active / green**.

### Database migrations

As of Phase 6 the database is managed with **Prisma migrations** (files in
`prisma/migrations/`), not ad-hoc `db push`. On each deploy,
`scripts/deploy-migrate.sh` runs:

1. If the database already has tables but no migration history (the original
   `db push` state), it **adopts the baseline** — marks it applied without
   re-creating tables. A brand-new empty database skips this.
2. `prisma migrate deploy` applies any pending migrations.
3. **Safety net:** if migrations fail for any reason, it falls back to
   `prisma db push` so the app still boots exactly as it did before. The worst
   case is never worse than the old behaviour.

**To roll back** the whole mechanism, set the Railway start command back to
`npx prisma db push --accept-data-loss && npm run start`.

**Changing the schema going forward:** edit `prisma/schema.prisma`, then generate
a migration locally against a scratch Postgres —
`prisma migrate dev --name <change>` — and commit the new folder under
`prisma/migrations/`. Deploy applies it automatically. Avoid `db push` for schema
changes now that migrations are the source of truth (it would drift from
history). CHECK constraints and other things Prisma can't express in the schema
are written as hand-authored `.sql` inside a migration folder (see
`20261111000001_messaging_isolation_constraints`).

---

## 3. Environment variables

Set these on the **app service → Variables** tab. Required unless noted.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection. Use the reference `${{Postgres.DATABASE_URL}}`. **Must be set before the first deploy.** |
| `NEXTAUTH_URL` | The app's public URL, e.g. `https://your-store.up.railway.app`. |
| `NEXTAUTH_SECRET` | Random secret for staff auth. Generate: `openssl rand -base64 32` (or `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`). |
| `PORTAL_JWT_SECRET` | Random secret for consignor/dealer portal tokens. |
| `ANTHROPIC_API_KEY` | _Optional._ Enables AI item entry, website section sorting and the **Store Assistant**. From console.anthropic.com. |
| `CLOVER_API_KEY` / `CLOVER_MERCHANT_ID` | _Optional._ Enables Clover card orders. |
| `CLOVER_API_BASE` | _Optional._ `https://sandbox.dev.clover.com` for sandbox testing; omit for production. |
| `RESEND_API_KEY` / `EMAIL_FROM` | _Optional._ Enables outbound email (contracts, payouts, appointments, layaway, borrowed). |
| `BOOKING_NOTIFY_EMAIL` | _Optional._ Where new-appointment alerts go (falls back to store email, then kimberly@classicconsigns.com). |
| `CRON_SECRET` | _Optional._ Secret that protects `/api/cron/reminders` for the daily layaway/return reminder runner. |
| `SHOPIFY_WEBHOOK_SECRET` | _Optional._ Verifies Shopify webhooks. |
| `RESET_TOKEN` | _Optional/temporary._ Enables the `/reset` password-reset page while set. Remove when not in use. |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` | _Optional._ Turns on text messages for the public website (booking/hold confirmations to customers, new-request alerts to the store). See **Twilio (text messages)** below. |
| `TWILIO_FROM_NUMBER` or `TWILIO_MESSAGING_SERVICE_SID` | _Optional._ The sender for those texts: your Twilio number (`+14435550123`) or a Messaging Service. Texts stay off until one of these and the two above are set. |
| `SMS_DRY_RUN` | _QA only._ `1` records texts as sent without sending (`EMAIL_DRY_RUN=1` does the same for texts and emails). |
| `GOOGLE_PLACES_API_KEY` | _Optional._ Shows the live Google rating, review count and Google's 5 featured reviews on the website (Testimonials page and home badge). See **Google reviews** below. |
| `GOOGLE_PLACES_BASE` | _QA only._ Points the Google reviews lookup at a stand-in server. |

A volume at a mount path (Railway sets `RAILWAY_VOLUME_MOUNT_PATH`) stores
photos under `<mount>/uploads`. `UPLOAD_DIR` can override the location. The
same volume holds the website's uploads: gallery videos (up to 100 MB each),
the consignment agreement PDF and background music — keep an eye on the
volume's size if you post many videos. (`next.config.ts` raises the request
size limit to 120 MB so video uploads aren't cut off.)

**Photos are shrunk on upload** (`src/lib/image-shrink.ts`, using `sharp`): resized to
at most 2000 px on the long side, re-compressed (JPEG/WEBP quality 82), turned the
right way up, with hidden photo data (incl. GPS) removed. A typical phone photo goes
from 3–6 MB to 0.3–0.8 MB. Opaque PNGs are saved as JPEG; PNGs with transparency
(logos) stay PNG; GIFs and small photos are kept as uploaded. Photo uploads are
limited to 25 MB each.

`/api/photos/...?w=160` (or `w=400`) serves a small JPEG copy, made once and kept in
`<uploads>/.thumbs/` (used by the inventory Print report).

**Settings → Photo storage** (owner only) shows how full the volume is and offers
**Shrink older photos**, which shrinks photos saved before this existed *in place*
(same file name, so every link keeps working; files already tried are listed in
`.shrink-done.json` in the store's upload folder). Shrinking can't be undone — the
full-size originals are replaced. If the volume is still close to full, resize it in
Railway (app → **data-volume → Settings**, or the *Resize your volume* link on its
usage warning); Railway shows the price for the new size.

---

## 4. First-run setup (new deployment)

1. Set **all required** env vars (above), especially `DATABASE_URL`,
   `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `PORTAL_JWT_SECRET`.
2. Attach a **Volume** to the app service (e.g. mount `/data`).
3. Deploy; wait for **Active**.
4. Open **your site `/api/setup`** — it should return `{"needsSetup":true}`.
5. Open **your site `/setup`** → enter store name, your email, a password →
   **Create my account**. This creates the owner account and some starter
   categories, then **locks itself**.
6. Sign in at `/login`.

---

## 5. Accounts & roles

Roles: **OWNER**, **MANAGER**, **EMPLOYEE** (set on the `User` record). The
schema also recognises **ASSOCIATE** (the preferred name for EMPLOYEE, which is
kept as a legacy alias) and **INVENTORY_CLERK**.

- **Owner/Manager** can change store settings, manage API keys & webhooks,
  import data, and edit store/Clover settings.
- The first owner is created via `/setup`.
- **Staff management UI (`/settings/staff`, owner only)** — the owner can add
  staff, assign a role (Owner / Manager / Employee / Inventory clerk), reset a
  member's password (shown once to share), and deactivate/reactivate accounts.
  New accounts get a one-time temporary password. "Employee" is the base staff
  role (stored as `ASSOCIATE`; the legacy `EMPLOYEE` value also shows as
  "Employee"). A deactivated account cannot sign in, and the UI prevents removing
  or demoting the last active owner. The **Roles & access** tab is a read-only
  view of what each role can do and the account types (staff / consignor /
  customer). Manual `User`-row creation still works but is no longer required.
- `lastLoginAt` is recorded on each successful sign-in.

### Role permissions (RBAC)

Authorization runs through one central helper and a database-backed permission
table, so what each role can do is **data, not hard-coded**:

- Permissions include `owner_only`, `content_admin` (manage the content feed),
  `internal_comms`, `external_comms`, and `export_all`.
- Defaults are seeded per store on first use into the **`RolePermission`** table
  (`storeId`, `role`, `permission`). Owners get everything; managers get content
  + comms; associates get comms; inventory clerks get internal comms only.
- To change what a role can do, edit that store's `RolePermission` rows (see
  "Direct database access"). The app reads this table live and falls back to the
  built-in defaults if a store isn't seeded yet.
- **Account class** is enforced separately: internal staff vs. external
  (consignor/customer) accounts are resolved on the server from the session —
  never from the request — and the two can never cross into each other's
  messaging. This is the isolation boundary the messaging features are built on.

The **content feed** (announcements/news/events/promotions — see the User Guide
§9a) is gated on `content_admin`: owners and managers can post; everyone sees the
posts aimed at them. Consignors see consignor-targeted posts in the portal's
**Updates** tab. No new environment variables are needed.

**Tags** (`/tags`, User Guide §9c): the `Tag` model (per store) and `TagAssignment`
join (each assignment targets exactly one consignor OR customer — DB
CHECK-constrained). Managing the tag list requires `content_admin`; applying tags
to people is any staff (`/api/tags/assign`). A tag is usable as an audience
everywhere the audience picker appears — resolution lives in `src/lib/tags.ts` and
flows through the same feed/email audience code.

**Notifications** (`/settings/notifications`, User Guide §9d): owner/manager
toggles stored in `NotificationSetting` (one row per store). Orchestration is in
`src/lib/notifications.ts`; email nudges are content-free (§4a Layer 7) and
throttled to one per conversation per 5 minutes (timestamps on `ExternalThread`).
Three toggles: email the store on an inbound message (on), nudge the consignor on
a store reply (on), and auto-email a published post to its audience (off). Store
alerts go to the Notifications override address, else the store email in
Settings. Each alert is written to the email log as type `MESSAGE_ALERT` with
status SENT/FAILED, and `POST /api/notifications/test` (the "Send a test alert"
button) sends a sample immediately and returns the provider's error if any. All run
through the existing Resend integration — no new environment variables.

The **email blast** (`/email`, User Guide §9b) is also gated on `content_admin`
and reuses the same audience model, so a feed post and an email to "all
consignors" reach the identical set. It sends through the existing Resend
integration (`RESEND_API_KEY` / `EMAIL_FROM` — see §7 Integrations); if those
aren't set, the composer reports that email isn't configured. Recipients are
de-duplicated by email, each gets a separate message (no shared `to`), and each
blast writes one summary row to the email log with type `BROADCAST`. Audience
resolution lives in `src/lib/audience-recipients.ts`.

### Messaging isolation (how it's built)

Store ↔ customer/consignor messaging (**External**) and any future staff ↔ staff
messaging (**Internal**) are kept **physically separate** — different tables,
different API namespaces, different permission gates. This is a deliberate
security boundary so the two channels can never cross-contaminate:

- **External** conversations live in `ExternalThread` / `ExternalMessage`, with
  staff-only notes in `ExternalInternalNote` (never returned to the external
  party). Staff reach them at `/messages` and `/api/staff/conversations`
  (requires `external_comms`); consignors reach their own thread through the
  portal at `/api/portal/messages`.
- **Internal** (staff↔staff) messaging lives in `InternalChannel` /
  `InternalThread` / `InternalParticipant` / `InternalMessage` — these tables
  reference staff `userId`s only and never a consignor/customer, so the two
  channels are structurally incapable of crossing. Staff reach it at `/team` and
  `/api/internal/*` (requires `internal_comms`, which every staff role has). It
  has its own repository, `src/lib/messaging/internal.ts`, under the same CI
  isolation check. Channels are open to all staff in the store; direct threads
  have explicit participants, and a new direct thread's recipients are validated
  to be active staff in the same store.
- **All** reads/writes go through one repository module,
  `src/lib/messaging/external.ts` — route handlers never touch the tables
  directly. This is enforced in CI by `npm run check:messaging-isolation`, which
  fails the build if a messaging table is accessed from anywhere else.
- A thread has **exactly one** external party (a consignor *or* a customer), the
  actor is always resolved on the server (never from the request body), and
  cross-class recipients are rejected.
- **Database CHECK constraints (Phase 6)** now physically enforce these shapes:
  an external thread must reference exactly one party consistent with its class;
  an internal message/participant must belong to exactly one of a channel or a
  direct thread. See `prisma/migrations/20261111000001_messaging_isolation_constraints`.
  They were added `NOT VALID`, so they enforce every new write without risking
  existing rows.
- **Row-level security (RLS) is intentionally deferred.** Real RLS needs the app
  to connect as a non-superuser role and set a per-request identity (session
  GUCs) so policies can scope rows. The app currently uses a single service-role
  connection with no per-request DB identity, so enabling RLS today would either
  do nothing (the owning role bypasses it) or lock the app out of its own data.
  Until the connection architecture carries per-request identity, isolation is
  enforced at the **application layer** (every repository query is store- and
  actor-scoped) and by the **CHECK constraints** above. This is the one piece of
  §4a Layer 3 not yet active, and it is tracked as future hardening.

### Continuous integration

`.github/workflows/ci.yml` runs on every push/PR: the messaging-isolation guard
(`npm run check:messaging-isolation`), the unit tests (`npm test`), and a
production build. A change that reaches a messaging table outside
`src/lib/messaging/` fails CI.
- The legacy `ConsignorMessage` table is retired in favour of the above; existing
  message history is migrated into the new tables automatically the first time a
  consignor's thread is opened after deploy. No manual step, no data loss.

No new environment variables are needed for messaging.

### Resetting a password
1. Add a temporary env var `RESET_TOKEN` = any random string.
2. Wait for redeploy, then open **your site `/reset`**.
3. Enter the token, the account email, and a new password → **Update password**.
4. **Remove the `RESET_TOKEN` variable** afterward to disable the page.

---

## 6. Store configuration (Settings)

**Settings** (sidebar) covers:
- **Store Information** — name, email, phone, **tax rate** (entered as %),
  currency. Used across the app (e.g. POS tax).
- **Clover** — merchant ID + API key (stored in the database; env vars also
  work as a fallback).
- **Online Shop** — your public `/shop` URL.
- **Categories** — add/manage item categories.
- **API Keys** — generate keys for external integrations (shown once).
- **Webhooks** — register endpoints to receive events (sale.created, item.sold,
  contract.signed, etc.), HMAC-signed.
- **Discount Rules** — percentage or fixed-amount rules, optional promo codes.
- **Contract Template** — edit the consignment agreement. Placeholders:
  `{{storeName}}`, `{{consignorName}}`, `{{splitPercent}}`.

### Time Card — employee work log (`/admin`)

The **Time Card** tab (next to Items/Contracts, at `/admin`) is a lightweight log of
employee **hours and payouts** — date, employee name, phone, work hours, payout,
and an optional note. Staff can **Add** entries and **Edit/Delete** existing
ones. It's backed by the `WorkLog` table (one row per entry, scoped to the
store); no external payroll integration is involved. It is not a payroll
processor — it's a record you keep for your own bookkeeping.

---

### Consignment appointments (`/book` public page)

Prospective consignors book drop-off appointments at the **public** page
**`/book`** (no login). Staff manage them under **People → Appointments**
(`/appointments`).

- Scheduling rules live in `src/lib/appointments.ts` — `SLOT_TIMES` (the four
  40-minute Saturday slots), `SLOT_MINUTES`, and `upcomingSaturdays()`. Edit
  `SLOT_TIMES` there to change times or the number of slots per day.
- Data: `ConsignAppointment` (one row per booked slot; unique per
  store+date+slot prevents double-booking) and `ConsignBlockedDate` (a blocked
  Saturday). Both are created by `prisma db push` on deploy.
- `/book` and `/api/book` are in the middleware `PUBLIC_PATHS` allow-list so
  they're reachable without a login.
- **Booking notifications:** every online booking emails the store. The
  recipient is `BOOKING_NOTIFY_EMAIL` (env var) if set, otherwise the store email
  from Settings, otherwise `kimberly@classicconsigns.com`. Set
  `BOOKING_NOTIFY_EMAIL` to send alerts somewhere specific. The consignor also
  gets a confirmation if they entered an email.
- **Test email:** People → Appointments has a **Send test email** button
  (`POST /api/appointments/test-email`) that returns the real Resend result for
  troubleshooting delivery.

### Layaway & Borrowed agreements

Two more People tabs: **Layaway** (`/layaway`) and **Borrowed** (`/borrowed`).

- Data: `Layaway` and `BorrowedGarment` tables (created by `prisma db push`).
- On creation, the customer/borrower is emailed the agreement if an email is
  provided (layaway → agreement + payment schedule; borrowed → item list +
  terms).
- **Reminders** (`src/lib/reminders.ts`):
  - **Layaway:** one email every **14 days** from the start date until paid
    (`Layaway.reminderCount` = periods already reminded; a long-overdue layaway
    gets one catch-up email, never a backlog).
  - **Borrowed:** one email **3 days** after `dateBorrowed` if still out
    (`day3ReminderAt`), plus one on the return date if set (`returnReminderAt`).
  - Each reminder is **claimed in the database before sending**, so overlapping
    runs can't double-send. Automatic emails only go out 8am–8pm in the store's
    timezone. Every reminder is written to the email log (`LAYAWAY` / `BORROWED`,
    SENT or FAILED).
  - **Manual:** `POST /api/layaways/[id]/remind` and `/api/borrowed/[id]/remind`
    (the **Send reminder** buttons) send immediately and return the provider's
    error if delivery fails.
- Reminders run **automatically** — no setup needed:
  1. An **in-process scheduler** (`src/instrumentation.ts`) checks ~90 seconds
     after the server starts and every 30 minutes after. Set
     `DISABLE_REMINDER_SCHEDULER=1` to turn it off.
  2. Also whenever staff open the Layaway/Borrowed/Sip & Shop pages.
  3. Optionally via `POST /api/cron/reminders`, protected by `CRON_SECRET`
     (send `Authorization: Bearer <CRON_SECRET>` or `?secret=`). If
     `CRON_SECRET` is unset the endpoint is disabled (503). With the built-in
     scheduler this is no longer required.

### Sip & Shop events

People tab **Sip & Shop** (`/sip-shop`, staff) plus a **public** request page at
`/sip-and-shop` (no login). Model: `SipShopEvent`. Events run 7–10 PM.

- Staff schedule events on a calendar; the host gets a confirmation email (date,
  7–10 PM, guests, perks) when an email is provided, and a reminder email
  ~2 days before (see `SIP_REMINDER_DAYS_BEFORE` in `src/lib/reminders.ts`).
- The public page lets customers request their own date; it creates a
  `SipShopEvent`, emails the customer a confirmation, and notifies the store
  (`BOOKING_NOTIFY_EMAIL` → store email → kimberly@classicconsigns.com).
- `/sip-and-shop` and `/api/sip-and-shop` are in the middleware public allow-list.

### Kiosk customer sign-in (`/welcome`)

Public kiosk page at `/welcome` (no login) for a tablet to replace the paper
guest book. `POST /api/checkin` creates or updates a `Customer` (matched by
email or phone to avoid duplicates). Added `Customer.birthday` ("MM-DD") and
`Customer.source` fields. `/welcome` and `/api/checkin` are in the middleware
public allow-list. Put the tablet in kiosk/Guided-Access mode on this page so
customers can't reach the staff dashboard.

**To enable the daily runner (recommended):**
1. Set a `CRON_SECRET` env var in Railway (any long random string).
2. In GitHub → repo **Settings → Secrets and variables → Actions**, add two
   repository secrets:
   - `APP_URL` = your live site, e.g. `https://data-production-5b03.up.railway.app`
   - `CRON_SECRET` = the same value as in Railway
3. The workflow `.github/workflows/reminders.yml` runs daily (14:00 UTC) and can
   be run manually from the **Actions** tab (Run workflow). It no-ops if the
   secrets aren't set.

### Public website (`/`, `/shop`, `/about`, …)
The store's public website is part of the platform: visitors see it at the
site's root address, staff sign in at **`/login`** (signed-in staff who open `/`
are sent to their dashboard; **`/?site=1`** previews the website). Pages: home,
`/shop` (by department/category, search, sizes, sort), `/item/<id>`, `/about`,
`/services`, `/consign`, `/events`, `/gallery`, `/policies`, plus `/robots.txt`
and `/sitemap.xml`. Everything editable lives on the dashboard's **Website**
page (More → Website), stored per store in the `SiteContent` table; gallery posts
are `GalleryPost`, website booking/hold requests are `SiteRequest`.

- **What appears in the shop:** active items with **List on public online shop**
  ticked. Items need a category under **Women** or **Men** to appear in those
  departments; the `website` migration (and new-store setup) created the
  departments and their categories (“Women's Suits & Blazers”, “Men's Shirts”, …). The
  optional **Retail price** on an item (`retailPrice`) shows crossed out next to
  the price, with a “% off retail” badge.
- **Forms:** the email sign-up (`/api/site/subscribe`) adds/matches a customer and
  tags them **Website sign-up** (plus **Website texts** if they opted in), so Email
  blast and the content feed can target them. Booking and hold requests
  (`/api/site/request`) are saved, emailed to the store's notification address
  (Settings → Notifications), texted to the Website page's “text me” number when
  texts are set up, and confirmed to the customer by email and/or text. Both forms
  have a hidden spam trap and a per-visitor limit (8 sign-ups / 10 requests an
  hour, per server).
- **Images and fonts** are served by the app itself (`/api/photos/…`, bundled
  fonts), so the site has no outside dependencies.

### Putting the website on classicconsigns.com
The domain is registered and its DNS is managed at **VBS (vbshosting.com)**,
which also hosts the store's email. Only the website records change; **leave the
MX (mail) records alone** so email keeps working.

1. In **Railway → the app service → Settings → Networking → Custom Domain**, add
   `www.classicconsigns.com`. Railway shows a **CNAME** target (and sometimes a
   TXT verification record).
2. In the **VBS control panel** (Domains → classicconsigns.com → DNS / zone editor —
   or ask VBS support), add a **CNAME** record: host **`www`** → the Railway
   target. Add Railway's TXT record too if it showed one.
3. Ask VBS to **forward/redirect `classicconsigns.com` → `https://www.classicconsigns.com`**
   (most DNS hosts can't point a bare domain at a CNAME target; a redirect
   avoids that). Don't change the MX records.
4. Wait for Railway to show the domain as active (DNS can take up to a few hours;
   Railway issues the HTTPS certificate automatically).
5. Set **`NEXTAUTH_URL=https://www.classicconsigns.com`** in Railway and redeploy,
   so sign-in and the links in emails use the new address. The old
   `…up.railway.app` address keeps working.
6. Update the **Website** button on the Google Business Profile to the new address.

### Store Assistant (AI agent)
`/assistant` (owners and managers) is a chat agent built on the Claude API: `POST
/api/assistant` runs Claude (`claude-opus-5-5`, effort medium, server-side refusal
fallback) through the Anthropic SDK's tool runner with seven **read-only** tools in
`src/lib/assistant/tools.ts` — store overview, find items, consignor lookup, list
consignors, sales report, website requests and drop-off appointments. Every tool is
scoped to the signed-in user's store; none writes to the database; messaging tables
are never read. The conversation is kept in the browser tab and sent with each
question (last 20 turns); nothing is stored on the server. Needs `ANTHROPIC_API_KEY`
(the same key as AI item entry); without it the page says it isn't set up. Limited to
60 questions per user per hour. Each question costs a few cents of Claude usage
(more for questions that need several lookups) — see usage in the Anthropic Console.
QA: `scripts/qa/25-assistant.mjs` uses a stand-in API (no real calls).

### Search engines & link previews
The public site sets Open Graph / Twitter tags (`metadataBase` from `NEXTAUTH_URL`,
so set that to `https://www.classicconsigns.com`), a schema.org `ClothingStore`
block on the home page (address, phone and email from Settings → Store Information;
opening hours read from the Website page's hours lines — lines like *Closed* are
skipped) and a `Product` block on each item page (price, in stock / sold, condition).
`/sitemap.xml` lists every page including `/contact`. Check them with Google's
Rich Results Test. The Contact page's map is a keyless Google Maps embed.

### Website visitors (Website → Visitors)
Built-in, cookie-free visitor counting — no outside analytics service or cookie
banner needed. Each public website page (the `(site)` pages) posts a page view to
`POST /api/site/visit` (public, rate-limited 300/hour per address). A row is saved
in `SiteVisit`: the store-local date, the page, the item id for item pages, and on
the first page of a visit the source (from the referring site or `?utm_source=`) and
device type. **No IP address or cookie is stored:** `visitor` is a hash of the
secret (`AUTH_SECRET`), the date, the IP and the browser, so it changes every day — a
person counts once per day and can't be followed across days. Bots (by user agent)
and signed-in staff aren't counted. Rows older than ~13 months are pruned
automatically. Owners and managers read the report at `GET /api/site/visits?days=7|30|90|365`.
No setup needed.

### Google reviews (Testimonials page)
The website reads the store's Google rating and reviews through the **Places API
(New)**. Google gives websites the overall rating, the review count and **up to 5
reviews** (its "most relevant"); every review stays visible on Google, which the site
links to. (Pulling *every* review needs the Google Business Profile API, which
requires Google's approval of the business and an owner sign-in — a possible later
step.)
1. In **Google Cloud Console** (console.cloud.google.com) create a project, add a
   billing account (Google's monthly free usage easily covers this — the site asks
   Google at most every few hours), and enable **Places API (New)**.
2. **APIs & Services → Credentials → Create credentials → API key.** Restrict it to
   *Places API (New)*.
3. In Railway set `GOOGLE_PLACES_API_KEY` to that key and redeploy. The Website page →
   **Testimonials** tab then says **On**.
4. The store is found on Google from its name and address. If the wrong place shows,
   paste the store's **Place ID** (Google's *Place ID Finder*) into the Testimonials tab.

**Yelp:** the Testimonials page also shows a Yelp card (rating, review count, link).
Yelp's own data feed (Fusion API) is a paid Yelp service and may not be shown next to
other review sites, so these numbers are typed in by staff under Website →
**Testimonials → Yelp** — no setup needed.

### Twilio (text messages)
Texts for the website (customer confirmations and the store's new-request
alerts) go through Twilio. Without the `TWILIO_*` variables, texts are simply
skipped and everything still goes by email.
1. Create a Twilio account and buy a local phone number.
2. US texting from a regular number requires **A2P 10DLC registration** (Twilio →
   Messaging → Regulatory compliance): register the business and a campaign for
   “customer care / appointment confirmations”. Approval usually takes a few days.
3. In Railway set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and
   `TWILIO_FROM_NUMBER` (or `TWILIO_MESSAGING_SERVICE_SID`), then redeploy. The
   Website page's “Text alerts” box changes from “Not set up” to “On”.
4. On the Website page → **Hours & events**, enter the mobile number that should
   get a text for every new request.
Customers can reply **STOP** to opt out (Twilio handles this automatically).

## 7. Integrations

### Clover (card payments)
Set `CLOVER_API_KEY` + `CLOVER_MERCHANT_ID` (env or Settings). Use
`CLOVER_API_BASE=https://sandbox.dev.clover.com` for sandbox testing.
**Note:** the app creates Clover **orders**; the actual card capture happens on
a Clover **device/terminal** tied to the merchant — full in-app card capture is
not yet implemented.

**Live Clover transactions on Insights:** Store Insights shows a **Clover Card
Transactions** panel (today + last 30 days + a recent list) that pulls real
payments from Clover and auto-refreshes every 60s. Powered by
`GET /api/clover/transactions` → `CloverClient.listPayments`
(`/v3/merchants/{mId}/payments`). The API token must have **Payments: Read**
permission (Clover dashboard → Setup → API Tokens); otherwise the panel shows a
permission error. This is separate from the app's own POS revenue numbers (which
only reflect sales rung up inside the app).

### Resend (email)
**Email blasts and Resend limits.** Blasts go out through Resend's batch API in groups
of 100 with *permissive* validation (one bad address fails alone instead of the whole
group), paced ~0.6 s apart, retrying rate-limit answers. Addresses that can't work are
checked first (`src/lib/email-check.ts`) and skipped. Every blast is saved
(`EmailBlast`, `EmailBlastRecipient`: SENT / FAILED / INVALID with the reason) so the
page shows true numbers and can re-send to those who missed it. **Check your Resend
plan's sending limits** (the free plan allows 100 emails a day and 3,000 a month): when
a daily or monthly limit is hit the blast stops and says so. Upgrade the plan in Resend
for blasts to all customers. For blasts sent before Dec 18, 2026, *Check who got it*
reads Resend's sent-email list (`emails.list`, by subject and time).

**Unsubscribe.** Each blast email is sent per person with a footer (why they got it,
an Unsubscribe link, the store address) and the headers `List-Unsubscribe` and
`List-Unsubscribe-Post: List-Unsubscribe=One-Click`, so Gmail/Yahoo/Apple Mail show
their own Unsubscribe button (Gmail and Yahoo require this for bulk senders). The
link goes to the public page `/unsubscribe`; one-click requests `POST
/api/unsubscribe`. Each link is signed for one address with an HMAC of
`AUTH_SECRET` (or `NEXTAUTH_SECRET`), so nobody can unsubscribe someone else —
**changing that secret makes links in older emails invalid** (the page then asks
them to call the store). Opt-outs are stored in `EmailUnsubscribe` (store + lower-case
email) and every blast audience skips them; transactional email (receipts,
appointments, replies) is not affected. Signing up again on the website removes the
opt-out. Links use `NEXTAUTH_URL` as the site address. No new environment variables.

Set `RESEND_API_KEY` and `EMAIL_FROM` (verified domain recommended). Powers
contract links, payout notifications, welcome emails, and **appointment
confirmations** (sent when a consignor books at `/book` or staff add a booking
with an email). If `RESEND_API_KEY` is unset, bookings still work — no email is
sent.

**Test your email setup** with the included script — it sends a sample
appointment confirmation so you can confirm the key/domain work before going
live:

```bash
# locally
RESEND_API_KEY=re_xxx EMAIL_FROM="Classic Consigns by KYS <kimberly@classicconsigns.com>" \
  node scripts/send-test-email.mjs you@example.com

# on Railway (RESEND_API_KEY / EMAIL_FROM already set) — from the service shell:
node scripts/send-test-email.mjs you@example.com
```

If Resend returns a domain error, the sender domain isn't verified yet — verify
it under Resend → Domains (add the SPF/DKIM DNS records), or point `EMAIL_FROM`
at an already-verified address.

**DMARC (deliverability):** in addition to Resend's SPF/DKIM records, add a
DMARC record at the domain's DNS to improve inbox placement and satisfy
Gmail/Yahoo sender requirements:

| Type | Name | Value |
|------|------|-------|
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:kimberly@classicconsigns.com` |

`p=none` is monitor-only (no effect on mail flow); it can be tightened to
`p=quarantine` later once reports look clean. Verify at whatsmydns.net by
looking up `_dmarc.classicconsigns.com` (TXT).

### Anthropic / Claude (AI item entry)
Set `ANTHROPIC_API_KEY`. Photo analysis (`src/app/api/ai/analyze/route.ts`,
used by Quick Intake, Add Item, Edit, Borrowed and Dealer entry) uses
`claude-opus-5-5` at medium effort, with a resale-industry prompt and
structured outputs (the reply is guaranteed to match the draft's JSON schema).
Expect roughly 5¢ per photo (most of it the high-resolution image) and 10–20
seconds per item. Server-side
refusal fallbacks (`server-side-fallback-2026-07-01`, `fallbacks: "default"`)
are on, so a photo a safety check declines is retried on a fallback model in
the same call. If unset, AI entry simply returns a 503 and everything else
works.

**Online lookup (optional, per item).** When staff tick "Look it up online",
the route first runs a research request with the server-side web search tool
(`web_search_20260209`, at most 3 searches, US results) that returns plain-text
notes and the pages it used; the draft request then gets the photo plus those
notes. They are separate requests because web search always attaches citations,
which can't be combined with structured outputs. A paused long search turn
(`pause_turn`) is resumed automatically. If the lookup fails or finds nothing,
the draft is still written from the photo and the response says so. Expect
roughly 10–25¢ and 30–60 seconds per looked-up item (web search is $10 per
1,000 searches plus the tokens of the pages read). Web search is on for
Anthropic organizations by default; if an admin has turned it off in the Claude
Console, the lookup quietly falls back to photo-only.

### Shopify (webhooks, inbound)
Set `SHOPIFY_WEBHOOK_SECRET`; point Shopify order webhooks at
`/api/webhooks/shopify`. Incoming orders mark matched items sold and credit the
consignor.

### Outbound webhooks / API keys
Configure in **Settings**. API requests authenticate with a `Bearer cp_live_…`
key; only a SHA-256 hash is stored.

---

## 8. Importing data

Owners/managers upload prepared JSON at **your site `/import`**:
- `{ consignors: [...] }` — creates consignors (matched by email) and their
  items (Active, priced from the sheet, default 50% split).
- `{ customers: [...] }` — creates customers (matched by email).

Both are idempotent (safe to re-run; existing records are skipped). Preparing
these files from spreadsheets is typically done by cleaning the sheet into the
expected JSON shape; ask the maintainer to generate the import file from a
new spreadsheet.

---

## 9. Data export & reporting

**Reports → Export** produces CSVs for Sales, Inventory, Consignors, and Ledger
(optional date range) for bookkeeping and accounting.

---

## 10. Backups & data safety

- **Database:** enable Railway's Postgres **backups/snapshots**. The database
  holds all consignors, customers, items (and their consignor charges), sales, ledger, payouts, and contracts.
- **Photos:** the Railway **Volume** holds item photos — enable volume
  snapshots. Photos are **not** in git or the database.
- **Deletions are protected:** consignors/items with sales history can't be
  deleted.

> The start command uses `prisma db push --accept-data-loss`. The current schema
> is additive, so this is a no-op in practice. Before making a **destructive**
> schema change against live data, take a database backup first, and consider
> switching to committed Prisma migrations (`prisma migrate`).

---

## 11. Direct database access

- Browse/edit data with Prisma Studio locally:
  `DATABASE_URL="…" npx prisma studio`.
- Railway also provides a **Console** and a database connection string for the
  Postgres service.

---

## 12. Local development

See `LOCAL_DEV.md` for the full local setup (clone, `.env`, `docker compose up`
for a local Postgres, `npm run db:push`, `npm run db:seed`, `npm run dev`).

---

## 13. Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| Build fails with `P2038 … driver adapter` | A DB route evaluated at build time without `DATABASE_URL`. The client is lazy now; ensure you're on current code. |
| "Application failed to respond" after deploy | The start command failed — check **Deploy Logs**. Often the DB migration step or a bad start command. |
| Every page 500s | Missing `NEXTAUTH_SECRET`, or NextAuth can't trust the host — `trustHost` is enabled; make sure the secret is set. |
| Login says "invalid email or password" with a correct password | Check the account exists (`/api/setup` → `needsSetup:false`). If needed, reset via `/reset`. |
| Login succeeds then bounces to `/login` | Session cookie not seen on navigation — the app uses a hard navigation after login to prevent this; ensure current code. |
| `/api/setup` returns 500 | Database has no tables / can't connect. The start command runs `prisma db push`; verify `DATABASE_URL`. |
| AI item entry returns 503 | `ANTHROPIC_API_KEY` not set (optional feature). |
| Photos don't upload/show | Volume not attached, or `/api/photos` blocked. Ensure a Volume is mounted. |
| Photo uploads fail / volume warning in Railway | The volume is full. Settings → **Photo storage → Shrink older photos**, then resize the volume in Railway if needed. |
| Card payments don't charge | Expected — Clover orders are created, but card capture needs a Clover device. |

**Reading logs:** Railway → app service → latest deployment → **View logs** →
**Deploy Logs**. Use the filter box to find specific text.

---

## 14. Security checklist

- [ ] `NEXTAUTH_SECRET` and `PORTAL_JWT_SECRET` are strong, unique random values.
- [ ] `RESET_TOKEN` is **removed** when not actively resetting a password.
- [ ] Database and Volume backups are enabled.
- [ ] The owner password was changed from any initial value.
- [ ] Secrets are only in Railway Variables (never committed to git).
- [ ] API keys are rotated if exposed.
- [ ] The **tax rate** in Settings is your correct rate (the POS and every
      recorded sale use it).

### How access is enforced (for reference)

- **Public vs. staff pages.** `src/middleware.ts` sends anyone without a staff
  session to `/login`, except an explicit public list: the booking, shop, kiosk
  and Sip & Shop pages, and the **consignor/dealer portal** (`/portal`,
  `/api/portal`, `/dealer`, `/api/dealer`), which has its own login and verifies
  its own token on every request. If you add a page consignors or the public must
  reach, it has to be added to that list — otherwise they are bounced to the
  staff login.
- **Portal sign-in works without browser storage.** The consignor's sign-in
  token is an httpOnly, SameSite=Lax cookie for the whole site
  (`src/lib/portal-session.ts`), plus a copy in localStorage when the browser
  allows it. Phones that block site storage (Safari "Block All Cookies"-style
  settings, some privacy browsers, email apps' built-in browsers) used to hang
  on "Signing in…"; they now sign in through the cookie. An explicit Bearer
  token wins over the cookie, so a staff "Preview portal" tab always shows the
  previewed consignor. **Sign out** calls `POST /api/portal/logout` to clear it.
- **Password hashes never leave the database layer.** The Prisma client is
  configured to omit `User.passwordHash` and `Consignor.portalPassword` from
  every query unless the query explicitly opts in (only the two login checks do).
  The portal's own data endpoint returns a fixed list of fields — never the
  store's private notes about a consignor.
- **Sessions are re-checked.** A deactivated staff account is signed out of any
  open session, and a role change applies without re-login.
- **Shopify webhook** (`/api/webhooks/shopify`) is fail-closed: it does nothing
  unless `SHOPIFY_WEBHOOK_SECRET` is set and the request carries a valid
  signature.
- **Refunds** are recorded on the sale (`Sale.refundedAmount` / `refundedTax`,
  `SaleItem.refundedAt`); reports use net figures.

### QA regression suite

`scripts/qa/` holds the end-to-end checks used to verify the platform (money
flow, portal, messaging isolation, roles, content, every page). See
`scripts/qa/README.md` to run them against a scratch database before a release.

---

_See `USER_GUIDE.md` for day-to-day staff instructions._
