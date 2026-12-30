"use client";

import { useState, useCallback, useRef } from "react";
import { Upload, X, Image as ImageIcon, Loader2, ChevronLeft, ChevronRight, Star, RotateCcw, RotateCw, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

interface PhotoUploadProps {
  value: string[];
  onChange: (urls: string[]) => void;
  maxPhotos?: number;
}

export function PhotoUpload({ value, onChange, maxPhotos = 10 }: PhotoUploadProps) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const uploadFile = async (file: File): Promise<string | null> => {
    const form = new FormData();
    form.append("file", file);

    const res = await fetch("/api/upload", { method: "POST", body: form });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Upload failed");
      return null;
    }
    return data.url;
  };

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files);
      const remaining = maxPhotos - value.length;
      const toUpload = fileArray.slice(0, remaining);

      if (toUpload.length === 0) return;

      setUploading(true);
      setError("");

      const urls = await Promise.all(toUpload.map(uploadFile));
      const validUrls = urls.filter(Boolean) as string[];
      onChange([...value, ...validUrls]);
      setUploading(false);
    },
    [value, onChange, maxPhotos]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const removePhoto = (url: string) => {
    onChange(value.filter((u) => u !== url));
  };

  // Reorder: the first photo is the main one (shown first on the website and tags).
  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length || from === to) return;
    const next = [...value];
    const [photo] = next.splice(from, 1);
    next.splice(to, 0, photo);
    onChange(next);
  };
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  // Replace one photo with a new picture, in the same spot (the item, its SKU and
  // tag stay the same). Click Save to keep it.
  const replaceInput = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<string | null>(null);
  const [replacing, setReplacing] = useState<string | null>(null);
  const pickReplacement = (url: string) => {
    replaceTarget.current = url;
    if (replaceInput.current) { replaceInput.current.value = ""; replaceInput.current.click(); }
  };
  const replaceWith = async (file: File) => {
    const url = replaceTarget.current;
    if (!url) return;
    setReplacing(url);
    setError("");
    try {
      const newUrl = await uploadFile(file);
      if (newUrl) onChange(value.map((u) => (u === url ? newUrl : u)));
    } catch {
      setError("Couldn't upload the new photo — check the connection and try again.");
    } finally {
      setReplacing(null);
      replaceTarget.current = null;
    }
  };
  // Rotate a sideways photo. The server saves a turned copy with a new address,
  // which replaces this one in the list (click Save to keep it).
  const [rotating, setRotating] = useState<string | null>(null);
  const rotate = async (url: string, degrees: 90 | -90) => {
    setRotating(url);
    setError("");
    try {
      const res = await fetch("/api/upload/rotate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, degrees }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) { setError(data.error || "Couldn't rotate the photo"); return; }
      onChange(value.map((u) => (u === url ? data.url : u)));
    } catch {
      setError("Couldn't rotate the photo — check the connection and try again.");
    } finally {
      setRotating(null);
    }
  };
  const busy = rotating !== null || replacing !== null;

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      {value.length < maxPhotos && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer",
            dragging ? "border-indigo-400 bg-indigo-50" : "border-gray-300 hover:border-indigo-400 hover:bg-gray-50"
          )}
          onClick={() => document.getElementById("photo-file-input")?.click()}
        >
          <input
            id="photo-file-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => e.target.files && handleFiles(e.target.files)}
          />
          {uploading ? (
            <div className="flex flex-col items-center gap-2 text-indigo-600">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="text-sm font-medium">Uploading photos...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-gray-500">
              <Upload className="h-8 w-8" />
              <p className="text-sm font-medium">Drop photos here or click to browse</p>
              <p className="text-xs text-gray-400">JPEG, PNG, WEBP · Max 25MB each · {maxPhotos - value.length} remaining</p>
            </div>
          )}
        </div>
      )}

      <input
        ref={replaceInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) replaceWith(f); }}
      />

      {error && <p className="text-sm text-red-600">{error}</p>}

      {/* Photo grid */}
      {value.length > 0 && (
        <p className="text-xs text-gray-500">
          {value.length > 1 && <>The first photo is the <b>main</b> one. Use the arrows or ★ (or drag) to change the order. </>}
          Sideways photo? Use <RotateCcw className="inline h-3 w-3 -mt-0.5" /> or <RotateCw className="inline h-3 w-3 -mt-0.5" /> on it. To swap in a different picture, use <Pencil className="inline h-3 w-3 -mt-0.5" /> (Replace) — the item and SKU stay the same. Then save.
        </p>
      )}
      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {value.map((url, i) => (
            <div key={url} className="space-y-1">
              <div
                className={cn("relative aspect-square group rounded-lg", dragFrom !== null && dragFrom !== i && "ring-2 ring-transparent hover:ring-indigo-400")}
                draggable
                onDragStart={(e) => { setDragFrom(i); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/x-photo-index", String(i)); }}
                onDragEnd={() => setDragFrom(null)}
                onDragOver={(e) => { if (dragFrom !== null) { e.preventDefault(); e.stopPropagation(); } }}
                onDrop={(e) => { if (dragFrom === null) return; e.preventDefault(); e.stopPropagation(); move(dragFrom, i); setDragFrom(null); }}
                title="Drag to change the order"
              >
                <img
                  src={url}
                  alt={`Photo ${i + 1}${i === 0 ? " (main)" : ""}`}
                  className="w-full h-full object-cover rounded-lg border border-gray-200 cursor-grab"
                />
                {i === 0 && (
                  <div className="absolute bottom-1 left-1 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded">
                    Main
                  </div>
                )}
                <div className="absolute top-1 left-1 flex gap-1">
                  <button type="button" onClick={() => rotate(url, -90)} disabled={busy}
                    aria-label={`Rotate photo ${i + 1} left`} title="Rotate left"
                    className="h-8 w-8 grid place-items-center rounded-full bg-white/90 text-gray-700 shadow border border-gray-200 hover:bg-white disabled:opacity-50">
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => rotate(url, 90)} disabled={busy}
                    aria-label={`Rotate photo ${i + 1} right`} title="Rotate right"
                    className="h-8 w-8 grid place-items-center rounded-full bg-white/90 text-gray-700 shadow border border-gray-200 hover:bg-white disabled:opacity-50">
                    <RotateCw className="h-4 w-4" />
                  </button>
                </div>
                <button type="button" onClick={() => pickReplacement(url)} disabled={busy}
                  aria-label={`Replace photo ${i + 1}`} title="Swap in a different picture"
                  className="absolute bottom-1 right-1 h-8 w-8 grid place-items-center rounded-full bg-white/90 text-gray-700 shadow border border-gray-200 hover:bg-white disabled:opacity-50">
                  <Pencil className="h-4 w-4" />
                </button>
                {(rotating === url || replacing === url) && (
                  <div className="absolute inset-0 grid place-items-center rounded-lg bg-white/60">
                    <Loader2 className="h-6 w-6 text-gray-600 animate-spin" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => removePhoto(url)}
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {value.length > 1 && (
                <div className="flex items-center justify-center gap-1">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move photo ${i + 1} left`} title="Move left"
                    className="h-8 w-8 grid place-items-center rounded-full border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
                  <button type="button" onClick={() => move(i, 0)} disabled={i === 0} aria-label={`Make photo ${i + 1} the main photo`} title={i === 0 ? "Main photo" : "Make main"}
                    className={cn("h-8 w-8 grid place-items-center rounded-full border", i === 0 ? "border-amber-300 bg-amber-50 text-amber-500" : "border-gray-200 text-gray-600 hover:bg-gray-100")}><Star className={cn("h-4 w-4", i === 0 && "fill-current")} /></button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === value.length - 1} aria-label={`Move photo ${i + 1} right`} title="Move right"
                    className="h-8 w-8 grid place-items-center rounded-full border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
                </div>
              )}
            </div>
          ))}
          {value.length < maxPhotos && uploading && (
            <div className="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center">
              <Loader2 className="h-6 w-6 text-gray-400 animate-spin" />
            </div>
          )}
        </div>
      )}

      {value.length === 0 && !uploading && (
        <div className="flex items-center gap-2 text-gray-400 text-sm">
          <ImageIcon className="h-4 w-4" />
          <span>No photos added yet</span>
        </div>
      )}
    </div>
  );
}
