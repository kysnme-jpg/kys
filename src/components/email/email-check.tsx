"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import type { AudienceValue } from "@/components/audience/audience-select";

type Problem = { name: string; email: string; kind: "customer" | "consignor" | "staff" | null; id: string | null; reason: string; suggestion?: string };
type Check = { total: number; good: number; problems: Problem[]; noEmail: { customers: number; consignors: number; staff: number } };

/** Email blast → "Email check": addresses in this audience that can't be emailed, with links to fix them. */
export function EmailCheck({ audience }: { audience: AudienceValue }) {
  const [c, setC] = useState<Check | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let live = true;
    const params = new URLSearchParams({ scope: audience.scope, ...(audience.role ? { role: audience.role } : {}), ...(audience.tag ? { tag: audience.tag } : {}) });
    fetch(`/api/email/check?${params}`).then((r) => (r.ok ? r.json() : null)).then((d) => { if (live) { setC(d); setOpen(false); } }).catch(() => {});
    return () => { live = false; };
  }, [audience]);

  if (!c) return null;
  const missing = c.noEmail.customers + c.noEmail.consignors + c.noEmail.staff;
  const fixHref = (p: Problem) =>
    p.kind === "consignor" && p.id ? `/consignors/${p.id}` : p.kind === "customer" ? `/customers?q=${encodeURIComponent(p.name || p.email)}` : "/settings/staff";

  if (!c.problems.length && !missing) {
    return <p className="flex items-center gap-2 text-[13.5px] text-green-800"><CheckCircle2 className="h-4 w-4" /> Email check: all {c.total} addresses look right.</p>;
  }
  return (
    <div className="rounded-2xl border-[1.5px] border-amber-300 bg-amber-50 px-4 py-3 text-[14px] text-amber-950">
      <button type="button" onClick={() => setOpen((o) => !o)} className="w-full flex items-start gap-2 text-left" aria-expanded={open}>
        <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-700" />
        <span className="flex-1">
          <b>Email check:</b>{" "}
          {c.problems.length > 0 && <>{c.problems.length} address{c.problems.length === 1 ? "" : "es"} look{c.problems.length === 1 ? "s" : ""} wrong and won&apos;t be sent to</>}
          {c.problems.length > 0 && missing > 0 && " · "}
          {missing > 0 && <>{[c.noEmail.customers && `${c.noEmail.customers} customer${c.noEmail.customers === 1 ? "" : "s"}`, c.noEmail.consignors && `${c.noEmail.consignors} consignor${c.noEmail.consignors === 1 ? "" : "s"}`, c.noEmail.staff && `${c.noEmail.staff} staff`].filter(Boolean).join(", ")} with no email</>}
          {c.problems.length > 0 && <span className="block text-[13px] text-amber-900/80 mt-0.5">{open ? "Hide the list" : "Show the list — fix them and they'll get your next email"}</span>}
        </span>
        {c.problems.length > 0 && (open ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />)}
      </button>
      {open && c.problems.length > 0 && (
        <ul className="mt-3 divide-y divide-amber-200 max-h-80 overflow-y-auto">
          {c.problems.map((p, i) => (
            <li key={i} className="py-2 flex items-start justify-between gap-3">
              <span className="min-w-0">
                <span className="font-semibold">{p.name || "(no name)"}</span>{" "}
                <span className="break-all">{p.email}</span>
                <span className="block text-[12.5px] text-amber-900/80">{p.reason}{p.suggestion ? <> — did you mean <b>{p.suggestion}</b>?</> : null}</span>
              </span>
              <a href={fixHref(p)} target="_blank" rel="noreferrer" className="shrink-0 rounded-full border border-amber-400 px-3 py-1 text-[13px] font-semibold hover:bg-amber-100">Fix</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
