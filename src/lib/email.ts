import { Resend } from "resend";
import { checkEmail } from "@/lib/email-check";

let resend: Resend | null = null;

function getResend() {
  if (!process.env.RESEND_API_KEY) return null;
  if (!resend) resend = new Resend(process.env.RESEND_API_KEY);
  return resend;
}

const FROM = process.env.EMAIL_FROM || "Classic Consigns by KYS <kimberly@classicconsigns.com>";

// ─── Audience broadcast (§5) ───────────────────────────────────────────────────

/** Turn a plain-text message body into the branded HTML email body. */
function broadcastBody(message: string) {
  const paras = message.trim().split(/\n{2,}/).map((p) =>
    `<p style="color:#374151;font-size:15px;line-height:1.7">${p.replace(/\n/g, "<br>").replace(/</g, "&lt;")}</p>`
  ).join("");
  return paras || `<p style="color:#374151;font-size:15px;line-height:1.7"></p>`;
}

/** Full branded HTML for a broadcast (exported so the composer can preview it). */
/** An uploaded flyer for an email blast: a picture shown in the email, or a PDF linked from it. */
export type BroadcastFlyer = { url: string; kind: "image" | "pdf" };

function flyerHtml(flyer: BroadcastFlyer, subject: string): string {
  const url = flyer.url.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const button = (label: string) =>
    `<p style="margin:16px 0 0;text-align:center"><a href="${url}" style="display:inline-block;background:#b4532a;color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 22px;border-radius:999px">${label}</a></p>`;
  if (flyer.kind === "pdf") return button("Open the flyer (PDF)");
  const alt = (subject || "Flyer").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return `<p style="margin:20px 0 0"><a href="${url}"><img src="${url}" alt="${alt}" width="496" style="display:block;width:100%;max-width:496px;height:auto;border:0;border-radius:8px" /></a></p>
    <p style="margin:8px 0 0;text-align:center;font-size:13px"><a href="${url}" style="color:#b4532a">View the flyer</a></p>`;
}

/** The bottom of every blast: why they got it, how to unsubscribe, and the store's address (required for marketing email). */
export type BroadcastFooter = { unsubscribeUrl: string; storeAddress?: string | null };
const UNSUB_PLACEHOLDER = "%%UNSUBSCRIBE_URL%%";

function footerHtml(f: BroadcastFooter, storeName: string): string {
  const url = f.unsubscribeUrl.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return `<p style="margin:28px 0 0;padding-top:14px;border-top:1px solid #e5e7eb;font-size:12px;line-height:1.6;color:#6b7280">
    You're getting this email because you're a customer or member of ${escHtml(storeName)}.
    <a href="${url}" style="color:#6b7280;text-decoration:underline">Unsubscribe</a>${f.storeAddress ? `<br>${escHtml(f.storeAddress)}` : ""}</p>`;
}

export function renderBroadcastHtml(subject: string, message: string, storeName: string, flyer?: BroadcastFlyer | null, footer?: BroadcastFooter | null): string {
  return baseHtml(subject || storeName, broadcastBody(message) + (flyer ? flyerHtml(flyer, subject) : "") + (footer ? footerHtml(footer, storeName) : ""), storeName);
}

export type BroadcastOutcome = { email: string; name: string; status: "SENT" | "FAILED" | "INVALID"; reason?: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const QUOTA_REASON: Record<string, string> = {
  daily_quota_exceeded: "The email plan's daily sending limit was reached",
  monthly_quota_exceeded: "The email plan's monthly sending limit was reached",
};

/**
 * Send one broadcast to many recipients. Each person is a SEPARATE email (their
 * own `to`), so recipients never see each other. Returns what happened to EACH
 * person, so nothing is lost silently:
 * - Addresses that can't work (no @, spaces, typos like gmial.com) are skipped
 *   as INVALID up front — the email service rejects a whole group of 100 if one
 *   address in it is malformed, which used to stop everyone else in that group.
 * - Groups go out with per-address checking ("permissive"), so a bad address the
 *   service still rejects fails alone.
 * - Groups are paced, and "slow down" (rate limit) answers are retried.
 * - Hitting the plan's daily/monthly limit stops the send and says so.
 */
export async function sendBroadcast(opts: {
  recipients: { email: string; name?: string }[];
  subject: string;
  message: string;
  storeName: string;
  flyer?: BroadcastFlyer | null;
  /** Adds each person's own Unsubscribe link (and the one-click header mail apps use). */
  unsubscribe?: { urlFor: (email: string) => string; storeAddress?: string | null } | null;
}): Promise<{ sent: number; failed: number; invalid: number; skipped: boolean; outcomes: BroadcastOutcome[] }> {
  const template = renderBroadcastHtml(opts.subject, opts.message, opts.storeName, opts.flyer, opts.unsubscribe ? { unsubscribeUrl: UNSUB_PLACEHOLDER, storeAddress: opts.unsubscribe.storeAddress } : null);
  const mail = (to: string) => {
    if (!opts.unsubscribe) return { from: FROM, to, subject, html: template };
    const url = opts.unsubscribe.urlFor(to);
    return {
      from: FROM, to, subject,
      html: template.split(UNSUB_PLACEHOLDER).join(url.replace(/&/g, "&amp;").replace(/"/g, "&quot;")),
      // Mail apps' own "Unsubscribe" button posts straight to the API (one click).
      headers: { "List-Unsubscribe": `<${url.replace("/unsubscribe?", "/api/unsubscribe?")}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    };
  };
  const subject = opts.subject || opts.storeName;
  const outcomes: BroadcastOutcome[] = [];
  const valid: { email: string; name: string }[] = [];
  const seen = new Set<string>();
  for (const rec of opts.recipients) {
    const c = checkEmail(rec.email);
    const key = c.email.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (c.ok) valid.push({ email: c.email, name: rec.name || "" });
    else outcomes.push({ email: c.email, name: rec.name || "", status: "INVALID", reason: c.reason + (c.suggestion ? ` (did you mean ${c.suggestion}?)` : "") });
  }
  const tally = () => ({
    sent: outcomes.filter((o) => o.status === "SENT").length,
    failed: outcomes.filter((o) => o.status === "FAILED").length,
    invalid: outcomes.filter((o) => o.status === "INVALID").length,
  });

  if (process.env.EMAIL_DRY_RUN === "1") {
    // QA: addresses ending in "@fail.test" are rejected by the pretend service.
    for (const v of valid) outcomes.push({ ...v, status: v.email.endsWith("@fail.test") ? "FAILED" : "SENT", ...(v.email.endsWith("@fail.test") ? { reason: "Rejected by the email service (test)" } : {}) });
    console.log(`[email dry-run] broadcast to=${valid.length} invalid=${opts.recipients.length - valid.length} subject=${subject} flyer=${opts.flyer?.url ?? "none"}${valid[0] && opts.unsubscribe ? ` unsubscribe=${opts.unsubscribe.urlFor(valid[0].email)}` : ""}`);
    return { ...tally(), skipped: false, outcomes };
  }
  const r = getResend();
  if (!r) return { sent: 0, failed: 0, invalid: 0, skipped: true, outcomes: [] };

  const CHUNK = 100;
  let stopReason: string | null = null;
  for (let i = 0; i < valid.length; i += CHUNK) {
    const chunk = valid.slice(i, i + CHUNK);
    if (stopReason) { for (const v of chunk) outcomes.push({ ...v, status: "FAILED", reason: stopReason }); continue; }
    let attempt = 0;
    for (;;) {
      try {
        const res = await r.batch.send(chunk.map((v) => mail(v.email)), { batchValidation: "permissive" });
        if (res.error) {
          if (res.error.name === "rate_limit_exceeded" && attempt < 4) { attempt++; await sleep(1500 * attempt); continue; }
          const quota = QUOTA_REASON[res.error.name];
          if (quota) stopReason = quota;
          for (const v of chunk) outcomes.push({ ...v, status: "FAILED", reason: quota || res.error.message || "The email service didn't accept this group" });
        } else {
          const bad = new Map<number, string>(((res.data as { errors?: { index: number; message: string }[] }).errors || []).map((e) => [e.index, e.message]));
          chunk.forEach((v, idx) => outcomes.push(bad.has(idx) ? { ...v, status: "FAILED", reason: bad.get(idx) } : { ...v, status: "SENT" }));
        }
      } catch (err: unknown) {
        if (attempt < 2) { attempt++; await sleep(1500 * attempt); continue; }
        for (const v of chunk) outcomes.push({ ...v, status: "FAILED", reason: err instanceof Error ? err.message : "Couldn't reach the email service" });
      }
      break;
    }
    if (i + CHUNK < valid.length) await sleep(600); // stay under the service's requests-per-second limit
  }
  return { ...tally(), skipped: false, outcomes };
}

/**
 * Who the email service says received emails with this subject, sent between
 * `from` and `to` (for blasts sent before per-person records were kept).
 * Returns null if the service can't be asked.
 */
export async function recipientsFromEmailService(subject: string, from: Date, to: Date): Promise<{ emails: string[]; scanned: number } | null> {
  const r = getResend();
  if (!r) return null;
  const emails = new Set<string>();
  let after: string | undefined;
  let scanned = 0;
  for (let page = 0; page < 300; page++) {
    const res = await r.emails.list({ limit: 100, ...(after ? { after } : {}) });
    if (res.error || !res.data) return emails.size || scanned ? { emails: [...emails], scanned } : null;
    const rows = res.data.data;
    let older = false;
    for (const e of rows) {
      scanned++;
      const at = new Date(e.created_at);
      if (at < from) { older = true; continue; }
      if (at > to || e.subject !== subject) continue;
      if (["bounced", "failed", "suppressed", "canceled"].includes(e.last_event)) continue;
      for (const addr of e.to) emails.add(addr.trim().toLowerCase());
    }
    if (older || !res.data.has_more || !rows.length) break;
    after = rows[rows.length - 1].id;
    await sleep(250);
  }
  return { emails: [...emails], scanned };
}

/** Send a single test copy of a broadcast to one address. Returns the outcome. */
export async function sendBroadcastTest(opts: {
  to: string; subject: string; message: string; storeName: string; flyer?: BroadcastFlyer | null;
  unsubscribe?: { urlFor: (email: string) => string; storeAddress?: string | null } | null;
}): Promise<{ ok: boolean; error?: string }> {
  const html = renderBroadcastHtml(opts.subject, opts.message, opts.storeName, opts.flyer, opts.unsubscribe ? { unsubscribeUrl: opts.unsubscribe.urlFor(opts.to), storeAddress: opts.unsubscribe.storeAddress } : null);
  if (process.env.EMAIL_DRY_RUN === "1") { console.log(`[email dry-run] broadcast test to=${opts.to} flyer=${opts.flyer?.url ?? "none"}`); return { ok: true }; }
  const r = getResend();
  if (!r) return { ok: false, error: "RESEND_API_KEY is not set on the server." };
  try {
    const { error } = await r.emails.send({ from: FROM, to: opts.to, subject: `[TEST] ${opts.subject || opts.storeName}`, html });
    if (error) return { ok: false, error: (error as any).message || "Send failed." };
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || String(err) };
  }
}

// ─── Notification nudges (§7) ──────────────────────────────────────────────────
// Content-free prompts to log in — they never include message text (§4a Layer 7).

export type SendResult = { ok: boolean; error?: string };

/** Send one email and report what happened (Resend returns most failures in `error`). */
async function deliver(to: string, subject: string, html: string, replyTo?: string | null): Promise<SendResult> {
  // QA only: EMAIL_DRY_RUN=1 records the send as successful without emailing
  // anyone, so the regression suite can exercise reminder logic safely.
  if (process.env.EMAIL_DRY_RUN === "1") { console.log(`[email dry-run] to=${to} subject=${subject}`); return { ok: true }; }
  const r = getResend();
  if (!r) return { ok: false, error: "RESEND_API_KEY is not set on the server." };
  try {
    const { error } = await r.emails.send({ from: FROM, to, subject, html, ...(replyTo ? { replyTo } : {}) });
    if (error) return { ok: false, error: (error as any).message || JSON.stringify(error) };
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || String(err) };
  }
}

async function sendNudge(to: string, subject: string, title: string, body: string, storeName: string): Promise<SendResult> {
  const r = getResend();
  if (!r) return { ok: false, error: "RESEND_API_KEY is not set on the server." };
  try {
    // Resend reports most failures in `error` rather than throwing.
    const { error } = await r.emails.send({ from: FROM, to, subject, html: baseHtml(title, body, storeName) });
    if (error) return { ok: false, error: (error as any).message || JSON.stringify(error) };
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || String(err) };
  }
}

const escHtml = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const nudgeButton = (url: string, label: string) =>
  `<p style="margin:22px 0 6px"><a href="${url}" style="background:#b4532a;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px;display:inline-block">${label}</a></p>`;

/** Tell the store a consignor/customer wrote in. Content-free; links to the inbox. */
export async function sendStoreMessageNudge(opts: { to: string; storeName: string; fromName: string; inboxUrl?: string; isTest?: boolean }): Promise<SendResult> {
  const body = `
    ${opts.isTest ? `<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:10px 14px;margin-bottom:16px;color:#9a3412;font-size:13px"><strong>TEST ALERT</strong> — this is what you'll receive when someone messages the store.</div>` : ""}
    <p style="color:#374151;font-size:15px;line-height:1.6">You have a new message from <strong>${escHtml(opts.fromName)}</strong>.</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">Open your Messages inbox to read it and reply.</p>
    ${opts.inboxUrl ? nudgeButton(opts.inboxUrl, "Open Messages →") : ""}
    <p style="color:#9ca3af;font-size:12px;line-height:1.6">In the app: More → Messages. For privacy, the message itself isn't included in this email.</p>`;
  return sendNudge(opts.to, `${opts.isTest ? "[TEST] " : ""}New message from ${opts.fromName}`, "You have a new message", body, opts.storeName);
}

/** Tell a consignor the store replied. Content-free; links to their portal. */
export async function sendConsignorMessageNudge(opts: { to: string; storeName: string; portalUrl?: string }): Promise<SendResult> {
  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">You have a new message from <strong>${opts.storeName}</strong>.</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">Log in to your consignor portal to read and reply.</p>
    ${opts.portalUrl ? nudgeButton(opts.portalUrl, "Open your portal →") : ""}`;
  return sendNudge(opts.to, `New message from ${opts.storeName}`, "You have a new message", body, opts.storeName);
}

// ─── Email templates ──────────────────────────────────────────────────────────

function baseHtml(title: string, body: string, storeName: string) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:Arial,Helvetica,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;padding:40px 0">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden">
        <tr><td style="background:#b4532a;padding:24px 32px">
          <p style="margin:0;color:#fff;font-size:20px;font-weight:700">${storeName}</p>
        </td></tr>
        <tr><td style="padding:32px">
          <h1 style="margin:0 0 16px;font-size:22px;color:#111827">${title}</h1>
          ${body}
          <p style="margin:32px 0 0;font-size:12px;color:#9ca3af">
            This email was sent by ${storeName}.
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// Notify the store that a new appointment was just booked.
export async function sendBookingNotification(opts: {
  to: string;
  storeName: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  note?: string | null;
  dateLabel: string;
  timeLabel: string;
}) {
  const r = getResend();
  if (!r) return;

  const row = (label: string, value: string) =>
    `<tr><td style="padding:6px 0;color:#6b7280;font-size:14px">${label}</td><td style="padding:6px 0;color:#111827;font-weight:600;font-size:14px;text-align:right">${value}</td></tr>`;

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">You have a new consignment appointment booking:</p>
    <table width="100%" style="background:#f3f4f6;border-radius:8px;padding:16px;margin:20px 0;border-collapse:collapse">
      ${row("Date", opts.dateLabel)}
      ${row("Time", opts.timeLabel)}
      ${row("Name", opts.name)}
      ${opts.phone ? row("Phone", opts.phone) : ""}
      ${opts.email ? row("Email", opts.email) : ""}
      ${opts.note ? row("Note", opts.note) : ""}
    </table>
    <p style="color:#374151;font-size:13px">View and manage it under People → Appointments.</p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `🗓️ New appointment — ${opts.name}, ${opts.dateLabel}`,
    html: baseHtml("New Appointment Booked", body, opts.storeName),
  });
}

// ─── Layaway ─────────────────────────────────────────────────────────────────

const fmtMoney = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

export async function sendLayawayAgreementEmail(opts: {
  to: string;
  buyerName: string;
  storeName: string;
  items: string;
  totalPrice: number;
  serviceFee: number;
  deposit: number;
  payment2: number;
  payment3: number;
  finalPayment: number;
  dueDates: { p2: string; p3: string; final: string };
}) {
  const r = getResend();
  if (!r) return;

  const scheduleRow = (label: string, amount: number, due: string) =>
    `<tr><td style="padding:7px 0;color:#374151;font-size:14px">${label}</td><td style="padding:7px 0;color:#6b7280;font-size:13px;text-align:center">${due}</td><td style="padding:7px 0;color:#111827;font-weight:600;font-size:14px;text-align:right">${fmtMoney(amount)}</td></tr>`;

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${opts.buyerName},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">Thank you! Here are the details of your layaway with ${opts.storeName}.</p>
    <table width="100%" style="background:#f3f4f6;border-radius:8px;padding:16px;margin:16px 0;border-collapse:collapse">
      <tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Item(s)</td><td style="padding:6px 0;color:#111827;font-size:14px;text-align:right">${opts.items.replace(/\n/g, "<br>")}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Total Price</td><td style="padding:6px 0;color:#111827;font-weight:600;font-size:14px;text-align:right">${fmtMoney(opts.totalPrice)}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Layaway Fee (non-refundable)</td><td style="padding:6px 0;color:#111827;font-size:14px;text-align:right">${fmtMoney(opts.serviceFee)}</td></tr>
    </table>
    <p style="color:#111827;font-size:15px;font-weight:700;margin:16px 0 6px">Payment Schedule</p>
    <table width="100%" style="border-collapse:collapse;margin-bottom:16px">
      <tr style="border-bottom:1px solid #e5e7eb"><td style="padding:4px 0;color:#9ca3af;font-size:12px">Payment</td><td style="padding:4px 0;color:#9ca3af;font-size:12px;text-align:center">Due</td><td style="padding:4px 0;color:#9ca3af;font-size:12px;text-align:right">Amount</td></tr>
      ${scheduleRow("Deposit (today)", opts.deposit, "Today")}
      ${scheduleRow("Payment 2", opts.payment2, opts.dueDates.p2)}
      ${scheduleRow("Payment 3", opts.payment3, opts.dueDates.p3)}
      ${scheduleRow("Final Payment", opts.finalPayment, opts.dueDates.final)}
    </table>
    <p style="color:#374151;font-size:13px;line-height:1.6">Layaway period is 45 days. Items must be picked up within the 45-day period after full payment. Questions? Just reply to this email or call us.</p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `Your layaway details — ${opts.storeName}`,
    html: baseHtml("Your Layaway Agreement", body, opts.storeName),
  });
}

export async function sendLayawayReminderEmail(opts: {
  to: string;
  buyerName: string;
  storeName: string;
  items?: string;
  which: string; // e.g. "Payment 2 — due Nov 20"
  amountDue: number;
  balanceRemaining: number;
}): Promise<SendResult> {
  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${escHtml(opts.buyerName)},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">This is a friendly reminder about your layaway with ${escHtml(opts.storeName)}.</p>
    ${opts.items ? `<div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:12px 14px;color:#374151;font-size:14px;line-height:1.6;margin:12px 0">${escHtml(opts.items).replace(/\n/g, "<br>")}</div>` : ""}
    <table width="100%" style="background:#f3f4f6;border-radius:8px;padding:16px;margin:16px 0;border-collapse:collapse">
      <tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Next payment</td><td style="padding:6px 0;color:#111827;font-weight:600;font-size:14px;text-align:right">${escHtml(opts.which)}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Amount</td><td style="padding:6px 0;color:#b4532a;font-weight:700;font-size:18px;text-align:right">${fmtMoney(opts.amountDue)}</td></tr>
      <tr style="border-top:1px solid #d1d5db"><td style="padding:10px 0 0;color:#6b7280;font-size:14px">Balance remaining</td><td style="padding:10px 0 0;color:#111827;font-weight:600;font-size:14px;text-align:right">${fmtMoney(opts.balanceRemaining)}</td></tr>
    </table>
    <p style="color:#374151;font-size:13px;line-height:1.6">Please stop by or call to make your payment. If you've already paid, thank you — you can ignore this note.</p>`;
  return deliver(opts.to, `Layaway payment reminder — ${opts.storeName}`, baseHtml("Layaway Payment Reminder", body, opts.storeName));
}

// ─── Borrowed garment ────────────────────────────────────────────────────────

export async function sendBorrowedAgreementEmail(opts: {
  to: string;
  borrowerName: string;
  storeName: string;
  items: string;
  dateBorrowed: string;
  returnDate?: string | null;
  dryCleaning?: string | null;
}) {
  const r = getResend();
  if (!r) return;

  const dryMap: Record<string, string> = {
    BORROWER: "Borrower IS responsible for dry cleaning costs.",
    NOT_BORROWER: "Borrower is NOT responsible for dry cleaning costs.",
    UPON_RETURN: "Dry cleaning will be determined upon return inspection.",
  };

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${opts.borrowerName},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">Thank you for borrowing from ${opts.storeName}. Here are the item(s) and terms.</p>
    <table width="100%" style="background:#f3f4f6;border-radius:8px;padding:16px;margin:16px 0;border-collapse:collapse">
      <tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Date Borrowed</td><td style="padding:6px 0;color:#111827;font-size:14px;text-align:right">${opts.dateBorrowed}</td></tr>
      ${opts.returnDate ? `<tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Return Date</td><td style="padding:6px 0;color:#b4532a;font-weight:700;font-size:14px;text-align:right">${opts.returnDate}</td></tr>` : ""}
    </table>
    <p style="color:#111827;font-size:15px;font-weight:700;margin:16px 0 6px">Item(s) Borrowed</p>
    <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:14px;color:#374151;font-size:14px;line-height:1.7;white-space:pre-wrap">${opts.items.replace(/\n/g, "<br>")}</div>
    ${opts.dryCleaning && dryMap[opts.dryCleaning] ? `<p style="color:#374151;font-size:14px;margin-top:14px"><strong>Dry cleaning:</strong> ${dryMap[opts.dryCleaning]}</p>` : ""}
    <p style="color:#374151;font-size:13px;line-height:1.6;margin-top:14px">
      You accept full responsibility for all items while in your possession and agree to return them in the same condition. You are financially responsible for any loss, theft, stains, odors, tears, alterations, or damage, up to the full replacement value. Please return items by the return date above.
    </p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `Your borrowed garment agreement — ${opts.storeName}`,
    html: baseHtml("Borrowed Garment Agreement", body, opts.storeName),
  });
}

export async function sendBorrowedReturnReminderEmail(opts: {
  to: string;
  borrowerName: string;
  storeName: string;
  items: string;
  dateBorrowed?: string | null;
  returnDate?: string | null;
}): Promise<SendResult> {
  const due = opts.returnDate
    ? `are due back on <strong>${escHtml(opts.returnDate)}</strong>`
    : `are still checked out to you — please return them at your earliest convenience`;
  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${escHtml(opts.borrowerName)},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">This is a friendly reminder that the item(s) you borrowed from ${escHtml(opts.storeName)}${opts.dateBorrowed ? ` on ${escHtml(opts.dateBorrowed)}` : ""} ${due}.</p>
    <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:14px;color:#374151;font-size:14px;line-height:1.7;margin:14px 0">${escHtml(opts.items).replace(/\n/g, "<br>")}</div>
    <p style="color:#374151;font-size:13px;line-height:1.6">Please return them in the same condition received. If you've already returned them, thank you — you can ignore this note.</p>`;
  const subject = opts.returnDate ? `Reminder: items due back ${opts.returnDate} — ${opts.storeName}` : `Reminder: borrowed items — ${opts.storeName}`;
  return deliver(opts.to, subject, baseHtml("Borrowed Items Reminder", body, opts.storeName));
}

// ─── Sip & Shop ──────────────────────────────────────────────────────────────

const SIP_TIME = "7:00 PM – 10:00 PM";

function sipPerksBlock() {
  return `
    <div style="background:#1a1a1a;border-radius:10px;padding:18px 20px;margin:18px 0;color:#fff">
      <p style="margin:0 0 8px;font-size:15px;font-weight:700;color:#e9a0b4">Your Sip &amp; Shop includes</p>
      <ul style="margin:0;padding-left:18px;color:#f3f3f3;font-size:14px;line-height:1.8">
        <li>Two types of wine 🍷</li>
        <li>A delicious charcuterie board 🧀</li>
        <li>You + up to 15 guests — a fun, fashionable experience made just for you</li>
        <li>Earn <strong>15% of your sales in store credit</strong></li>
      </ul>
    </div>`;
}

export async function sendSipShopConfirmationEmail(opts: {
  to: string;
  hostName: string;
  storeName: string;
  dateLabel: string;
  guests: number;
  address?: string | null;
}) {
  const r = getResend();
  if (!r) return;

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${opts.hostName},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">You're all set to host a <strong>Sip &amp; Shop</strong> at ${opts.storeName}! Shop. Sip. Sustain. Repeat. 💕</p>
    <table width="100%" style="background:#f6eef0;border-radius:8px;padding:16px;margin:16px 0;border-collapse:collapse">
      <tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Date</td><td style="padding:6px 0;color:#111827;font-weight:700;font-size:15px;text-align:right">${opts.dateLabel}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Time</td><td style="padding:6px 0;color:#111827;font-weight:700;font-size:15px;text-align:right">${SIP_TIME}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Guests</td><td style="padding:6px 0;color:#111827;font-size:14px;text-align:right">${opts.guests} ${opts.guests === 1 ? "guest" : "guests"}</td></tr>
      ${opts.address ? `<tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Location</td><td style="padding:6px 0;color:#111827;font-size:14px;text-align:right">${opts.address}</td></tr>` : ""}
    </table>
    ${sipPerksBlock()}
    <p style="color:#374151;font-size:14px;line-height:1.6">We can't wait to host you and your guests. If you need to change your date or guest count, just reply to this email or give us a call.</p>
    <p style="color:#b4532a;font-size:14px;font-weight:600">Be fabulous. Be sustainable. Be you. 🤍</p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `🍷 Your Sip & Shop is booked — ${opts.dateLabel}`,
    html: baseHtml("Your Sip & Shop is Confirmed", body, opts.storeName),
  });
}

export async function sendSipShopReminderEmail(opts: {
  to: string;
  hostName: string;
  storeName: string;
  dateLabel: string;
  guests: number;
  address?: string | null;
}) {
  const r = getResend();
  if (!r) return;

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${opts.hostName},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">Your <strong>Sip &amp; Shop</strong> at ${opts.storeName} is coming up soon — we can't wait! 🥂</p>
    <table width="100%" style="background:#f6eef0;border-radius:8px;padding:16px;margin:16px 0;border-collapse:collapse">
      <tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Date</td><td style="padding:6px 0;color:#111827;font-weight:700;font-size:15px;text-align:right">${opts.dateLabel}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Time</td><td style="padding:6px 0;color:#111827;font-weight:700;font-size:15px;text-align:right">${SIP_TIME}</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Guests</td><td style="padding:6px 0;color:#111827;font-size:14px;text-align:right">${opts.guests} ${opts.guests === 1 ? "guest" : "guests"}</td></tr>
      ${opts.address ? `<tr><td style="padding:6px 0;color:#6b7280;font-size:14px">Location</td><td style="padding:6px 0;color:#111827;font-size:14px;text-align:right">${opts.address}</td></tr>` : ""}
    </table>
    <p style="color:#374151;font-size:14px;line-height:1.6">Bring your favorite people and get ready to shop sustainably. Remember, you'll earn <strong>15% of your sales in store credit</strong>!</p>
    <p style="color:#b4532a;font-size:14px;font-weight:600">See you soon! 🤍</p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `🥂 Reminder: your Sip & Shop is ${opts.dateLabel}`,
    html: baseHtml("Your Sip & Shop is Coming Up", body, opts.storeName),
  });
}

export async function sendSipShopStoreNotification(opts: {
  to: string;
  storeName: string;
  hostName: string;
  dateLabel: string;
  guests: number;
  email?: string | null;
  phone?: string | null;
}) {
  const r = getResend();
  if (!r) return;

  const row = (label: string, value: string) =>
    `<tr><td style="padding:6px 0;color:#6b7280;font-size:14px">${label}</td><td style="padding:6px 0;color:#111827;font-weight:600;font-size:14px;text-align:right">${value}</td></tr>`;

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">A customer just requested a Sip &amp; Shop:</p>
    <table width="100%" style="background:#f3f4f6;border-radius:8px;padding:16px;margin:20px 0;border-collapse:collapse">
      ${row("Date", opts.dateLabel)}
      ${row("Time", "7:00 PM – 10:00 PM")}
      ${row("Host", opts.hostName)}
      ${row("Guests", String(opts.guests))}
      ${opts.phone ? row("Phone", opts.phone) : ""}
      ${opts.email ? row("Email", opts.email) : ""}
    </table>
    <p style="color:#374151;font-size:13px">View and manage it under People → Sip &amp; Shop.</p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `🍷 New Sip & Shop request — ${opts.hostName}, ${opts.dateLabel}`,
    html: baseHtml("New Sip & Shop Request", body, opts.storeName),
  });
}

// ─── Consignor onboarding: inventory summary ─────────────────────────────────

export async function sendConsignorInventoryEmail(opts: {
  to: string;
  consignorName: string;
  storeName: string;
  splitPercent: number;
  items: { title: string; sku: string; size?: string | null; brand?: string | null; price: number }[];
  portalUrl: string;
  loginEmail?: string | null;
  tempPassword?: string | null;
  isTest?: boolean;
}) {
  const r = getResend();
  if (!r) return;

  const fmt = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
  const totalRetail = opts.items.reduce((s, i) => s + (i.price || 0), 0);

  const rows = opts.items.map((i) => `
    <tr>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;font-size:13px">${(i.title || "").slice(0, 60)}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;font-size:11px;color:#777;font-family:monospace">${i.sku}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;font-size:13px">${i.size || ""}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;font-size:13px;text-align:right">${fmt(i.price)}</td>
    </tr>`).join("") || `<tr><td colspan="4" style="padding:10px;text-align:center;color:#999;font-size:13px">No active items yet</td></tr>`;

  const portalBlock = opts.tempPassword
    ? `<table width="100%" style="background:#f6eef0;border-radius:8px;padding:14px;margin:10px 0;border-collapse:collapse">
        <tr><td style="padding:4px 0;color:#6b7280;font-size:13px">Portal</td><td style="padding:4px 0;text-align:right"><a href="${opts.portalUrl}" style="color:#b4532a;font-weight:600;font-size:13px">${opts.portalUrl}</a></td></tr>
        <tr><td style="padding:4px 0;color:#6b7280;font-size:13px">Login email</td><td style="padding:4px 0;color:#111827;font-size:13px;text-align:right">${opts.loginEmail || ""}</td></tr>
        <tr><td style="padding:4px 0;color:#6b7280;font-size:13px">Temporary password</td><td style="padding:4px 0;color:#111827;font-family:monospace;font-size:13px;text-align:right">${opts.tempPassword}</td></tr>
      </table>`
    : `<p style="margin:10px 0"><a href="${opts.portalUrl}" style="background:#b4532a;color:#fff;text-decoration:none;padding:11px 22px;border-radius:8px;font-weight:600;font-size:14px;display:inline-block">Open Your Consignor Portal →</a></p>
       <p style="color:#6b7280;font-size:13px">Log in with your email${opts.loginEmail ? ` (${opts.loginEmail})` : ""}. ${opts.isTest ? "A password will be included when this is sent to the consignor." : "If you need a password, just let us know."}</p>`;

  const body = `
    ${opts.isTest ? `<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:10px 14px;margin-bottom:16px;color:#9a3412;font-size:13px"><strong>TEST EMAIL</strong> — this is a preview. No changes were made to the consignor's portal access.</div>` : ""}
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${opts.consignorName},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">
      Thank you for consigning with ${opts.storeName}! Here are the items we've received and listed for you (at a ${opts.splitPercent}% split).
    </p>
    <table width="100%" style="border-collapse:collapse;margin:16px 0">
      <tr style="background:#f5f5f5"><th style="padding:6px 8px;text-align:left;font-size:10px;text-transform:uppercase;color:#666">Item</th><th style="padding:6px 8px;text-align:left;font-size:10px;text-transform:uppercase;color:#666">SKU</th><th style="padding:6px 8px;text-align:left;font-size:10px;text-transform:uppercase;color:#666">Size</th><th style="padding:6px 8px;text-align:right;font-size:10px;text-transform:uppercase;color:#666">Price</th></tr>
      ${rows}
      <tr><td colspan="3" style="padding:8px;text-align:right;font-weight:600;font-size:13px">Total retail</td><td style="padding:8px;text-align:right;font-weight:700;font-size:14px;color:#b4532a">${fmt(totalRetail)}</td></tr>
    </table>
    <p style="color:#111827;font-size:15px;font-weight:700;margin:20px 0 6px">Track your items anytime</p>
    <p style="color:#374151;font-size:14px;line-height:1.6">
      Going forward, you can log into your <strong>Consignor Portal</strong> to watch your items, see what's sold, and check your balance — anytime, from any device.
    </p>
    ${portalBlock}
    <p style="color:#374151;font-size:14px;line-height:1.6;margin-top:16px">
      We'll let you know as your items sell. Thank you for trusting us with your pieces! 🤍
    </p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `${opts.isTest ? "[TEST] " : ""}Your consignment items — ${opts.storeName}`,
    html: baseHtml("Your Consignment Items", body, opts.storeName),
  });
}

// Resend a consignor their portal access with a fresh temporary password.
export async function sendPortalAccessEmail(opts: {
  to: string;
  consignorName: string;
  storeName: string;
  portalUrl: string;
  loginEmail: string;
  tempPassword: string;
}): Promise<{ sent: boolean }> {
  const r = getResend();
  if (!r) return { sent: false };

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${opts.consignorName},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">Here's fresh access to your <strong>Consignor Portal</strong> with ${opts.storeName}, where you can track your items, see what's sold, check your balance, and message us.</p>
    <table width="100%" style="background:#f6eef0;border-radius:8px;padding:14px;margin:14px 0;border-collapse:collapse">
      <tr><td style="padding:4px 0;color:#6b7280;font-size:13px">Portal</td><td style="padding:4px 0;text-align:right"><a href="${opts.portalUrl}" style="color:#b4532a;font-weight:600;font-size:13px">${opts.portalUrl}</a></td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;font-size:13px">Login email</td><td style="padding:4px 0;color:#111827;font-size:13px;text-align:right">${opts.loginEmail}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;font-size:13px">Temporary password</td><td style="padding:4px 0;color:#111827;font-family:monospace;font-size:14px;text-align:right">${opts.tempPassword}</td></tr>
    </table>
    <p style="margin:10px 0"><a href="${opts.portalUrl}" style="background:#b4532a;color:#fff;text-decoration:none;padding:11px 22px;border-radius:8px;font-weight:600;font-size:14px;display:inline-block">Open your portal →</a></p>
    <p style="color:#6b7280;font-size:13px;line-height:1.6">For your security, you'll be asked to <strong>choose your own password</strong> the first time you sign in with this temporary one.</p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `Your consignor portal access — ${opts.storeName}`,
    html: baseHtml("Your Portal Access", body, opts.storeName),
  });
  return { sent: true };
}

// ─── Diagnostics ───────────────────────────────────────────────────────────────

// Sends a test email and RETURNS the outcome (does not swallow errors), so the
// owner can see exactly why email isn't working.
export async function sendTestEmail(to: string, storeName: string): Promise<{ ok: boolean; id?: string; error?: string; from: string; hasKey: boolean }> {
  const hasKey = !!process.env.RESEND_API_KEY;
  if (!hasKey) return { ok: false, error: "RESEND_API_KEY is not set on the server.", from: FROM, hasKey };
  const r = getResend();
  if (!r) return { ok: false, error: "Resend client could not be created.", from: FROM, hasKey };

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">This is a test email from ${storeName}.</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">If you're reading this, your email setup is working. 🎉</p>`;
  try {
    const { data, error } = await r.emails.send({
      from: FROM,
      to,
      subject: `Test email — ${storeName}`,
      html: baseHtml("Email is working", body, storeName),
    });
    if (error) return { ok: false, error: `${(error as any).name || "Error"}: ${(error as any).message || JSON.stringify(error)}`, from: FROM, hasKey };
    return { ok: true, id: data?.id, from: FROM, hasKey };
  } catch (err: any) {
    return { ok: false, error: err?.message || String(err), from: FROM, hasKey };
  }
}

// ─── Exported send functions ──────────────────────────────────────────────────

export async function sendItemSoldEmail(opts: {
  to: string;
  consignorName: string;
  itemTitle: string;
  salePrice: number;
  consignorShare: number;
  /** Charges deducted for this item (dry cleaning, alterations, …). */
  charges?: number;
  newBalance: number;
  storeName: string;
}) {
  const r = getResend();
  if (!r) return;
  const charges = opts.charges && opts.charges > 0 ? opts.charges : 0;

  const fmt = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">
      Hi ${opts.consignorName},
    </p>
    <p style="color:#374151;font-size:15px;line-height:1.6">
      Great news — one of your items just sold!
    </p>
    <table width="100%" style="background:#f3f4f6;border-radius:8px;padding:16px;margin:20px 0;border-collapse:collapse">
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:14px">Item</td>
        <td style="padding:6px 0;color:#111827;font-weight:600;font-size:14px;text-align:right">${opts.itemTitle}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:14px">Sale Price</td>
        <td style="padding:6px 0;color:#111827;font-size:14px;text-align:right">${fmt(opts.salePrice)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:14px">Your Earnings</td>
        <td style="padding:6px 0;color:#059669;font-weight:700;font-size:16px;text-align:right">${fmt(opts.consignorShare)}</td>
      </tr>${charges > 0 ? `
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:14px">Item charges (cleaning, alterations, etc.)</td>
        <td style="padding:6px 0;color:#b91c1c;font-size:14px;text-align:right">−${fmt(charges)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:14px">Added to your balance</td>
        <td style="padding:6px 0;color:#059669;font-weight:700;font-size:16px;text-align:right">${fmt(opts.consignorShare - charges)}</td>
      </tr>` : ""}
      <tr style="border-top:1px solid #d1d5db">
        <td style="padding:10px 0 0;color:#6b7280;font-size:14px">New Balance</td>
        <td style="padding:10px 0 0;color:#b4532a;font-weight:700;font-size:16px;text-align:right">${fmt(opts.newBalance)}</td>
      </tr>
    </table>
    <p style="color:#374151;font-size:14px">
      Contact the store to request your payout, or log in to your Consignor Portal to view all your items and earnings.
    </p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `✅ Your item sold — ${opts.itemTitle}`,
    html: baseHtml("Your Item Sold!", body, opts.storeName),
  });
}

export async function sendPayoutEmail(opts: {
  to: string;
  consignorName: string;
  amount: number;
  method: string;
  checkNumber?: string;
  storeName: string;
}) {
  const r = getResend();
  if (!r) return;

  const fmt = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
  const methodLabel = opts.method === "CHECK"
    ? `Check${opts.checkNumber ? ` #${opts.checkNumber}` : ""}`
    : opts.method === "ACH" ? "ACH Direct Deposit (1-3 business days)"
    : "Cash";

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${opts.consignorName},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">Your payout has been processed!</p>
    <table width="100%" style="background:#f3f4f6;border-radius:8px;padding:16px;margin:20px 0;border-collapse:collapse">
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:14px">Amount</td>
        <td style="padding:6px 0;color:#059669;font-weight:700;font-size:20px;text-align:right">${fmt(opts.amount)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:14px">Method</td>
        <td style="padding:6px 0;color:#111827;font-size:14px;text-align:right">${methodLabel}</td>
      </tr>
    </table>
    <p style="color:#374151;font-size:14px">Thank you for consigning with ${opts.storeName}!</p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `💸 Payout of ${fmt(opts.amount)} sent — ${opts.storeName}`,
    html: baseHtml("Payout Sent!", body, opts.storeName),
  });
}

export async function sendWelcomeEmail(opts: {
  to: string;
  consignorName: string;
  storeName: string;
  splitPercent: number;
  portalUrl: string;
  tempPassword?: string;
}) {
  const r = getResend();
  if (!r) return;

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${opts.consignorName},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">
      Welcome to ${opts.storeName}! Your consignor account has been set up.
    </p>
    <table width="100%" style="background:#f3f4f6;border-radius:8px;padding:16px;margin:20px 0;border-collapse:collapse">
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:14px">Your Split</td>
        <td style="padding:6px 0;color:#b4532a;font-weight:700;font-size:16px;text-align:right">${opts.splitPercent}%</td>
      </tr>
      ${opts.tempPassword ? `
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:14px">Portal Password</td>
        <td style="padding:6px 0;color:#111827;font-family:monospace;font-size:14px;text-align:right">${opts.tempPassword}</td>
      </tr>` : ""}
    </table>
    <p style="margin:20px 0">
      <a href="${opts.portalUrl}" style="background:#b4532a;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px;display:inline-block">
        Access Your Portal →
      </a>
    </p>
    <p style="color:#374151;font-size:14px">
      From your portal you can track your items, view your balance, and see your earnings history.
    </p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `Welcome to ${opts.storeName} — Your consignor account is ready`,
    html: baseHtml(`Welcome, ${opts.consignorName}!`, body, opts.storeName),
  });
}

export async function sendAppointmentEmail(opts: {
  to: string;
  name: string;
  storeName: string;
  dateLabel: string;
  timeLabel: string;
  address?: string | null;
}) {
  const r = getResend();
  if (!r) return;

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${opts.name},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">
      Your consignment appointment with ${opts.storeName} is confirmed. We look forward to seeing you!
    </p>
    <table width="100%" style="background:#f3f4f6;border-radius:8px;padding:16px;margin:20px 0;border-collapse:collapse">
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:14px">Date</td>
        <td style="padding:6px 0;color:#111827;font-weight:600;font-size:14px;text-align:right">${opts.dateLabel}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:14px">Time</td>
        <td style="padding:6px 0;color:#111827;font-weight:600;font-size:14px;text-align:right">${opts.timeLabel}</td>
      </tr>
      ${opts.address ? `
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:14px">Location</td>
        <td style="padding:6px 0;color:#111827;font-size:14px;text-align:right">${opts.address}</td>
      </tr>` : ""}
    </table>
    <p style="color:#374151;font-size:14px;line-height:1.6">
      <strong>A few reminders for your visit:</strong>
    </p>
    <ul style="color:#374151;font-size:14px;line-height:1.6;padding-left:20px;margin:8px 0">
      <li>First-time consigning: please bring <strong>no more than 10 items</strong>.</li>
      <li>Shoes &amp; jewelry are not counted in the 10 (please don’t bring tons of jewelry).</li>
      <li>Each appointment is up to 40 minutes.</li>
    </ul>
    <p style="color:#374151;font-size:14px">If you need to change or cancel, just give us a call or reply to this email.</p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `📅 Appointment confirmed — ${opts.dateLabel}, ${opts.storeName}`,
    html: baseHtml("Your Appointment is Confirmed", body, opts.storeName),
  });
}

export async function sendContractEmail(opts: {
  to: string;
  consignorName: string;
  storeName: string;
  contractId: string;
  signUrl: string;
}) {
  const r = getResend();
  if (!r) return;

  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${opts.consignorName},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">
      ${opts.storeName} has sent you a consignment agreement to review and sign.
    </p>
    <p style="margin:24px 0">
      <a href="${opts.signUrl}" style="background:#b4532a;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px;display:inline-block">
        Review &amp; Sign Agreement →
      </a>
    </p>
    <p style="color:#9ca3af;font-size:13px">This link is unique to you. Do not share it.</p>`;

  await r.emails.send({
    from: FROM,
    to: opts.to,
    subject: `Please sign your consignment agreement — ${opts.storeName}`,
    html: baseHtml("Consignment Agreement Ready to Sign", body, opts.storeName),
  });
}

// ─── Website requests (service bookings, item holds) ─────────────────────────

type SiteRequestEmail = {
  storeName: string;
  kind: "SERVICE" | "HOLD";
  service?: string | null;
  stylist?: string | null;
  itemTitle?: string | null;
  itemUrl?: string | null;
  when?: string | null;
  name: string;
  email?: string | null;
  phone?: string | null;
  note?: string | null;
  contactBy: string;
};

const requestRows = (r: SiteRequestEmail) => {
  const row = (label: string, value?: string | null) =>
    value ? `<tr><td style="padding:6px 0;color:#6b7280;font-size:14px;width:130px;vertical-align:top">${label}</td><td style="padding:6px 0;color:#111827;font-size:14px">${escHtml(value)}</td></tr>` : "";
  return `<table width="100%" style="background:#f3f4f6;border-radius:8px;padding:16px;margin:16px 0;border-collapse:collapse">
    ${row(r.kind === "HOLD" ? "Item" : "Service", r.kind === "HOLD" ? r.itemTitle : r.service)}
    ${row("Stylist", r.stylist)}
    ${row("Requested time", r.when)}
    ${row("Name", r.name)}
    ${row("Email", r.email)}
    ${row("Phone", r.phone)}
    ${row("Contact by", r.contactBy)}
    ${row("Note", r.note)}
  </table>`;
};

/** Tell the store a website request came in. */
export async function sendSiteRequestStoreEmail(to: string, r: SiteRequestEmail & { dashboardUrl: string }): Promise<SendResult> {
  const what = r.kind === "HOLD" ? `hold request: ${r.itemTitle || "an item"}` : `booking request: ${r.service || "a service"}`;
  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">A new ${r.kind === "HOLD" ? "hold request" : "booking request"} came in from your website.</p>
    ${requestRows(r)}
    ${r.itemUrl ? `<p style="font-size:14px"><a href="${r.itemUrl}" style="color:#6E2C84">View the item on your website</a></p>` : ""}
    ${nudgeButton(r.dashboardUrl, "Open website requests →")}`;
  return deliver(to, `New website ${what}`, baseHtml("New website request", body, r.storeName));
}

/** Confirm to the customer that their request was received. */
export async function sendSiteRequestConfirmationEmail(to: string, r: SiteRequestEmail & { storePhone?: string | null; storeAddress?: string | null }): Promise<SendResult> {
  const body = `
    <p style="color:#374151;font-size:15px;line-height:1.6">Hi ${escHtml(r.name.split(" ")[0] || r.name)},</p>
    <p style="color:#374151;font-size:15px;line-height:1.6">Thank you! We received your ${r.kind === "HOLD" ? "request to hold this item" : "booking request"}, and we'll be in touch shortly to confirm.</p>
    ${requestRows(r)}
    <p style="color:#374151;font-size:14px;line-height:1.6">${[r.storeAddress, r.storePhone].filter(Boolean).map((v) => escHtml(v as string)).join(" · ")}</p>`;
  return deliver(to, r.kind === "HOLD" ? `We received your hold request — ${r.storeName}` : `We received your booking request — ${r.storeName}`, baseHtml("Request received", body, r.storeName));
}

/**
 * Reply to a website request from Website → Requests. The staff message comes
 * first, then a summary of what they asked for. Their reply goes to the store's
 * own email (Settings → Store Information), not the no-reply sender.
 */
export async function sendSiteRequestReplyEmail(to: string, r: SiteRequestEmail & { message: string; replyTo?: string | null; storePhone?: string | null; storeAddress?: string | null }): Promise<SendResult> {
  const paras = r.message.trim().split(/\n{2,}/).map((p) => `<p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 14px">${escHtml(p).replace(/\n/g, "<br>")}</p>`).join("");
  const body = `
    ${paras}
    <p style="color:#6b7280;font-size:13px;margin:22px 0 0">Your request:</p>
    ${requestRows(r)}
    <p style="color:#374151;font-size:14px;line-height:1.6">${[r.storeAddress, r.storePhone].filter(Boolean).map((v) => escHtml(v as string)).join(" · ")}${r.replyTo ? `<br>Reply to this email to write back.` : ""}</p>`;
  const what = r.kind === "HOLD" ? "your hold request" : "your booking request";
  return deliver(to, `Re: ${what} — ${r.storeName}`, baseHtml(r.kind === "HOLD" ? "About your hold request" : "About your booking", body, r.storeName), r.replyTo);
}
