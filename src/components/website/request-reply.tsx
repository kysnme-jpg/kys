"use client";

import { useState } from "react";
import { Send, Mail, MessageSquare } from "lucide-react";

export type RequestReplyData = { id: string; body: string; byEmail: boolean; byText: boolean; emailOk: boolean | null; textOk: boolean | null; error: string | null; sentBy: string; createdAt: string };
type Req = { id: string; kind: string; service: string | null; itemTitle: string | null; date: string | null; time: string | null; firstName: string; email: string | null; phone: string | null; notifyEmail: boolean; notifyText: boolean; status: string };

const when = (r: Req) => [r.date ? new Date(r.date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }) : "", r.time ? `at ${r.time}` : ""].filter(Boolean).join(" ");

/** Ready-made wording to start from (staff edit before sending). */
function starters(r: Req, store: string): [string, string][] {
  const hi = `Hi ${r.firstName || "there"},\n\n`;
  const bye = `\n\nThank you,\n${store}`;
  if (r.kind === "HOLD") {
    const item = r.itemTitle || "the item";
    return [
      ["It's on hold", `${hi}Good news — we're holding ${item} for you. Stop by the boutique within 3 days to see it and pick it up.${bye}`],
      ["It's sold", `${hi}Thank you for your interest in ${item}. I'm sorry — it has already sold. New pieces arrive every week, so please check back soon.${bye}`],
    ];
  }
  const svc = r.service ? `your ${r.service}` : "your appointment";
  return [
    ["Confirm", `${hi}You're confirmed for ${svc}${when(r) ? ` on ${when(r)}` : ""}. We look forward to seeing you!${bye}`],
    ["Suggest another time", `${hi}Thank you for booking ${svc}. That time isn't available — could you come instead on ____ at ____? Just reply to let us know.${bye}`],
  ];
}

/** Website → Requests: reply by email and/or text, and see earlier replies. */
export function RequestReply({ r, replies, smsReady, storeName, onSent }: { r: Req; replies: RequestReplyData[]; smsReady: boolean; storeName: string; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [email, setEmail] = useState(!!r.email);
  const [sms, setSms] = useState(!!r.phone && smsReady && r.notifyText);
  const [markHandled, setMarkHandled] = useState(r.status === "NEW");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const send = async () => {
    setBusy(true); setMsg(null);
    const res = await fetch(`/api/site/requests/${r.id}/reply`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: text, email, text: sms, markHandled }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setMsg({ ok: false, text: d.error || "Couldn't send." }); return; }
    setMsg({ ok: true, text: `Sent${d.warning ? ` — but ${d.warning}` : ""}.` });
    setText(""); setOpen(false); onSent();
  };
  const canReply = !!(r.email || r.phone);

  return (
    <div className="mt-2">
      {replies.length > 0 && (
        <div className="space-y-2 mb-2">
          {replies.map((x) => (
            <div key={x.id} className="rounded-xl border border-line bg-surface px-3 py-2 text-[14px]">
              <p className="text-[12.5px] text-[var(--muted)]">
                You replied {new Date(x.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} by {[x.byEmail && "email", x.byText && "text"].filter(Boolean).join(" & ")}{x.sentBy ? ` · ${x.sentBy}` : ""}
                {x.error ? <span className="text-[var(--danger-ink)]"> · {x.error}</span> : null}
              </p>
              <p className="whitespace-pre-line text-ink mt-0.5">{x.body}</p>
            </div>
          ))}
        </div>
      )}
      {msg && <p className={`text-[13.5px] mb-1 ${msg.ok ? "text-green-800" : "text-[var(--danger-ink)]"}`} role="status">{msg.text}</p>}
      {!open ? (
        canReply && <button type="button" onClick={() => { setOpen(true); setMsg(null); if (!text) setText(`Hi ${r.firstName || "there"},\n\n\n\nThank you,\n${storeName}`); }} className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-line px-4 py-2 text-[14px] font-semibold text-ink hover:bg-chip"><Send className="h-4 w-4" /> Reply</button>
      ) : (
        <div className="rounded-2xl border-[1.5px] border-accent bg-surface p-3 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            <span className="text-[12.5px] text-[var(--muted)] self-center">Start with:</span>
            {starters(r, storeName).map(([label, body]) => (
              <button key={label} type="button" onClick={() => setText(body)} className="rounded-full bg-chip px-3 py-1 text-[13px] text-ink hover:bg-[var(--line-soft)]">{label}</button>
            ))}
          </div>
          <label className="sr-only" htmlFor={`reply-${r.id}`}>Your reply to {r.firstName}</label>
          <textarea id={`reply-${r.id}`} value={text} onChange={(e) => setText(e.target.value)} rows={7} maxLength={5000}
            className="w-full rounded-xl border-[1.5px] border-line bg-[var(--background)] px-3 py-2 text-[15px] text-ink focus:outline-none focus:border-accent" />
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] text-ink">
            {r.email && <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} className="h-4 w-4" /><Mail className="h-4 w-4 text-[var(--muted)]" /> Email {r.email}</label>}
            {r.phone && (
              <label className={`inline-flex items-center gap-2 ${smsReady ? "cursor-pointer" : "opacity-60"}`} title={smsReady ? "" : "Text messages aren't set up yet"}>
                <input type="checkbox" checked={sms} disabled={!smsReady} onChange={(e) => setSms(e.target.checked)} className="h-4 w-4" /><MessageSquare className="h-4 w-4 text-[var(--muted)]" /> Text {r.phone}{!smsReady ? " (texts not set up)" : ""}
              </label>
            )}
            {r.status === "NEW" && <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={markHandled} onChange={(e) => setMarkHandled(e.target.checked)} className="h-4 w-4" /> Mark handled after sending</label>}
          </div>
          <p className="text-[12.5px] text-[var(--muted)]">If they reply to the email, it comes to the store&apos;s email address (Settings → Store Information).</p>
          <div className="flex gap-2">
            <button type="button" onClick={send} disabled={busy || !text.trim() || (!email && !sms)} className="inline-flex items-center gap-1.5 rounded-full bg-accent text-[var(--accent-ink)] px-4 py-2 text-[14px] font-bold disabled:opacity-50"><Send className="h-4 w-4" /> {busy ? "Sending…" : "Send reply"}</button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full border-[1.5px] border-line px-4 py-2 text-[14px] font-semibold text-ink hover:bg-chip">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
