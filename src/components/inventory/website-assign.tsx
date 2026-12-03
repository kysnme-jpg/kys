"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Globe, Package, Sparkles, AlertTriangle } from "lucide-react";

type Row = { id: string; title: string; brand?: string | null; size?: string | null; photoUrls: string[] };
type Cat = { id: string; name: string; slug: string; parentId: string | null };
type Suggestion = { categoryId: string | null; source: "current" | "ai" | "guess" | "none"; sure: boolean };

const SOURCE_LABEL: Record<Suggestion["source"], string> = {
  current: "Already set",
  ai: "Suggested by AI",
  guess: "Best guess",
  none: "Choose a section",
};

/**
 * "Add to website": suggests each selected item's section (Women's Dresses,
 * Men's Suits…) and puts them all on the website once staff confirm.
 */
export function WebsiteAssignModal({ items, open, onClose, onDone }: { items: Row[]; open: boolean; onClose: () => void; onDone: (n: number) => void }) {
  const [cats, setCats] = useState<Cat[]>([]);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [meta, setMeta] = useState<Record<string, Suggestion>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Re-run only when the set of items changes (the parent rebuilds the array each render).
  const idsKey = items.map((i) => i.id).join(",");
  useEffect(() => {
    if (!open || !idsKey) return;
    const ids = idsKey.split(",");
    let live = true;
    setLoading(true); setError(""); setPick({}); setMeta({});
    Promise.all([
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/site/categorize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: ids.slice(0, 120) }) }).then((r) => r.json()),
    ]).then(([c, s]) => {
      if (!live) return;
      setCats(c.categories || []);
      const sug: Record<string, Suggestion> = s.suggestions || {};
      setMeta(sug);
      setPick(Object.fromEntries(Object.entries(sug).filter(([, v]) => v.categoryId).map(([k, v]) => [k, v.categoryId as string])));
      if (s.error) setError(s.error);
    }).catch(() => { if (live) setError("Couldn't load suggestions — choose the sections yourself."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [open, idsKey]);

  // Women / Men departments with their sections.
  const depts = cats.filter((c) => !c.parentId && cats.some((x) => x.parentId === c.id));
  const groups = depts
    .sort((a, b) => (a.slug === "women" ? -1 : b.slug === "women" ? 1 : a.name.localeCompare(b.name)))
    .map((d) => ({ dept: d, children: cats.filter((c) => c.parentId === d.id) }));

  const ready = items.filter((i) => pick[i.id]);
  const save = async () => {
    setSaving(true); setError("");
    const value = ready.map((i) => ({ id: i.id, categoryId: pick[i.id] }));
    const res = await fetch("/api/items/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "addToWebsite", ids: value.map((v) => v.id), value }) });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { setError(d.error || "Couldn't update the items"); return; }
    onDone(d.affected ?? value.length);
  };

  return (
    <Modal open={open} onClose={onClose} title={`Add ${items.length} item${items.length === 1 ? "" : "s"} to the website`} className="max-w-2xl">
      <div className="space-y-4">
        <p className="text-sm text-gray-600">
          Each item goes into the section shown — check them and change any that are wrong, then click <strong>Put on website</strong>.
        </p>
        {loading ? (
          <div className="flex items-center gap-2 py-10 justify-center text-gray-500"><Sparkles className="h-5 w-5 animate-pulse" /> Sorting items into sections…</div>
        ) : (
          <div className="max-h-[55vh] overflow-y-auto divide-y divide-gray-100 border border-gray-200 rounded-xl">
            {items.map((i) => {
              const m = meta[i.id];
              const unsure = !m || !m.sure || m.source === "none";
              return (
                <div key={i.id} className="flex items-center gap-3 p-3">
                  {i.photoUrls?.[0]
                    ? <img src={i.photoUrls[0]} alt="" className="h-14 w-14 rounded-lg object-cover shrink-0" />
                    : <div className="h-14 w-14 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 text-gray-300"><Package className="h-6 w-6" /></div>}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{i.title}</p>
                    <p className="text-xs text-gray-500 truncate">{[i.brand, i.size && `Size ${i.size}`].filter(Boolean).join(" · ") || "—"}</p>
                    <p className={`text-[11px] mt-0.5 inline-flex items-center gap-1 ${unsure ? "text-amber-700" : "text-gray-400"}`}>
                      {unsure && <AlertTriangle className="h-3 w-3" />}
                      {m ? SOURCE_LABEL[m.source] : "Choose a section"}{m && m.source !== "none" && unsure ? " — please check" : ""}
                      {!i.photoUrls?.length && " · no photo yet"}
                    </p>
                  </div>
                  <label className="sr-only" htmlFor={`sec-${i.id}`}>Website section for {i.title}</label>
                  <select id={`sec-${i.id}`} value={pick[i.id] || ""} onChange={(e) => setPick((p) => ({ ...p, [i.id]: e.target.value }))}
                    className={`h-10 w-48 shrink-0 rounded-lg border bg-white px-2 text-sm ${pick[i.id] ? "border-gray-300" : "border-amber-400"}`}>
                    <option value="">Choose…</option>
                    {groups.map((g) => (
                      <optgroup key={g.dept.id} label={g.dept.name}>
                        {g.children.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </optgroup>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-xs text-gray-500">{ready.length} of {items.length} ready{ready.length < items.length ? " — items without a section are skipped" : ""}.</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={save} disabled={saving || loading || ready.length === 0}><Globe className="h-4 w-4 mr-1.5" />{saving ? "Saving…" : `Put ${ready.length} on website`}</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
