"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HardDrive } from "lucide-react";

type Bucket = { count: number; bytes: number };
type Report = { volume: { usedBytes: number; totalBytes: number } | null; photos: Bucket; videos: Bucket; other: Bucket; shrinkable: Bucket };

const mb = (b: number) => (b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(1)} GB` : b >= 1024 ** 2 ? `${Math.round(b / 1024 ** 2)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const n = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Settings → Photo storage (owners only; hidden for everyone else). */
export function PhotoStorage() {
  const [r, setR] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = () => fetch("/api/storage").then((res) => (res.ok ? res.json() : null)).then(setR).catch(() => setR(null));
  useEffect(() => { load(); }, []);
  if (!r) return null;

  const shrink = async () => {
    setBusy(true); setMsg("Shrinking photos… keep this page open.");
    let shrunk = 0, saved = 0;
    try {
      for (let round = 0; round < 200; round++) {
        const res = await fetch("/api/storage", { method: "POST" });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || "Something went wrong");
        shrunk += d.shrunk; saved += d.savedBytes;
        setMsg(`Shrunk ${shrunk} photo${shrunk === 1 ? "" : "s"} so far, freed ${mb(saved)}${d.remaining ? ` — ${d.remaining} to go…` : ""}`);
        if (!d.remaining) break;
      }
      setMsg(`Done — shrunk ${shrunk} photo${shrunk === 1 ? "" : "s"} and freed ${mb(saved)}.`);
    } catch (e) {
      setMsg(`Stopped: ${(e as Error).message}. You can press the button again to continue.`);
    }
    setBusy(false);
    load();
  };

  const pct = r.volume ? Math.round((r.volume.usedBytes / r.volume.totalBytes) * 100) : null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><HardDrive className="h-5 w-5" /> Photo storage</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {r.volume && (
          <div>
            <div className="flex justify-between text-sm"><span className="font-medium">{mb(r.volume.usedBytes)} of {mb(r.volume.totalBytes)} used</span><span className={pct! >= 85 ? "text-red-600 font-semibold" : "text-gray-500"}>{pct}%</span></div>
            <div className="mt-1.5 h-2.5 rounded-full bg-gray-200 overflow-hidden" role="progressbar" aria-valuenow={pct!} aria-valuemin={0} aria-valuemax={100} aria-label="Storage used">
              <div className={`h-full ${pct! >= 85 ? "bg-red-500" : "bg-indigo-600"}`} style={{ width: `${Math.min(100, pct!)}%` }} />
            </div>
          </div>
        )}
        <p className="text-sm text-gray-600">
          {n(r.photos.count, "photo")} ({mb(r.photos.bytes)}){r.videos.count ? ` · ${n(r.videos.count, "video")} (${mb(r.videos.bytes)})` : ""}{r.other.count ? ` · ${n(r.other.count, "other file")} (${mb(r.other.bytes)})` : ""}
        </p>
        <p className="text-sm text-gray-600">New photos are shrunk automatically when uploaded (to at most 2000 pixels — still sharp on any screen).</p>
        {r.shrinkable.count > 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2">
            <p className="text-sm text-amber-900"><strong>{n(r.shrinkable.count, "older photo")}</strong> ({mb(r.shrinkable.bytes)}) {r.shrinkable.count === 1 ? "is" : "are"} still full size. Shrinking them usually frees most of that space. They&apos;ll look the same on the website and in the dashboard.</p>
            <Button onClick={shrink} disabled={busy}>{busy ? "Shrinking…" : `Shrink ${n(r.shrinkable.count, "older photo")}`}</Button>
          </div>
        ) : (
          <p className="text-sm text-green-700">All photos are already shrunk.</p>
        )}
        {msg && <p className="text-sm font-medium text-gray-800" role="status">{msg}</p>}
      </CardContent>
    </Card>
  );
}
