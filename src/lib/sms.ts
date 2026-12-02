// Text messages through Twilio's REST API. Off unless TWILIO_ACCOUNT_SID,
// TWILIO_AUTH_TOKEN and a sender (TWILIO_FROM_NUMBER or
// TWILIO_MESSAGING_SERVICE_SID) are set; then every send reports why it was skipped.

export type SmsResult = { ok: boolean; skipped?: boolean; error?: string };

/** US-style numbers → E.164 (+1XXXXXXXXXX). Returns "" when it can't be a phone number. */
export function toE164(raw: string | null | undefined): string {
  const s = (raw || "").trim();
  if (!s) return "";
  if (s.startsWith("+")) {
    const d = s.slice(1).replace(/\D/g, "");
    return d.length >= 8 && d.length <= 15 ? `+${d}` : "";
  }
  const d = s.replace(/\D/g, "");
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  return "";
}

export function smsConfigured(): boolean {
  return !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && (process.env.TWILIO_FROM_NUMBER || process.env.TWILIO_MESSAGING_SERVICE_SID));
}

export async function sendSms(to: string, body: string): Promise<SmsResult> {
  const number = toE164(to);
  if (!number) return { ok: false, error: "Not a valid phone number" };
  const text = body.slice(0, 640);

  // QA: the same dry-run switch as email records the send without texting anyone.
  if (process.env.EMAIL_DRY_RUN === "1" || process.env.SMS_DRY_RUN === "1") {
    console.log(`[sms dry-run] to=${number} body=${text.slice(0, 80)}`);
    return { ok: true };
  }
  if (!smsConfigured()) return { ok: false, skipped: true, error: "Text messages aren't set up (TWILIO_* settings)." };

  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const form = new URLSearchParams({ To: number, Body: text });
  if (process.env.TWILIO_MESSAGING_SERVICE_SID) form.set("MessagingServiceSid", process.env.TWILIO_MESSAGING_SERVICE_SID);
  else form.set("From", process.env.TWILIO_FROM_NUMBER!);

  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form,
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { ok: false, error: data?.message || `Twilio returned ${res.status}` };
    }
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || String(err) };
  }
}
