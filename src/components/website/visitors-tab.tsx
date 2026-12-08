"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

type Stats = {
  days: number;
  daily: { day: string; visitors: number; views: number }[];
  visitors: number; views: number; previousVisitors: number;
  today: { visitors: number; views: number };
  pages: { label: string; path: string; views: number }[];
  items: { id: string; title: string; views: number }[];
  sources: { name: string; visitors: number }[];
  devices: { name: string; visitors: number }[];
};

const RANGES: [number, string][] = [[7, "7 days"], [30, "30 days"], [90, "90 days"], [365, "12 months"]];
const fmtDay = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...opts });

/** Group daily numbers into weeks (90 days) or months (12 months) so bars stay readable. */
function bucket(daily: Stats["daily"], days: number) {
  if (days <= 30) return daily.map((d) => ({ key: d.day, label: fmtDay(d.day, { month: "short", day: "numeric" }), full: fmtDay(d.day, { weekday: "short", month: "short", day: "numeric" }), visitors: d.visitors, views: d.views }));
  const out: { key: string; label: string; full: string; visitors: number; views: number }[] = [];
  for (const d of daily) {
    const key = days === 365 ? d.day.slice(0, 7) : daily[Math.floor(daily.indexOf(d) / 7) * 7].day;
    let b = out.find((x) => x.key === key);
    if (!b) {
      b = days === 365
        ? { key, label: fmtDay(`${key}-01`, { month: "short" }), full: fmtDay(`${key}-01`, { month: "long", year: "numeric" }), visitors: 0, views: 0 }
        : { key, label: fmtDay(key, { month: "short", day: "numeric" }), full: `Week of ${fmtDay(key, { month: "short", day: "numeric" })}`, visitors: 0, views: 0 };
      out.push(b);
    }
    b.visitors += d.visitors; b.views += d.views;
  }
  return out;
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-sm font-medium text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-ink tabular-nums">{value}</p>
      {note && <p className="mt-1 text-xs text-[var(--muted)]">{note}</p>}
    </div>
  );
}

function Meters({ title, rows, unit, empty }: { title: string; rows: { name: string; value: number; href?: string }[]; unit: string; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <h3 className="font-semibold text-ink mb-3">{title}</h3>
      {rows.length === 0 ? <p className="text-sm text-[var(--muted)]">{empty}</p> : (
        <ul className="space-y-2.5">
          {rows.map((r) => (
            <li key={r.name} title={`${r.name}: ${r.value} ${unit}`}>
              <div className="flex justify-between gap-3 text-sm">
                {r.href ? <a href={r.href} target="_blank" rel="noreferrer" className="truncate text-ink hover:underline">{r.name}</a> : <span className="truncate text-ink">{r.name}</span>}
                <span className="tabular-nums text-ink shrink-0">{r.value}<span className="text-[var(--muted)]"> · {Math.round((r.value / total) * 100)}%</span></span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-[var(--line-soft)]">
                <div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: "var(--accent)" }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Website → Visitors: how many people visit the website, from where, and what they look at. */
export function VisitorsTab() {
  const [days, setDays] = useState(30);
  const [s, setS] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const [asTable, setAsTable] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`/api/site/visits?days=${days}`)
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error || "Couldn't load visitors"); return d; })
      .then((d) => { if (live) { setS(d); setError(""); } })
      .catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [days]);

  const bars = useMemo(() => (s ? bucket(s.daily, s.days) : []), [s]);
  if (error) return <p className="text-sm text-red-700">{error}</p>;
  if (!s) return <p className="text-sm text-[var(--muted)]">Loading…</p>;

  const change = s.previousVisitors ? Math.round(((s.visitors - s.previousVisitors) / s.previousVisitors) * 100) : null;
  const rangeLabel = RANGES.find(([d]) => d === days)?.[1] ?? `${days} days`;
  const per = days <= 30 ? "day" : days === 90 ? "week" : "month";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Time range">
        {RANGES.map(([d, label]) => (
          <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}
            className={`h-9 px-4 rounded-full text-sm font-semibold ${days === d ? "bg-ink text-[var(--panel-ink)]" : "border border-line text-ink hover:bg-[var(--line-soft)]"}`}>{label}</button>
        ))}
        <span className="text-xs text-[var(--muted)] ml-auto">Your own visits while signed in aren&apos;t counted.</span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Tile label="Visitors today" value={String(s.today.visitors)} note={`${s.today.views} page views`} />
        <Tile label={`Visitors · last ${rangeLabel}`} value={s.visitors.toLocaleString()}
          note={change === null ? "No earlier visits to compare yet" : `${change >= 0 ? "▲" : "▼"} ${Math.abs(change)}% vs the ${rangeLabel} before`} />
        <Tile label={`Page views · last ${rangeLabel}`} value={s.views.toLocaleString()} />
        <Tile label="Pages per visitor" value={s.visitors ? (s.views / s.visitors).toFixed(1) : "—"} />
      </div>

      <div className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-center justify-between gap-3 mb-2">
          <h3 className="font-semibold text-ink">Visitors per {per}</h3>
          <button type="button" onClick={() => setAsTable((v) => !v)} className="text-sm text-[var(--muted)] underline hover:text-ink">{asTable ? "Show chart" : "Show as table"}</button>
        </div>
        {asTable ? (
          <div className="max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-[var(--muted)]"><th className="py-1.5 font-medium">{per[0].toUpperCase() + per.slice(1)}</th><th className="py-1.5 font-medium text-right">Visitors</th><th className="py-1.5 font-medium text-right">Page views</th></tr></thead>
              <tbody>{[...bars].reverse().map((b) => <tr key={b.key} className="border-t border-line-soft"><td className="py-1.5 text-ink">{b.full}</td><td className="py-1.5 text-right tabular-nums">{b.visitors}</td><td className="py-1.5 text-right tabular-nums">{b.views}</td></tr>)}</tbody>
            </table>
          </div>
        ) : (
          <div className="h-64" style={{ color: "var(--accent)" }} role="img" aria-label={`Bar chart of visitors per ${per}; ${s.visitors} visitors in the last ${rangeLabel}. Use "Show as table" for the numbers.`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bars} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barCategoryGap={2}>
                <CartesianGrid vertical={false} stroke="var(--line-soft)" />
                <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "var(--line)" }} tick={{ fill: "var(--muted)", fontSize: 12 }} interval="preserveStartEnd" minTickGap={16} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} width={44} />
                <Tooltip cursor={{ fill: "var(--line-soft)", opacity: 0.6 }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const b = payload[0].payload as (typeof bars)[number];
                    return (
                      <div className="rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-md text-ink">
                        <p className="font-semibold">{b.full}</p>
                        <p>{b.visitors} visitor{b.visitors === 1 ? "" : "s"} · {b.views} page view{b.views === 1 ? "" : "s"}</p>
                      </div>
                    );
                  }} />
                <Bar dataKey="visitors" fill="currentColor" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        <Meters title="Where visitors come from" unit="visitors" empty="No visits yet."
          rows={s.sources.map((x) => ({ name: x.name, value: x.visitors }))} />
        <Meters title="Devices" unit="visitors" empty="No visits yet."
          rows={s.devices.map((x) => ({ name: x.name, value: x.visitors }))} />
        <Meters title="Most viewed pages" unit="views" empty="No page views yet."
          rows={s.pages.map((x) => ({ name: x.label, value: x.views, href: x.path }))} />
        <Meters title="Most viewed items" unit="views" empty="No item views yet."
          rows={s.items.map((x) => ({ name: x.title, value: x.views, href: `/item/${x.id}` }))} />
      </div>
    </div>
  );
}
