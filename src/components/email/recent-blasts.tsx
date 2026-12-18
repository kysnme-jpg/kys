"use client";

import { useEffect, useState } from "react";
import { Send, Search } from "lucide-react";
import type { AudienceScope } from "@/lib/posts";

/** Composer mode: leave out people who already got an earlier blast. */
export type ExcludeMode = { subject: string; blastId?: string; emails?: string[]; leftOutLabel: string; note?: string };

type Blast = { id: string; subject: string; audience: string; sent: number; failed: number; invalid: number; flyerUrl: string | null; parentId: string | null; createdAt: string };
type Legacy = { id: string; subject: string | null; to: string; status: string; createdAt: string };
type Detail = { stillMissing: number; gotItSoFar: number; reasons: { reason: string; count: number }[]; notSent: { email: string; name: string; status: string; reason: string | null }[] };

const day = (d: string) => new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const SCOPES: Record<string, AudienceScope> = { "All customers": "ALL_CUSTOMERS", "All consignors": "ALL_CONSIGNORS", "Everyone": "EVERYONE", "All staff": "ALL_INTERNAL" };

/** Email blast → Recent blasts: true numbers, who didn't get it and why, and "send again to those who missed it". */
export function RecentBlasts({ refreshKey, onSendToMissed, onSent }: {
  refreshKey: number;
  onSendToMissed: (mode: ExcludeMode, scope?: AudienceScope) => void;
  onSent: (text: string, ok: boolean) => void;
}) {
  const [data, setData] = useState<{ blasts: Blast[]; legacy: Legacy[] } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [legacyInfo, setLegacyInfo] = useState<Record<string, { received: string[]; subject: string } | string>>({});

  useEffect(() => {
    fetch("/api/email/blasts").then((r) => (r.ok ? r.json() : null)).then((d) => d && setData(d)).catch(() => {});
  }, [refreshKey]);

  const showDetail = async (id: string) => {
    if (open === id) { setOpen(null); return; }
    setOpen(id); setDetail(null);
    const d = await fetch(`/api/email/blasts/${id}`).then((r) => r.json()).catch(() => null);
    setDetail(d);
  };
  const resend = async (b: Blast, missing: number) => {
    if (!confirm(`Send “${b.subject}” again to the ${missing} ${missing === 1 ? "person" : "people"} who haven't received it? People who already got it won't get it twice.`)) return;
    setBusy(b.id);
    const res = await fetch(`/api/email/blasts/${b.id}/resend`, { method: "POST" });
    const d = await res.json().catch(() => ({}));
    setBusy(null); setOpen(null);
    if (!res.ok) { onSent(d.error || "Send failed.", false); return; }
    const missed = (d.failed || 0) + (d.invalid || 0);
    onSent(`Sent “${b.subject}” to ${d.sent} more ${d.sent === 1 ? "person" : "people"}.` + (missed ? ` ${missed} still didn't get it — see Details.` : ""), !missed);
  };
  const checkLegacy = async (l: Legacy) => {
    setBusy(l.id);
    const res = await fetch(`/api/email/legacy/${l.id}`);
    const d = await res.json().catch(() => ({}));
    setBusy(null);
    setLegacyInfo((x) => ({ ...x, [l.id]: res.ok ? { received: d.received, subject: d.subject } : d.error || "Couldn't check." }));
  };

  if (!data) return null;
  return (
    <div>
      <div className="text-[12px] font-bold uppercase tracking-wide text-[var(--muted)] mb-2">Recent blasts</div>
      {data.blasts.length === 0 && data.legacy.length === 0 && <p className="text-[14px] text-[var(--muted)]">No email blasts yet.</p>}
      <div className="space-y-2">
        {data.blasts.map((b) => {
          const missed = b.failed + b.invalid;
          return (
            <div key={b.id} className="rounded-2xl border-[1.5px] border-line bg-surface px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[14.5px] text-ink truncate">{b.subject}{b.flyerUrl ? " (with flyer)" : ""}</span>
                <span className={`shrink-0 text-[11px] font-bold uppercase rounded-full px-2 py-0.5 ${missed ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-700"}`}>{missed ? "Some missed" : "Sent"}</span>
              </div>
              <div className="text-[12.5px] text-[var(--muted)] mt-0.5">{b.audience} · {day(b.createdAt)}</div>
              <div className="text-[13.5px] text-ink mt-1"><b>{b.sent}</b> got it{missed ? <> · <b>{missed}</b> didn&apos;t{b.invalid ? ` (${b.invalid} bad address${b.invalid === 1 ? "" : "es"})` : ""}</> : null}</div>
              <button type="button" onClick={() => showDetail(b.id)} className="mt-1.5 text-[13px] font-semibold text-accent underline">{open === b.id ? "Hide details" : "Details"}</button>
              {open === b.id && (
                <div className="mt-2 text-[13px]">
                  {!detail ? <p className="text-[var(--muted)]">Loading…</p> : (
                    <>
                      {detail.reasons.length > 0 && <ul className="list-disc pl-5 text-ink">{detail.reasons.map((r) => <li key={r.reason}>{r.count} — {r.reason}</li>)}</ul>}
                      {detail.notSent.length > 0 && (
                        <ul className="mt-2 max-h-56 overflow-y-auto divide-y divide-line-soft">
                          {detail.notSent.map((n, i) => <li key={i} className="py-1.5"><span className="font-semibold">{n.name || "(no name)"}</span> <span className="break-all">{n.email}</span><span className="block text-[12px] text-[var(--muted)]">{n.reason}</span></li>)}
                        </ul>
                      )}
                      {detail.stillMissing > 0 ? (
                        <>
                          <p className="mt-2 text-[var(--muted)]">Fix bad addresses with <b>Email check</b> on the left first — then they&apos;re included.</p>
                          <button type="button" disabled={busy === b.id} onClick={() => resend(b, detail.stillMissing)} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-accent text-[var(--accent-ink)] px-4 py-2 text-[13.5px] font-bold disabled:opacity-50">
                            <Send className="h-4 w-4" /> {busy === b.id ? "Sending…" : `Send again to the ${detail.stillMissing} who haven't got it`}
                          </button>
                        </>
                      ) : <p className="mt-2 text-green-800">Everyone in this audience with a good address has it.</p>}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {data.legacy.map((l) => {
          const info = legacyInfo[l.id];
          const scope = Object.entries(SCOPES).find(([label]) => l.to.includes(label))?.[1];
          return (
            <div key={l.id} className="rounded-2xl border-[1.5px] border-line bg-surface px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[14.5px] text-ink truncate">{l.subject || "(no subject)"}</span>
                <span className="shrink-0 text-[11px] font-bold uppercase rounded-full px-2 py-0.5 bg-chip text-[var(--muted)]">Older</span>
              </div>
              <div className="text-[12.5px] text-[var(--muted)] mt-0.5">{l.to} · {day(l.createdAt)}</div>
              {!info && (
                <button type="button" disabled={busy === l.id} onClick={() => checkLegacy(l)} className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent underline disabled:opacity-50">
                  <Search className="h-3.5 w-3.5" /> {busy === l.id ? "Asking the email service…" : "Check who got it"}
                </button>
              )}
              {typeof info === "string" && <p className="mt-1.5 text-[13px] text-[var(--danger-ink)]">{info}</p>}
              {info && typeof info === "object" && (
                <div className="mt-1.5 text-[13px] text-ink">
                  The email service says <b>{info.received.length}</b> {info.received.length === 1 ? "person" : "people"} got it.
                  <button type="button" onClick={() => onSendToMissed({ subject: info.subject, emails: info.received, leftOutLabel: String(info.received.length), note: "Older blasts didn't save the message or flyer — write the message and add the flyer again before sending." }, scope)}
                    className="mt-2 flex items-center gap-1.5 rounded-full bg-accent text-[var(--accent-ink)] px-4 py-2 text-[13.5px] font-bold">
                    <Send className="h-4 w-4" /> Send it to the people who missed it…
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
