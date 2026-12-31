# Classic Consigns by KYS — User Guide

A guide for store staff (owners, managers, and employees) using the Classic Consigns by KYS
consignment platform day to day.

> **Your store address:** your platform lives at your own web address
> (e.g. `https://your-store.up.railway.app`). Replace "your site" below with it.

---

## 1. Signing in

1. Go to **your site** → you'll land on the **Sign in** page.
2. Enter your **email** and **password** → **Sign In**.
3. You'll arrive at your **Home** screen — a greeting plus quick-access tiles for
   everything you can do (and a big **New sale** tile to jump into the POS). The
   tiles you see depend on your role. You can return to it anytime from
   **More → Home**.

Forgot your password? Ask your store owner/admin — they can reset it from
**More → Staff & roles** (owners), or see the Admin Guide → "Resetting a password".

**Dark / light mode:** at the bottom of the left sidebar, use **Dark mode /
Light mode** to switch themes. Your choice is remembered on that device.

---

## 2. Point of Sale (POS)

The POS is where you ring up sales.

### Ringing up a sale
1. **Find items** — type a name or SKU in the search box, or **scan a barcode**.
   - **Scanning:** just scan the item's label — it's **added straight to the
     cart** and you'll see a green "Added: …" confirmation. Scan the next item,
     and so on.
   - **Typing a name:** results appear below; click one to add it to the cart.
2. **Review the cart** on the right — remove a line with the trash icon.
3. **Discount (optional):** type a dollar amount in the Discount box. **The
   discount is shared with the consignor:** each item carries its share of it (by
   price), and the consignor's split is worked out on what the item actually sold
   for. Example: a $150 item with $75 off at a 50% split → **$37.50** to the
   consignor (not $75). Store-owned items in the same sale take their share too.
   The consignor's ledger line says e.g. *“$150.00 less $75.00 discount, 50% split”*.
4. **Loyalty points (optional):**
   - In the **Loyalty Points** box, type the customer's **email** → **Find**.
   - Their available points show. Enter how many points to **redeem**
     (100 points = $1). The discount is applied automatically. Points are the
     store's reward, so they **don't** reduce the consignor's share.
5. **Choose payment:** **Card** (Clover) or **Cash**.
6. Click **Charge $X.XX**.
7. A **receipt** pops up — **Print Receipt** or Close. Points are awarded to the
   customer automatically (1 point per $1 spent) when a customer is attached.

### Sold today (the day's sold items)
Under the search box on **New sale**, the **Sold today** list shows every item
sold that day, newest first: the **time**, the item and SKU, **the consignor's
name** (or *Store-owned*), the customer if one was attached, how it was paid
(**Cash**, **Card**, **Online** for web orders, or **Marked sold** for items you
set to Sold by hand), and the price. Use it to find something you sold, or to
check what a consignor sold today.
- The line above the list shows the **number of items sold and their total**
  (tag prices, before tax and discounts).
- **Other days:** use the **‹ ›** arrows or the date box to look at an earlier
  day; **Today** jumps back. Days follow the store's own timezone.
- **Find in this list:** on a busy day, type part of an item name, SKU,
  consignor or customer to narrow the list.
- **Refunded** items stay on the list crossed out with a red *Refunded* tag,
  and don't count toward the day's total.
- Click any line to open that item.
- The list updates as soon as you finish a sale.

### Refunds
At the top of the POS screen, switch from **Sell** to **Refund** to undo a sale.
1. **Scan the sold item** (or type its SKU) in the box. A refund card appears on
   the right showing what it sold for and, for a consigned item, the **consignor
   credit that will be reversed**.
2. Choose how the item comes back:
   - **Refund & relist** — the item goes back on the floor as **Active**, ready
     to sell again.
   - **Refund & return to consignor** — the item is marked **Returned**.
3. Either way, the consignor's **Ledger** gets a matching **debit** (a red
   `ADJUSTMENT`) that **reverses the sale credit**, and their balance drops by the
   same amount.
   If the item had **consignor charges** (dry cleaning, alterations…, see
   *Consignor charges* below), those are **given back** at the same time, so the
   card's "Reverses credit" line is followed by "Gives back item charges". The
   charges stay on the item and come out again if it sells again.
4. The refund card shows **"Refund to customer (incl. tax)"** — the exact amount
   to hand back (the item's price, less its share of any discount, plus the
   sales tax charged on it). The refund is recorded against the original sale,
   so **Insights, Reports and exports show revenue and tax net of refunds**, and
   any **loyalty points** the customer earned on the refunded amount are taken
   back. An item can only be refunded once per sale.

### Sales tax
The register uses the **tax rate saved in Settings** (Settings → Store → Tax
rate), and that same rate is what gets recorded on every sale — the POS label
shows it, e.g. "Tax (6%)". **Check that this is set to your correct rate.** If no
rate is saved, the POS shows a warning.

If a sale can't be completed (for example an item was just sold at another
register), the POS now tells you so and nothing is recorded.

Notes:
- Only a **Sold** item can be refunded; scanning anything else shows why it can't.
- The reversal uses the **price the item actually sold for** (not its current
  price). If the consignor was already paid out, their balance can go negative —
  that simply means they owe that amount back.
- The **customer's** money (card/cash) is returned on your payment terminal; the
  refund here handles the inventory and the consignor's ledger.

### Notes
- Only **Active** items can be sold. Sold/returned items won't scan into a sale.
- Card payments create an order in your Clover account; the actual card charge
  happens on your Clover device/terminal.

---

## 3. Inventory

Manage every item in the store. Open **Inventory** from the sidebar.

### Views & sorting
- Top-right, switch between **List**, **Cards**, and **Compact** views.
- In **List** view, click any column header (Item, Brand, Consignor, Price,
  Added) to sort; click again to reverse.
- **Status tabs** (Active / Sold / Returned / Expired) filter what you see.
- **Search** by title, brand, SKU, or consignor name.

### The scan box
At the top there's a **Scan** box. Scan a barcode or SKU (or type it and press
Enter) and that item **opens for editing** immediately — handy for quick price
checks or edits at the counter.

### Adding an item
1. **Inventory → Add Item**.
2. Fill in the details: title, brand, size, condition, price, consignor, category.
3. **AI Item Entry (optional):** drop a photo and the assistant fills in the
   title, brand, category, condition, size, color, description, and a suggested
   price for you to review.
4. **Photos:** drag-and-drop up to **10 photos**; the first is the main image. Photos (up to
   25 MB each) are shrunk automatically when saved, so they upload from your phone
   at full quality but take up far less storage.
   **Change the order:** under each photo, **‹ ›** move it left or right and **★**
   makes it the **main** photo (the first one — shown first on the website). On a
   computer you can also drag a photo onto another spot. Click **Save Item** to keep
   the new order. Example: to move the main photo to the end, click its **›** until
   it's last.
   **Rotate a sideways photo:** the two round buttons at the top-left of each photo
   turn it a quarter turn **left** (↺) or **right** (↻); press again to keep turning.
   Then click **Save Item** — the website and tags show the turned photo from then
   on. Works on **Add Item** and **Edit Item** (open the item from Inventory → Edit).
   **Swap a photo for a different picture:** press the **✎ (Replace)** button at the
   bottom-right of the photo and pick the new picture. It takes the old one's place
   (so the main photo stays the main photo) — the item, its **SKU** and printed tag
   don't change. Click **Save Item** to keep it. Replace works even when the item
   already has the most photos (10).
5. **Custom SKU (optional):** type your own SKU (e.g. `CC-DRESS-001`) or leave
   it blank to auto-generate.
6. **Barcode:** scan a barcode into this field (or leave blank to use the SKU).
7. **List on public online shop:** toggle on to show the item at your `/shop`.
8. **Save** → you'll get the SKU and a **Print Label** button.

### Quick Intake (camera-first, for the tablet)
For adding many items fast — especially on the **store tablet** — use **Inventory
→ Quick Intake** (or **Quick intake** on a consignor's Items tab to start with
them pre-selected).
1. **Search the consignor by name** and tap them in the list — they stay locked
   for the whole batch, so you never re-select. (Opening it from a consignor's
   Items tab pre-selects them.)
2. Tap **Photograph the item** → the tablet **camera** opens → snap the item.
3. The **AI reads the photo** and fills in the title, price, condition, brand,
   size, and description. **Add angle** to attach more photos of the same item.
   It writes like a resale listing: the exact **style name** when it recognizes
   it confidently (e.g. "Marc Jacobs The Snapshot"), materials and finish
   (saffiano or pebbled leather, suede), hardware tone, silhouette (crossbody,
   pump, block heel, pointed toe), and visible wear in resale terms. If it isn't
   sure of a style it describes the item instead of guessing, and it never calls
   an item "authentic" — authentication stays with you. A clear, well-lit shot
   with the logo or label visible gives the most exact result. Allow about
   10–20 seconds.
   - **Look it up online (optional):** tick **Look it up online** under the
     camera button before you snap. The AI then searches the web (the brand's
     site and resale listings like The RealReal and Fashionphile) to confirm the
     exact style, materials and original retail price, and uses what it finds
     for the description and suggested price. The review screen lists the pages
     it **Checked online** so you can tap through and double-check. It takes
     about **30–60 seconds** and costs a bit more per item, so turn it on for
     designer pieces and leave it off for everyday items. The tablet remembers
     your choice. If the search finds nothing, the details come from the photo
     alone and the screen says so. The same checkbox appears in the AI Item
     Entry box on Add Item and Edit.
   - **Retail price — “was”** (filled in by the AI when it knows it) shows crossed
     out next to your price on the website. Tick **Show on website** to put the
     item online as you save it — the tick stays on for the next item.
   - **Website section** (e.g. *Men's Suits & Blazers*) is filled in by the AI from the photo;
     change it in the drop-down if needed. It decides where the item shows in the
     online shop.
4. **Glance and adjust** (mainly the price), then **Save & next item** — it saves
   to that consignor and instantly resets for the next piece.
5. Everything you add shows in **Added this session** with a **Print KYS tag**
   button for each, plus a link to the consignor's items.

So a whole bag becomes **snap → confirm → save**, repeated. (The AI needs
`ANTHROPIC_API_KEY` set — see the Admin Guide.)

### Editing an item
Click any item (row or card) in Inventory to open the quick **Edit** window
(title, SKU, barcode, brand, size, condition, price, cost, location, status),
with **Print**, **KYS Tag**, and **Delete**. For the complete form — the same
one as Add Item, with **photos, AI photo auto-fill, color, description, category,
online listing**, etc. — click **Full edit** in that window, or edit from a
consignor's **Items** tab (the pencil opens the full editor directly). After
saving, you're returned to wherever you came from (e.g. back to the consignor
you were reviewing). Deletion is blocked for sold items.

### Consignor charges (dry cleaning, alterations, authentication)
When you pay for work on a consigned item that the consignor should cover,
record it on the item so it comes out of their payout. Open the item's **full
editor** and find the **Consignor charges** card (under **Pricing & Ownership**;
it appears for consigned items only).
1. Tap a quick pick (**Dry cleaning**, **Alterations**, **Authentication**,
   **Repair**) or type what the charge is for.
2. Enter the amount and click **Add** (or press Enter). Add as many charges as
   you need; they're saved right away, no need to click Save Item.
3. The split line above it shows the effect, e.g. *"Consignor gets $108.00 −
   $50.00 charges = $58.00"*.

**When the money comes out:** charges are deducted **when the item sells**
(at the POS, online, or when you mark it Sold). The consignor's **Ledger** then
shows the sale credit plus one **CHARGES** line listing each charge, e.g.
*Charges for "Wool coat": Dry cleaning $15.00, Alterations $10.00*, and their
"item sold" email shows the charges and what was added to their balance. The
consignor sees the same line in their portal.
- **Unsold items aren't charged.** If an item is returned to the consignor
  without selling, its charges are never deducted. Collect them at pickup if
  your agreement says so.
- **Refunds give charges back**, and they're deducted again if the item resells.
- **Changing charges after the sale:** a charge added to an already-sold item
  comes off the balance right away. Removing a charge that was already deducted
  (the **×**) puts the amount back on the balance.
- **Splitting a set** shares its charges evenly across the pieces (e.g. $10
  authentication on 3 pieces → $3.34, $3.33, $3.33).
- A charge can be more than the consignor's share of the sale; their balance
  simply goes down by the difference.
The full editor also has **Retail price — “was” (optional)** under the price: the
original retail price, shown crossed out on the website (see §9).

### Splitting a set into pieces
For a set that can sell piece by piece (for example five pieces of jewelry at
$25 each, or $125 for all): open the item's full editor and click **Split into
pieces** (it's under **Print** on the right).
1. Enter the **number of pieces** and the **price each** (it fills in the total
   divided evenly — change it if the pieces aren't equal), and a **name for the
   pieces** (e.g. "Jewelry piece").
2. Click **Split**. The set is replaced by separate items named "Jewelry piece —
   1 of 5" and so on, each with its own SKU, for the same consignor and split %.
   Any cost is shared out evenly.
3. Click **Print N tags** to tag every piece, then **Done**.

Each piece now sells on its own at the POS (scan its tag), and the consignor is
credited for just that piece — it shows as sold on their page while the rest
stay active. To change one piece's price or name, edit it like any item. Only
an unsold item that has never been through a sale can be split; save any edits
to the set before splitting, because the pieces copy its saved details.

### Print report
**Inventory → Print report** prints a list of the items you're looking at — the same
filters, search and order as the screen (e.g. *Active · With photos · On website*), or
just the ticked items if any are ticked. Each line has a **photo**, the item and SKU,
**brand**, **style type** (its section, like *Women's Sweaters*), size, consignor,
price and date added, with the item count and total at the top. Options:
- **Include photos** (on by default — small copies, so long reports print quickly).
- **Group by style type** — a summary table (items and value per style type), then the
  items under each style type.
It prints in landscape; choose "Save as PDF" in the print window to keep a copy.

### Bulk actions
Select items with the checkboxes (or "select all"), then use the blue bar:
- **Print labels** — prints a scannable label for every selected item.
- **Markdown %** — reduce the price of all selected items by a percentage.
- **List online / Unlist** — show/hide on the public shop in bulk.
- **Mark Returned** — change status in bulk.
- **Delete** — remove selected items (sold items can't be deleted).

### Labels & KYS tags
Two print formats, both with a **scannable Code128 barcode** (the item's barcode,
or its SKU):
- **KYS Tag** — a branded **2" × 2"** hang tag with the **Classic Consigns by KYS
  logo**, a **short description** (the item's title), the **Size**, **Price**,
  **Consignor**, the SKU barcode, and SKU text. The title always prints (up to two
  short lines); a long consignor name is kept to two lines and ends in "…" if
  needed, so it can't push the title or the SKU off the tag.
  Designed to print on your **own printer**. Print it from the **Add-Item**
  screen, an item's **Edit** window ("KYS Tag"), Quick Intake, the inventory bulk
  bar (**Print KYS tags**), or a consignor's page (**Print all tags** / **Print N
  selected tags**).
  - **Avery tag sheets (95316 / 22806 — 12 tags per sheet, 2" × 2"):** this is the
    standard setting. A small box asks **where printing starts**: tap the first
    **empty** square on your sheet (1–12, left to right, top to bottom) so you can
    finish a part-used sheet, then **Print**. Tags that don't fit continue on the
    next sheet. The top of each tag is kept clear for the pre-punched string hole.
  - Printing happens **right in the page** (no pop-up windows), so the browser
    can't get stuck behind a hidden print window. If you use Windows' own print
    box (**Print using system dialog**, Ctrl + Shift + P) and it seems to vanish,
    press **Alt + Tab** to bring it to the front.
  - **In the printer window:** Paper **Letter**, Margins **None**, Scale **100% /
    Actual size**, and paper type **Cardstock** if your printer offers it. Put the
    tag sheet in the tray the right way up (try a plain-paper test first).
  - **If tags print off-centre** (the left column too far right, the right column
    too far left), the printer is **shrinking the page**. In Chrome's print window
    open **More settings** and set **Scale** to **Default** or **Custom 100**, never
    "Fit to printable area". With Windows' own dialog (Ctrl + Shift + P) on the
    **Canon G3270**: **Preferences → Page Setup → Page Layout: Normal-size** (not
    Fit-to-Page or Scaled), **Page Size: Letter**; **Main → Media Type: Matte Photo
    Paper**. The G3270 feeds from the rear tray — load the sheet **printable side
    up**, one at a time.
  - **Line it up once (Settings → Tag printing):** click **Print alignment test**
    and print it on **plain paper**.
    1. **Size check first:** measure the ruler line across the top — it should be
       exactly **6 inches** (0 to 6). If it isn't, type what you measured under
       **Printed size** and click **Fix the size**. This is the fix when the middle
       column fits but the left column sits too far right and the right column too
       far left (the printer is shrinking the page). Print the test again; the line
       should now measure 6 inches.
    2. Lay the test on a tag sheet and hold both up to a window. The squares should
       sit on the tags and the small circles on the holes. If everything is off by
       the **same** small amount, enter a **Nudge** (e.g. `0.05` right, `-0.03` up —
       inches) and test again.
    3. **Only one column or row off?** Under **Fine-tune one column or row**, move
       just that one: e.g. **Right column `0.2`** moves the right column 0.2" to the
       right (− = left); a row value moves that row down (− = up).
    4. Started over? **Reset to Avery layout** puts every setting back to the
       standard sheet and actual size. The setting is saved **on that computer** (each printer lines up a
    little differently), so set it up on each computer that prints tags.
  - Settings → Tag printing also has **Plain cardstock** (a grid with cut lines,
    to cut yourself) and **One tag per page** (for a printer that takes single
    2" × 2" tags), plus **Print a sample tag**.
  - **Tags for several consignors on one sheet:** in **Inventory**, search for the
    first consignor and tick the items you want, then search for the next consignor
    and tick theirs, and so on — ticks stay when you change the search (the bar shows
    e.g. "5 selected (3 not shown by this search)"). Then click **Print KYS tags**:
    all ticked items print together, filling the sheet. Or print one consignor's
    tags, then the next consignor's on the same sheet by starting at the first empty
    square.
  - **Print only the tags you pick:** on a consignor's page, the **Items** tab
    has a **checkbox on every item**. Tick the ones you want (or **Select all**),
    then click **Print N selected tags**. Only active items can be ticked; **Clear**
    unticks everything. The "Blank price" option applies here too.
  - **Blank price option:** tick **"Blank price"** (on a consignor's page) or
    **"Blank $"** (in the inventory bulk bar) before printing to leave the price
    as a **write-in line** (`$______`) instead of printing the value — handy for
    hand-writing or marking down prices. Size and Consignor still print.
- **Label** — the compact **2" × 1"** thermal label (title, brand/size, price,
  barcode). Print from the Edit window ("Label") — handy for a thermal label
  printer.

### Aging alerts
On the Active tab, items expiring within 14 days are flagged at the top so you
can mark them down or return them.

---

## 4. Consignors

The people who bring you items to sell. Open **Consignors** from the sidebar.

- **Views / sorting / search / multi-select** work the same as Inventory.
- **Show** (the dropdown next to search) picks which consignors to review. Each
  choice shows how many consignors match:
  - **Money:** *Owed money*, *Nothing owed*
  - **Items:** *Have items in the store*, *No items in the store*, *Items past
    their consignment period* (still on the floor after their end date — time to
    call about pick-up or donation), *Asked for items back* (requested through the
    portal)
  - **Portal:** *Portal on (logged in)*, *Portal on — no login sent*, *Portal off*
  - **Contact details:** *Missing email*, *Missing phone*, *No payout method chosen*
  - **Recent:** *Added in the last 30 days*

  Under the search box you'll see how many are shown and what they're owed;
  **Show all** goes back to everyone. It works together with search, and you can
  tick **Select all** to use the bulk actions on just the consignors shown.
- **Add** a consignor with the **Add** button (name, contact, split %). If someone
  with the **same email, phone or name** is already here, a **Possible duplicate**
  window shows them (with their items count and an **Open** link). Choose **Go back**,
  or **Add anyway** if it really is a different person.
- **Deleting a consignor** works when they have no items, earnings, payouts,
  contracts or messages (e.g. a duplicate added by mistake) — from the list's edit
  window or by ticking and **Delete**. If something is in the way, the message says
  exactly what (e.g. "has 19 items").
- **Click a consignor** to edit their name, contact, **split %**, and **portal
  access**, or open **Details** for their full items / earnings / payout history.
- **Bulk actions:** set split %, enable/disable portal access, delete.
- **Portal access is on by default.** Every consignor has the portal switched
  on, and the **Enable Consignor Portal** box is pre-ticked when you add a new
  one (untick it if you don't want it). Having the portal *on* isn't the same as
  having a *login*: a consignor can sign in only once they've been sent one.
  - In the list, a green **portal** tag means they have a login; an amber
    **no login sent** tag means the portal is on but they haven't been sent one.
  - On their page the badge reads **Portal active**, **Portal on — login not
    sent yet**, or **Portal off**.
  - To send a login, open the consignor and use **Email inventory** (their item
    list plus login) or **Resend portal access** (login only).
- **Balance** is what you currently owe each consignor. It goes up whenever one
  of their items **sells** — either through the POS or by **marking an item
  SOLD** from the Edit window. Once a consignor's balance is above $0 they appear
  on the **Payouts** page. (Changing a sold item back to Active reverses the
  credit.)
- When adding or editing a consignor you can set their **preferred payout
  method** (Check/Cash/Zelle/Cash App/ACH) with the matching details, and an
  **"If items don't sell"** preference: **Pick-up**, **Donate**, or **Continue
  consigning (30 days)**.

### Appointments (new-consignor booking)

Next to **Customers** and **Consignors** there's an **Appointments** tab for
booking **new/prospective consignors** into drop-off slots.

- **Schedule:** Saturdays only, **12:00–3:00 PM**, in four 40-minute slots
  (12:00, 12:40, 1:20, 2:00) — up to **4 appointments per day**.
- **Public booking page:** share **your site `/book`** (use **Copy booking
  link**). Prospective consignors pick an open Saturday slot and enter their
  name, email, and phone — no login needed. Taken slots show as unavailable.
  The page lists your rules (10-item first-visit limit; shoes & jewelry not
  counted).
- **Staff view:** the Appointments tab shows each upcoming Saturday with its four
  slots and who's booked. You can **Add** a booking manually, **cancel** one
  (trash icon), or **Block day** / **Unblock day** to close a Saturday (e.g. a
  holiday) so no new appointments can be booked.
- **Any day / any time (weekday exceptions & 5th/6th appointments):** click
  **New appointment** (top-right) to schedule someone on **any date and any
  time** — e.g. a consignor who can't do Saturday and wants Friday at 4:30 PM, or
  an extra person beyond the four Saturday slots. Pick the date and time, enter
  their details, and they get the **same email confirmation**. These show up under
  **"Also booked (extra times)"** on that Saturday (if it's a Saturday) or in the
  **"Other appointments"** section for weekdays. There's also an **"Add extra
  appointment (any time)"** link on each Saturday for quick extra bookings.
- **Email confirmations:** when someone books with an email address, they
  automatically get a confirmation email with the date, time, location, and the
  item/jewelry reminders. (If they don't enter an email, no confirmation is sent
  — but you'll still be notified, see below.)
- **You get notified of every booking:** each time someone books (online or
  added by staff online), the store receives a **"New appointment" email** with
  the person's name, time, phone, and email. It goes to your store email (set in
  **Settings → Store Information**), or to `kimberly@classicconsigns.com` if no
  store email is set. The Appointments page also **auto-refreshes**, so new
  bookings appear on their own within about 30 seconds.
- **Turn an appointment into a consignor:** once someone shows up and you're
  ready to set them up, click **Add as consignor** on their appointment. It
  creates a consignor record from their name/email/phone (50% split), removes the
  appointment, and opens the new consignor's page. If a consignor with that email
  already exists, it opens that one instead of making a duplicate.

### Layaway

The **Layaway** tab (next to Appointments) tracks layaway agreements.

- **New Layaway:** enter the buyer's **first name** and **last name** (first
  name is required), their contact info, the item(s), total price, the $5
  layaway fee, and the four payments (deposit today, then day 15, day 30, and the
  final at day 45). If you enter the buyer's **email**, they're automatically sent
  their **layaway agreement with the full payment schedule** when you save.
- **Automatic reminders:** the buyer gets an email reminder **every 2 weeks**
  from the start date until the layaway is paid off (it names the next payment
  due and the balance remaining). Reminders stop on their own once it's fully
  paid, completed or cancelled. They are sent during the day (8am–8pm), never
  overnight, and need an email address on the layaway.
- **Send reminder (manual):** each active layaway row has a **Send reminder**
  button — click it to email the payment reminder right now, whenever you need
  to. It doesn't change the automatic 2-week schedule. The row shows
  "Reminded <date>" for the most recent reminder of either kind.
- **Recording payments:** open a layaway (pencil). Two separate controls:
  - **Record a payment (+$)** — the normal flow: type what the buyer just handed
    you and it's **added** to their running total.
  - **Amount paid so far ($)** — the actual running total, which you can **edit
    directly** to correct a mistake (e.g. set it back to the right number if it
    was ever entered twice).
  Use one or the other for a given payment, not both — the **Balance remaining**
  shown right there updates live so you can confirm before saving. It marks
  **Completed** automatically when paid in full, and you can set Cancelled.
- The top cards show how many are active and the total outstanding balance.

### Borrowed (garment agreements)

The **Borrowed** tab tracks items lent out (e.g. for events).

- **New Agreement:** enter the borrower's **first name** and **last name**
  (first name is required), ID, phone, email, the dates
  borrowed/return, the item list, condition notes, and who's responsible for dry
  cleaning. If you enter the borrower's **email**, they're automatically sent the
  **agreement listing the items** and the terms.
- **Scan to add items (easiest):** in the item list area there's a **scan box** —
  scan each borrowed piece's **KYS tag** (or type its SKU and press Enter) and the
  app pulls that item's **brand, size, price, and consignor** straight from
  inventory and adds a line automatically. No more typing it all out.
- **Add from a photo (AI):** for an item that isn't in inventory, click **Add from
  photo (AI)**, snap/upload a picture, and it fills in a line (title, brand, size,
  suggested price) for you to tweak.
- You can still type or edit any line by hand in the box.
- **Automatic reminders:** the borrower gets a reminder email **3 days after
  borrowing** if the items are still out, and — if you set a return date —
  another on that date. Sent during the day (8am–8pm); an email address is
  required. Reminders stop once the agreement is marked Returned.
- **Send reminder (manual):** each agreement that's still out has a **Send
  reminder** button to email the borrower right now. The row shows
  "Reminded <date>" for the most recent reminder.
- Mark an agreement **Returned** (pencil → Status) when the items come back.

### Sip & Shop

The **Sip & Shop** tab is a **calendar** for scheduling private Sip & Shop
events (they run **7:00–10:00 PM**).

- **Schedule an event:** tap any day on the calendar (or **New Event**) and enter
  the **host's name, phone, email**, and **how many guests** are joining. Events
  show on the calendar as a pink name chip; tap a name to edit.
- **Host confirmation email:** if you add the host's email, they're automatically
  emailed a confirmation with the **date, the 7–10 PM time, their guest count**,
  and the perks (two wines, charcuterie, up to 15 guests, 15% store credit).
- **Reminder:** the host gets a reminder email a couple of days before the event.
- **Customers can book themselves:** share **your site `/sip-and-shop`** (use
  **Copy booking link**). Customers pick their own date, enter their info and
  guest count, and submit — it drops straight onto your calendar, emails them a
  confirmation, and emails you a "New Sip & Shop request" alert.
- Edit an event to change the date/guests or set it **Completed** / **Cancelled**.

### Consignor detail page
- **Delete several items at once:** on the Items tab, tick the items (or **Select all**,
  e.g. after a search) and press **Delete N** next to *Print selected tags*. It asks
  first and can't be undone. **Sold items are never deleted** — they're part of the
  sales and payout records (to take an unsold item back to the consignor, set its
  status to Returned instead).
- **Payout tab — what they'd get:** shows **Balance owed now** (from items already
  sold), their share of **every item still in the store** at today's prices (less any
  charges still to come off, like dry cleaning), and the **Estimated total payout**
  (the two added together). Each item is listed with its price, share, charges and
  what they get. **Markdowns update it straight away:** lower an item's price and its
  line shows the old price crossed out with *Marked down*, and the totals drop. (Items
  remember the price they were first tagged at from Dec 11, 2026; earlier markdowns
  weren't recorded.) A register discount is shared too, so the final amount can be a
  little lower. The old Payouts tab is now **Payout history**. The Items tab also
  shows a crossed-out old price on marked-down items.
- **Items tab — search, Show and Sort:** next to **Select all**, type in the search
  box to find an item by name, brand, SKU, size, color or description. **Show** picks
  All items, Active, Sold, Returned, Donated or Expired (each with a count), and
  **Sort** orders them by newest, oldest, price, name, brand or **size** (XS → 3XL, then
  numbers). Your sort choice is remembered on that computer. Each row shows the size.
  While searching, **Select all shown** ticks only the items you can see (other ticks
  are kept), so you can print tags for just those.
Shows KPI cards (balance, earned, active, sold), and tabs for **Items**,
**Ledger** (every credit/debit), and **Payouts**. You can **issue a payout**
here (Check / Cash / ACH).

- **Download report:** the **Download report** button opens a clean, printable
  summary of that consignor — their contact/split, the KPI totals, every item
  (with SKU, price, status), and their payout history. Use your browser's
  **Print** dialog to print it or **Save as PDF**.
- **Email inventory (onboarding):** the **Email inventory** button emails the
  consignor a welcome message with **their list of items** (title, SKU, size,
  price) and a link to their **Consignor Portal** so they can track items going
  forward. You'll be asked which email to send to:
  - Enter **your own email** to **test it first** — a test send makes **no
    changes** to the consignor's portal.
  - Send to the **consignor's own email** to go live — this also **enables their
    portal** and includes a temporary login password in the email so the link
    works right away.
- **Resend portal access:** the **Resend portal access** button issues a **brand-new
  temporary password** (the old one stops working), emails it to the consignor with
  the login link, and flags the account so they must **choose their own password
  the first time they sign in**. Use this if a consignor is locked out or never set
  a password. If there's no email on file (or email isn't configured), the button
  shows you the temporary password to share with them directly.
- Editing an item from here (or adding one) returns you right back to this
  consignor's page when you're done.
- **Emails sent (history):** an **Emails sent** panel lists every inventory and
  contract email sent for this consignor, with the **date & time**, type, who it
  went to, and whether it was a real send, a **test**, or **failed** — so you
  always have a record of what was sent and when.

- **Notes:** there's a **Notes** box on each consignor's page — type anything
  you want to remember (preferences, reminders, special arrangements) and
  **Save notes**. It's kept with the consignor.
- **Item notes:** open an item's **Edit** window (pencil on the Items tab) and
  use the **Note** field to jot anything specific to that item. Saved with the item.
- **Consignor payout preview:** the Edit window shows the **consignor's payout**
  (price × their split %) live as you change the price. If you edit the price of
  an item that's already **SOLD**, saving automatically re-adjusts the
  consignor's credit and balance to match. (The **Sync sold items** button on the
  Payouts page also corrects any sold items whose price changed earlier.)
- **Returns on the ledger:** when you mark an item **Returned** — the pencil →
  **Status → Returned** on the Items tab, or **Mark Returned** as a bulk action in
  Inventory — the consignor's **Ledger** records it as *Returned: "&lt;item&gt;" to
  consignor* at **$0.00** (a return moves no money, so the balance is unchanged).
  It's logged once, the first time the item becomes Returned.

---

## 5. Customers

Your loyalty members. Open **Customers** from the sidebar.

- **Views / sorting / search / multi-select** as above.
- **Add** a customer (name, email, phone).
- **Click a customer** to edit name, email, phone, and **loyalty points**, or
  delete them.
- **Purchase history:** the customer's detail panel shows their **visits**,
  **lifetime spend**, and a full **Purchase history** — every item they've
  bought, grouped by sale (date and amount), with each item's price and which
  consignor it came from.
- **Bulk actions:** add points to many at once, or delete.
- **Show filter** (under the search box): pick **All customers**, any **tag** —
  for example **Website sign-up** to see everyone who joined your email list on
  the website — or **Unsubscribed from emails**. Each choice shows how many people
  it has. Search works inside the filter, and **Show everyone** goes back.
  Customers who unsubscribed carry a small *Unsubscribed from emails* note on
  their card.
- Customers earn **1 point per $1** spent (when attached to a sale) and redeem
  **100 points = $1** at the POS.

### Kiosk sign-in (digital guest book)
Replace the paper guest book with a tablet. Share **your site `/welcome`** (use
the **Kiosk link** button on the Customers page to copy it), open it on the
tablet in full-screen, and set the tablet to **kiosk / Guided Access mode** so
customers stay on that page.

- Customers enter their **name, email, phone**, and optionally their **birthday**
  (month/day, for birthday offers) and **how they heard about you**.
- It creates their customer record (or updates an existing one — matched by email
  or phone, so no duplicates), shows a friendly **thank-you** screen, and
  **resets automatically** for the next guest.
- No login is required and the rest of your store stays private.

---

## 6. Payouts

Pay your consignors. Open **Payouts** from the sidebar.

- **Pending Balances** tab lists consignors who are owed money.
- Select who to pay, choose the **method** (Check, Cash, **Zelle**, **Cash App**,
  or ACH), and process — checks are numbered sequentially.
- For **Zelle / Cash App / Check**, you'll be asked for the destination (their
  Zelle phone/email, Cash App $Cashtag, or mailing address). It's saved on the
  consignor, so next time it's pre-filled. Batch payouts use each consignor's
  saved details automatically.
- **Sync sold items** (top-right of the Payouts page) credits consignors for any
  items already marked **SOLD** that aren't yet showing a balance — for example,
  sales brought in through a data import. Normally selling an item (via the POS
  or by marking it SOLD) credits the consignor automatically; use this button
  once after an import, or any time a sold item isn't reflected on a balance.
- **Payout History** tab shows everything you've paid.
- **Search and filters** (under the tabs):
  - The **search box** finds a consignor by name, email or phone on **Pending
    Balances**, and by name, email, **check number** or note on **Payout History**.
  - **Pending Balances:** filter to **Payout requested**, **$25 / $50 / $100 or
    more**, or **Under $25**, and **sort** by last name, first name, or balance
    (high → low or low → high).
  - **Payout History:** filter by **date** (this month, last month, last 90 days,
    this year, last year), **method** (Check, Cash, Zelle, Cash App, ACH) and
    **status**.
  - While a search or filter is on, it shows **how many are shown and their
    total**, and **Clear** resets everything. The select-all box ticks only the
    people shown, and changing the search or a filter clears the ticks, so nobody
    hidden gets paid by mistake.
- You can **edit a past payout** (amount, method, destination, status, note) from
  the **Payouts** tab on a consignor's page — changing the amount automatically
  re-adjusts their balance and ledger.
- Consignors with portal access can also **request a payout** themselves. A
  consignor who has asked shows a **"Payout requested"** badge on the Payouts
  page; issuing their payout fulfils the request automatically.

---

## 7. Contracts

Consignment agreements with e-signature. Open **Contracts** from the sidebar.

1. **New Contract** → pick a consignor → optionally **send the signing link by
   email**.
2. The consignor opens the link, reads the agreement, **signs on screen**, and
   submits. Their signature, IP, and timestamp are recorded.
3. The contract's status moves **Draft → Sent → Signed**.
4. Click the eye icon to view a contract (and its signature).
5. **Resend / fix the email:** click the **paper-plane (Send)** icon on a contract
   row to re-send the signing link. You'll be asked which email to send to —
   enter your own to **test**, or **correct the consignor's email** if it was
   wrong. The consignor opens the link and signs **without any login or
   password**.
6. **Download / print:** open a contract (eye icon) and click **Download** to get
   a clean printable copy — the full agreement, the **signature**, and the signer
   details (name, date, IP). Use your browser's **Save as PDF** or print it.

The agreement text is your store's standard template; the owner can edit it in
**Settings → Contract Template**.

---

## 7a. Time Card — employee hours & payouts

Next to **Items** and **Contracts** there's a **Time Card** tab (also reachable at
**your site `/admin`**). It's a simple log for tracking staff work and pay.

- Each row records a **Date**, **Employee name**, **Phone number**, **Work
  hours**, and **Payout** (plus an optional note).
- **Add** — click **Add** (top-right) to log a new entry. Fill in the name,
  date, hours, payout, and optional phone/note, then **Add entry**.
- **Calendar** — a monthly calendar sits above the table.
  - **Tap any day** (including future dates) to open the Add form with that date
    pre-filled, so you can schedule upcoming shifts.
  - Each day shows the **employee names** working that day, color-coded. A
    **color legend** of all employees appears under the calendar.
  - **Select many days at once:** click **Select days**, then click the days you
    want (hold **Shift** and click to pick a whole range). Click **Log hours for
    N days** and the hours/employee you enter are applied to *every* selected
    day in one go — great for scheduling a recurring week or a vacation block.
  - Use the arrows (or **Today**) to move between months.
- **Edit** — click the pencil on any row to change it, or **Delete** it.
- The cards at the top total the number of **employees**, **hours**, and
  **payout** across all entries.

---

## 8. Store Insights & Reports

- **Store Insights** — charts for 30-day revenue, top categories, and inventory
  status.
- **Reports** — key numbers plus **CSV export** for Sales, Inventory,
  Consignors, and Ledger (with optional date range). Great for bookkeeping.
- **Email Activity** (on the Reports page) — a store-wide log of every email the
  platform has sent (inventory, contract, appointment, and Sip & Shop), with the
  **date & time**, type, recipient, subject, and status (Sent / Test / Failed).
  (Per-consignor inventory & contract emails also appear on each consignor's
  page.)

---

## 9. Your public website

The store's website — home page, shop, item pages, About, Services, Consign,
Events, Gallery and Policies — runs on this same system, in the pink, purple and
gold Classic Consigns look with twinkling sparkles. Open it any time from
**More → Website → View website**. (When you're signed in, going to the site's
main address takes you to your dashboard; **View website** shows the public site.
Staff sign in at **/login**; the website footer also has a **Staff login** link.)

**How the site is laid out:**
- **Menu:** Shop (New arrivals, Women, Men, Shoes & Accessories, **Luxury**) · Consign ·
  Services · Events · About (Our story, Gallery, Testimonials, Sponsorship) ·
  **Contact**. On phones the ☰ button opens the same list. Everything is also in
  the footer.
- **Phone number** (tap to call), **email** and **Get directions** are in the
  header, the footer and on the **Contact** page, which also has a Google map, the
  hours and your **parking note**. The store number (**443-841-9730**) also shows as
  a tap-to-call line on the Services booking form, the Consign page and next to
  every item's hold form. The phone number and email come from
  **Settings → Store Information** — change them there and the whole website updates.
- **Home page:** the headline *“Classic style, consciously consigned.”* and what the
  store is sit beside the home photo (never on top of it), with the style quotes
  underneath in smaller type. Below the intro come the **Shop the boutique** tiles.
  New arrivals aren't shown on the home page (to keep it uncluttered) — visitors find
  them under **Shop → New arrivals** or the hero's **Shop new arrivals** button.
- **Phones:** items show **two per row**; the shop's filters fold behind a
  **Filters** button so items come first.
- The **email sign-up pop-up** waits until a visitor has looked around (about 25
  seconds and a second page or scrolling halfway) — never the moment they arrive —
  and shows at most once a month.
- The **announcement bar** has a pause button.
- Links shared on Facebook, Instagram or by text show a **preview** (photo, name,
  price), and Google gets your **address, phone and hours** and each item's price and
  availability, which helps the store show up in searches.

### Getting items on the website
**Fastest way — Inventory → Add to website:**
1. In **Inventory**, tick **With photos** and choose **Not on website** to see the
   items with pictures that aren't online yet.
2. Tick the items you want (or **Select all**), then click **Add to website…** in
   the bar that appears.
3. Each item gets its **section** automatically — *Men's Suits & Blazers*, *Women's Dresses*,
   *Women's Fine Jewelry* and so on — chosen by the AI from the title, brand, size
   and description (or by a keyword guess when AI isn't available). Ones marked
   *please check* are worth a glance; change any section with its drop-down.
4. Click **Put N on website**. They appear in those sections of the shop right away.

**Taking items off:** click the **✕** on an item's green **On website** badge, or
tick several and click **Take off website**. They stay in your inventory and can be
added back any time. To **move an item to a different section**, tick it and use
**Add to website…** again — it shows the current section, which you can change.

**Other ways:**
- Tick **List on public online shop** on an item (full editor), or **Show on
  website** in **Quick Intake** (it stays ticked for the next item). Only active
  items show; when an item sells it disappears from the website by itself, and
  its page says it has found a new home.
- Give it a **category under Women or Men** — e.g. *Women's Dresses*, *Men's
  Suits & Blazers* — so it appears in the right section of the shop. *Women's Accessories*,
  *Women's Fine Jewelry*, *Women's Shoes & Boots* and *Men's Shoes & Accessories*
  also make up the **Shoes & Accessories** section.
- **Luxury** (Shop → Luxury) fills itself with two kinds of items on the website:
  - any item priced **$300 or more**, whatever the brand — so a $350 Coach or Kate
    Spade bag is there, but a $45 Coach wristlet isn't;
  - any item whose **brand** — or title, if the brand box is empty — names a designer
    on your **luxury brands** list (Chanel, Louis Vuitton, Gucci, St. John, Hermès and
    so on), at any price.

  Fill in the **Brand** box so designer items land there. To change the $300 amount
  (blank turns it off) or the designer list (one per line): **Website → Shop →
  Luxury**, then **Save changes**.
- **Retail price — “was” (optional):** the original retail price. The website
  shows it crossed out next to your price, with a badge like *“78% off retail”*.
  The AI fills it in when it knows the item's retail price (more often with
  **Look it up online**).
- Add up to 10 photos — visitors click or swipe through them on the item page,
  where the whole garment is shown (never cropped). **Tapping a photo opens it full
  screen**, with arrows (or swipe) to go through the rest; gallery photos enlarge
  the same way. Shop pages show larger photos, three to four across.
- Visitors can sort by newest, price or **biggest savings** (it changes as soon as
  they pick), filter by size, and search by brand or item. Sizes are tidied
  automatically — *3xl*, *3XL* and *XXL*-style spellings show as one **3XL** /
  **2XL** chip — and grouped (women's clothing, men's clothing, shoes…). Sections
  with nothing in them are hidden.

### The Website page (More → Website)
Owners and managers edit everything here; changes go live when you click
**Save changes** (the bar at the bottom of the screen).
- **Photos:** upload the home page photo(s) (up to **8** — they take turns, each one slowly floating — a gentle zoom and drift — while it shows), the three
  **Shop the boutique** tiles (Women, Men, Shoes & Accessories), your **portrait**
  for the About page (tick **Flip photo** for a selfie so writing reads the right
  way), a **giving back** photo, and the sign-up pop-up photo. Click **Replace** or
  **Remove** to change one.
  Each shop tile has **Show the whole photo** (on by default): the full picture shows,
  head to toe, with a soft blurred copy filling the space beside it. Untick it to
  fill the tile edge to edge instead (the top and bottom of a tall photo may be cut
  off). The preview above the box shows how it will look.
- **Home page:** the **scrolling sales banner** messages, the **style quotes** that
  fade in and out over the home photo (with who said them), optional **background
  music** (an MP3 you're allowed to play for your business — visitors press
  “Play music”; it never starts on its own), the **Google reviews badge** (update
  the rating and count now and then — once Google reviews are connected, the live
  numbers replace them automatically; **Link to your Google profile** can be left
  blank to use your Google Maps listing), the **email sign-up pop-up** (on/off, headline
  and offer) and your **social links**.
- **Hours & events:** the hours shown across the site, a **Parking & getting here**
  note for the Contact page, your **events** (date, name,
  time, place — past events drop off on their own), and the mobile number that
  should get a **text for every new request**.
- **Consign page:** upload your **consignment agreement (PDF)** — visitors get a
  *Download the agreement* button — fill in **Terms at a glance** (your share,
  consignment period, price reductions, unsold items, getting paid; **Start with the
  usual 5** adds those headings for you to complete — a term with no details isn't
  shown), and edit the **What we take / What we don't take** lists.
- **Gallery:** upload a **photo, flyer or short video** (photos up to 25 MB, videos
  up to 100 MB) with a title, description and date; it appears on the Gallery page
  right away, newest first. Photos and flyers show **whole, at their own shape** (a
  tall flyer isn't cut off) on the Gallery page and the home page preview; tapping
  one still opens it full screen. Picked the wrong file before adding? The **✕** on the
  picture (or **Remove**) clears it, and **Choose a different file** swaps it.
  Once added, each photo under **On the gallery** has **Hide** (takes it off the
  website without deleting it — **Show** brings it back) and a red **trash can**
  (deletes it for good, after you confirm).
- **Requests:** see below.

### Sponsorship, Testimonials and Stylists (Website page tabs)
- **Sponsors & social:** add each **sponsor or partner** — logo, name, type (*Sponsor*,
  *Marketing partner*, *Community partner* or *Media*), a short description and a
  link. They appear on the website's **Sponsorship** page, grouped by type, with a
  **Become a sponsor or partner** button (it opens the booking form on
  *Sponsorships & partnerships*).
  - **Posts from Facebook, Instagram and TikTok:** open the post in the app, tap
    **Share → Copy link**, and paste the link. The post shows on the Sponsorship page
    exactly as it looks on that platform (photo or video and caption). The post must
    be **public**. (Showing your whole feed automatically would need each company to
    approve a connection to your business accounts; pasting links works today.)
- **Stylists:** add each stylist's **photo, name, title, specialties, bio** and
  (optionally) Instagram link. The Services page then shows **Meet our stylists**;
  clicking one opens their profile with a **Book with …** button. When a client books
  **Personal shopping & styling**, they can pick a stylist (or *No preference*) and see
  that stylist's photo and short bio; the request — and its email — says who they chose.
- **Testimonials:** the website's **Testimonials** page shows
  - your **live Google rating, review count and Google's 5 featured reviews**,
    refreshed every few hours, with **Read all reviews on Google** and **Leave a
    Google review** buttons — once Google is connected (see the Admin Guide). The home
    page rating badge then updates by itself too. Google only shares 5 reviews with
    websites; the rest stay on Google, one click away.
  - a **Yelp card** beside the Google one with your Yelp stars, review count and a
    **Read on Yelp** link. Yelp doesn't share these with websites for free, so type
    them in the **Yelp** section of the Testimonials tab and update them now and then.
  - **testimonials you add** (from emails, Facebook, cards or in person — or a
    favourite Google or Yelp review copied in): name, where it came from, stars, date and the
    words.

### Visitors (who visits the website)
**More → Website → Visitors** (owners and managers only) shows how many people visit
the website. Pick **7 days, 30 days, 90 days or 12 months** at the top.
- **Visitors today**, **visitors** and **page views** for the period, compared with the
  period before, and **pages per visitor**.
- A **chart of visitors per day** (per week for 90 days, per month for 12 months).
  Hover a bar for that day's numbers, or press **Show as table**.
- **Where visitors come from:** Google, Instagram, Facebook, TikTok, Yelp, Pinterest,
  other searches, other websites, or **Direct** (typed the address or used a bookmark).
- **Devices:** phone, tablet or computer.
- **Most viewed pages** and **most viewed items** — handy for seeing which pieces
  get attention.

Good to know:
- A person is counted **once per day**, however many pages they look at.
- **Your own visits don't count while you're signed in** to the platform, and
  search-engine robots are skipped.
- It's private and anonymous: no cookies, nothing shown to visitors, and no names or
  addresses are kept — just the numbers.
- **Tip:** to see which posts bring people in, add `?utm_source=instagram` (or
  `facebook`, `tiktok`, `email`…) to the end of the website link you post, e.g.
  `https://www.classicconsigns.com/?utm_source=instagram`.

### Requests from the website
- **Services → Book an appointment:** visitors choose a service (styling,
  wardrobe for shoots & shows, Sip & Shop party, ensemble rental, layaway,
  vending), a preferred day and time, and how they want their confirmation —
  **email, text or both**. Consignment drop-offs still use the Saturday booking
  page (**/book**), which the website links to.
- **Item page → Request a hold:** visitors ask you to hold an item or ask a
  question about it.
- Each request is **emailed to you** (Settings → Notifications address) and, once
  text messages are set up, **texted** to the number on the Website page. The
  customer gets a confirmation by the way they chose.
- On the Website page → **Requests**, call or email them back, then click
  **Mark handled**. **Handled** shows past ones (**Reopen** puts one back).

- **Reply from here:** each request has a **Reply** button. Write your answer (or tap
  a starter — *Confirm* / *Suggest another time* for bookings, *It's on hold* /
  *It's sold* for holds — then edit it) and press **Send reply**. It goes by **email**
  (and by **text** too if texts are set up and they asked for texts). The email
  includes a summary of what they asked for, and if they reply, it comes to the
  store's email address from **Settings → Store Information**. **Mark handled after
  sending** is ticked for new requests. Every reply is kept under the request
  ("You replied … by email"), so everyone on the team can see what was said.
- **Sales pitches and spam** (someone selling a service through the booking form):
  no need to reply — just **Mark handled**.

### Email sign-ups
Visitors join your list from the home page or the pop-up (shown once a month to
new visitors, with a *No thanks* option). They must enter their **first name, last
name, email and phone number**; texts stay optional (a separate tick box). Each person becomes a customer tagged
**Website sign-up** (and **Website texts** if they also want texts), so you can
reach them with **Email blast** or the content feed by choosing that tag. The
Website page shows how many have signed up.

Sign-ups go straight into **Customers** — the same list the kiosk sign-in
(`/welcome`) fills. On the **Customers** page, set **Show** to **Website sign-up**
to see just them. If someone who unsubscribed signs up on the website again, they
are put back on the list.

### Policies
The **Policies** page covers *all online sales are final*, free shipping over
$100, layaway, payment methods and a **privacy policy**. Read it over and tell us
if anything should change.

> Online checkout (paying by card on the website through Clover) is the next
> phase; for now visitors request a hold and you arrange payment and pickup.

---

## 8a. Messages (unified inbox)

**More → Messages** is your inbox for conversations with **consignors and
customers**, all in one place. (Needs the "messages/comms" permission — owners,
managers, and associates have it.)

- The **left list** shows every conversation, newest first, with an **unread
  badge** when someone has written to you and you haven't replied. The **More**
  menu also shows a badge with your total unread count.
- **Click a conversation** to read the full thread and **reply** — your messages
  land in that consignor's portal (Updates/Messages), and theirs land here.
- **Internal note** (button top-right of a thread) lets you jot a note **only the
  team can see** — the consignor/customer never sees it. Great for "called about
  payout, left voicemail" or "VIP, handle with care." Notes show in an amber
  band under the messages, clearly separated from the real conversation.

> Consignor conversations also still appear on each **consignor's detail page →
> Messages tab** — it's the same thread, just reachable two ways. Any history
> from before this update is carried over automatically.

Customer messaging is wired up for when customer logins arrive; today the inbox
is mainly consignor conversations.

## 8b. Team chat (staff only)

**More → Team chat** is private messaging **between staff** — completely separate
from customer/consignor messages. (Every staff member has access.)

- **Channels** — group spaces for the whole team (there's a **General** channel
  to start). Tap **+** next to "Channels" to make more, like `store-floor` or
  `markdowns`. Everyone on staff can read and post in a channel.
- **Direct messages** — tap **+** next to "Direct messages" to pick one or more
  teammates and start a private conversation. One-on-one or a small group.
- **Unread badges** show new messages per channel/DM, and the **More** menu shows
  your total team-chat unread count.

> Team chat and the customer/consignor inbox (§8a) are kept **completely
> separate** on purpose — a staff message can never accidentally land in a
> customer thread, or the other way around.

---

## 9a. Announcements & the content feed

The platform has a built-in **content feed** — a simple way to post
announcements, news, events, and promotions, and choose exactly **who sees
each one**.

**Where posts show up:**
- **Staff** see them under **More → Announcements**.
- **Consignors** see them in their portal, on the new **Updates** tab.

**Who can post:** only the **owner** and **managers** (anyone with the
"manage content" permission). They'll find **More → Manage content** in the menu.

**Creating a post** (More → Manage content → New post):
1. Pick a **type** — Announcement, News, Event, or Promotion (just a label/icon).
2. Write a **title** and **message**. Optionally add an **image URL** and a
   **link** (e.g. "RSVP here", "Shop the sale").
3. Choose the **audience**:
   - **Everyone** — all staff and all consignors.
   - **All staff** — the whole team only.
   - **A specific staff role** — e.g. only managers.
   - **All consignors** — every consignor with portal access.
   - **A tag / list** — only people carrying a tag you've created (see §9c).
   - **All customers** — reserved for when customer logins are enabled.
4. Optionally set **Publish at** (schedule it to go live later) and **Expires at**
   (auto-hide after a date).
5. Optionally turn on **RSVP** so people can tap to say they're coming.
6. Save as **Draft** (hidden) or **Published** (live to its audience).

**Managing posts:** the Manage content list shows each post's status — **Draft**,
**Scheduled**, **Live**, **Expired**, or **Retired** — plus its audience and RSVP
count. Use **Publish / Retire** to flip a post on or off, the pencil to edit, or
the trash to delete. **Preview** (inside the editor) shows exactly how the post
will look.

> The audience picker here is the **same one the email blast uses** (§9b), so a
> "promotion to all consignors" means the same thing whether it's a feed post or
> an email.

---

## 9b. Email blast (audience email)

**More → Email blast** sends a **branded email** to a chosen audience. (Owner &
manager only — same permission as Manage content.)

1. **Pick the audience** — the exact same chooser as the content feed: Everyone,
   All staff, a specific staff role, All consignors, a **tag** (§9c), or All
   customers. As soon as
   you pick, it shows **how many people will receive it** (only those with an
   email on file).
2. **Write a subject and message.** Plain text — blank lines start new
   paragraphs — and we wrap it in your store's branded template automatically.
3. **Flyer (optional):** click **Upload a flyer** and choose a **picture** (JPG or
   PNG) or a **PDF**.
   - A **picture** shows full width in the email under your message, and tapping it
     opens it full size. There's also a *View the flyer* link for email apps that
     hide pictures until you allow them.
   - A **PDF** gets an **Open the flyer (PDF)** button. It's a link rather than an
     attachment, which keeps the email small and out of spam folders.
   - The **✕** removes it. Recent blasts with a flyer say *(with flyer)*.
4. **Preview** to see how it'll look.
5. **Send test to me** first — it emails a copy to *your* address only, marked
   `[TEST]`, so you can check it before it goes out.
6. **Send to N** — a confirmation shows the audience and count; confirm and it
   goes out. Each person gets their **own** email (recipients never see each
   other's addresses).

**Email check** (under the count) lists anyone in the audience whose address
can't work — no @, a space, two addresses in one box, or a likely typo like
*gmial.com* (with the suggested fix) — and how many have **no email** at all. Each
has a **Fix** link to that customer or consignor. Bad addresses are skipped when
sending, so they can't stop anyone else from getting it.

**Recent blasts** shows the true numbers: how many **got it** and how many
**didn't** (and why). **Details** lists who didn't get it with the reason. Fix the
bad addresses, then press **Send again to the N who haven't got it** — it sends
the same email (message and flyer) only to people in the audience who haven't
received it yet, so nobody gets it twice.

**Older blasts** (sent before Dec 18, 2026) didn't keep a list of who got them.
Press **Check who got it** to ask the email service, then **Send it to the people
who missed it…**: the composer fills in the subject and leaves out everyone who
already got it (it says how many). Write the message and add the flyer again — the
older blasts didn't save them — then send.

**Unsubscribe link.** Every blast email ends with a short footer: why they're
getting it, an **Unsubscribe** link, and your store address. The link opens a page
on your website where they confirm with one button (and can change their mind
with *Keep me on the list*). Many email apps (Gmail, Apple Mail) also show their own
**Unsubscribe** button at the top — that works the same way. Unsubscribed people
are **left out of every blast automatically**; the count says how many were left
out. They still get receipts, appointment emails and replies to their own
requests. To see who unsubscribed, go to **Customers → Show → Unsubscribed from
emails**. If one of them asks to be added back, they can sign up again on the
website.

If email isn't sending, see the Admin Guide's Resend section.

---

## 9c. Tags (segments)

Tags are labels you stick on **consignors and customers** to group them — like
`VIP`, `Handbags`, or `Fall-event` — so you can post or email to just that group.

- **Create tags** at **More → Tags** (owner/manager): type a name, pick a color,
  Add. You'll see how many people carry each tag; delete one anytime (it just
  removes the label — no one is ever deleted).
- **Apply a tag to one person:** open a consignor or customer and use the **Tag**
  button under their name to add/remove tags.
- **Tag many at once:** on the **Consignors** or **Customers** list, multi-select
  people and hit **Tag** in the action bar — the tag is applied to everyone
  selected.
- **Target a tag:** in the content feed (§9a) or email blast (§9b), choose the
  **tag** audience and pick your tag. Feed posts show only to tagged people; email
  goes only to tagged people with an email on file.

---

## 9d. Notifications

By default the app shows **unread badges** on Messages and Team chat, and a
**dot on Announcements** when there's something new. **More → Notifications**
(owner/manager) controls which events also send an **email**:

- **A customer/consignor messages the store** → email the store (on). Capped to
  about one email per conversation every few minutes so a flurry of messages
  isn't a flurry of emails.
- **The store replies to a consignor** → email the consignor a nudge to log in (on).
- **Email the audience when a post is published** → auto-email feed posts to their
  audience (off by default — use Email Blast for deliberate sends).

**Checking that alerts reach you:** the Notifications page shows the address
alerts currently go to and has a **Send a test alert** button — it emails a
sample right away and tells you if it failed and why. Every alert (real or
test) is also listed under **Insights → Reports → email activity** as sent or
failed. Alerts include an **Open Messages** button that takes you straight to
the inbox.

Email nudges only say "you have a new message, log in to read" — they never
include the message text. Set a **store notification email** on that page (or
leave it blank to use your store email).

---

## 10. Consignor & Dealer portals

**If a consignor can't sign in on their phone**, check these in order:
1. They're on the **Consignor Portal** page (light screen, "Consignor Portal"
   title) — the link in the email ends in **/portal/login**. The dark "Staff
   sign in" page won't accept a consignor's password.
2. Their email is older than Nov 5: its link may point to "localhost". Click
   **Resend portal access** on their page to send a fresh, correct link.
3. Still stuck? Have them open the link in their phone's regular browser
   (Safari or Chrome) rather than inside the email app. Private/incognito tabs
   work fine, and so do phones with strict privacy settings.

- **Consignor portal** (`/portal`) — consignors with portal access sign in to
  see their items, earnings, and balance, and to **request a payout**. They can
  also:
  - **See their Payout tab** — the same estimate as on their consignor page: what
    they've earned and not been paid yet, their share of everything still in the
    store at today's prices (less pending charges), and the **estimated total**.
    Marked-down items show the old price crossed out, and the totals update when a
    price changes. (*My items* also shows the crossed-out old price.)
  - **Message the store** — a built-in message thread (Messages tab). Whatever
    they send lands on **their consignor page → Messages tab** on your end, and
    your replies show up in their portal. Two-way, in one place.
  - **Request an item back** — on any **active** (unsold) item, the consignor can
    tap **Request this item back**. That item then shows a **"Return requested"**
    badge on your consignor page's Items tab, so you know to set it aside. When
    you hand it over, mark it **Returned** (pencil → Status) as usual.
  - **See store updates** — the **Updates** tab shows any content-feed posts
    aimed at consignors (see §9a).
- **Preview a consignor's portal** (owner/manager) — on any consignor's page,
  **Preview portal** opens exactly what that consignor sees (items, earnings,
  balance, updates) in a new tab, **without knowing or resetting their
  password**. It's clearly banner-labeled "Staff preview" and is **read-only**
  (you can't send messages, request payouts or returns as them). Great for
  helping someone over the phone. Click **Exit preview** when done.
- **Dealer entry** (`/dealer`) — lets approved dealers submit multiple items at
  once for your review.

---

## 11. Importing existing data

Owners/managers can bulk-load data at **your site `/import`** by uploading a
prepared file:
- A **consignors + inventory** file, or
- A **customers** file.

The page shows a preview (counts) before you confirm. Records are matched by
email so nothing is duplicated: items for a consignor who's already in the system
(same email) are added to that consignor and use **their** split. Imported items
get the same short SKUs as items added by hand (so tags print normally), and they
**never go on the website** — add them later with **Inventory → Add to website** if
you want. Importing the same file twice doesn't add the items again. An item
without a price comes in at $0 — open it and set the price. (Preparing these files
from spreadsheets is done with help from your admin.)

---

## 12. Staff & roles (owner only)

**More → Staff & roles** is where the owner manages who can sign in.

- **Add staff** — name, email, phone, and a **role**. The app generates a
  **temporary password** shown once; share it with the new staff member. They
  sign in with their email + that password.
- **Roles** (what each can do):
  - **Owner** — everything, including staff/roles, exports, and owner-only tools.
  - **Manager** — content, messaging, and day-to-day operations.
  - **Employee** — everyday staff: sell, manage inventory, talk to customers.
  - **Inventory clerk** — inventory plus team chat.
- **Change a role** — pick a new role from the dropdown next to each person.
- **Reset a password** — the key icon sets a new temporary password (shown once).
- **Deactivate / reactivate** — a deactivated account can't sign in but its
  history is kept. You can't deactivate yourself or the last owner.
- The **Roles & access** tab shows, read-only, exactly what each role can do and
  the three account types (staff, consignor, customer).

---

## Phone numbers
Phone numbers are saved the same way everywhere — **443-815-1047** — however they're
typed (4438151047, (443) 815-1047, +1 443 815 1047…): customers, consignors, the
kiosk, layaway, borrowed, appointments, Sip & Shop, staff, imports and the website's
forms. Numbers that aren't regular 10-digit US numbers (international numbers, or
ones with an extension like "ext 4") are kept exactly as typed. The kiosk still
recognises returning customers whichever way they type their number.

## Store Assistant (owners & managers)
**More → Store Assistant** (also on the Home screen) is an AI helper you can ask about
the store in plain English. It looks up the answer in your own data and **only reads
and suggests — it never changes anything** (prices, payouts, items or messages). When
something needs doing, it tells you where in the platform to do it.

Things you can ask:
- *How is the store doing this month?* — sales today and this month, items in the
  store and online, what's owed to consignors, new website requests, upcoming drop-offs.
- *Who do we owe money to?* / *How is Mignon Joyner doing?* — balances, items in the
  store and sold, total earned, last payout and the estimated payout.
- *What sold this week, by consignor?* — sales between dates, by day, consignor (with
  what each earned, after discounts), brand or payment method.
- *Which items have been in the store over 60 days?* / *What's marked down?* /
  *Do we have any Tesoro Moda in XL?* — inventory search.
- *Any new website requests?* / *Who has drop-off appointments Saturday?*

Tap a suggested question or type your own and press Enter. Ask follow-ups in the same
chat; **New chat** starts over. The chat stays while the tab is open. Answers take a
few seconds. It can be wrong now and then — double-check anything important (like a
payout amount) on the consignor's page before acting. Associates and inventory clerks
don't see it, because it shows money and consignor details.

## Photo storage (owner only)
**Settings → Photo storage** shows how much of the photo storage is used (a red
bar means it's getting full) and how many photos and videos you have. New photos are
shrunk automatically. If photos were added before that, you'll see **Shrink N older
photos** — press it and keep the page open until it says **Done**. The photos look
the same on the website and in the dashboard, but take a fraction of the space. This
can't be undone (the full-size originals are replaced), which is fine for the
website and tags.

## Quick tips
- **Scanning works anywhere there's a field** — the scanner just "types" the
  code and presses Enter.
- **Switch views** (List / Cards / Compact) to suit the task — Compact is great
  for scanning long lists; Cards are nice for browsing with photos.
- **Multi-select + bulk actions** save a lot of time (markdowns, labels, points).
- Use **Dark mode** for low-light counters.

_Questions about setup, accounts, payments, or integrations? See the Admin
Guide._
