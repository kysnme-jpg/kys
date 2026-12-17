"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles, Send, RotateCcw, Lock } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "How is the store doing this month?",
  "Who do we owe money to?",
  "What sold this week, by consignor?",
  "Which items have been in the store over 60 days?",
  "Any new website requests?",
  "Who has drop-off appointments this Saturday?",
];
const KEY = "cc.assistant.chat";

/** Tiny formatter for the assistant's replies: **bold** and "- " bullets. */
function Reply({ text }: { text: string }) {
  const bold = (line: string) => line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>);
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];
  const flush = () => { if (bullets.length) { blocks.push(<ul key={blocks.length} className="list-disc pl-5 space-y-1">{bullets.map((b, i) => <li key={i}>{bold(b)}</li>)}</ul>); bullets = []; } };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const m = /^\s*[-•*]\s+(.*)$/.exec(line);
    if (m) { bullets.push(m[1]); continue; }
    flush();
    if (line.trim()) blocks.push(<p key={blocks.length}>{bold(line)}</p>);
  }
  flush();
  return <div className="space-y-2">{blocks}</div>;
}

export default function AssistantPage() {
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    try { const s = sessionStorage.getItem(KEY); return s ? JSON.parse(s) : []; } catch { return []; }
  });
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-30))); } catch {} }, [msgs]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs, busy]);

  const ask = async (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs(next); setDraft(""); setBusy(true); setError("");
    try {
      const res = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: next.slice(-20) }) });
      const d = await res.json().catch(() => ({}));
      if (res.status === 403) { setLocked(true); return; }
      if (!res.ok) { setError(d.error || "Something went wrong — please try again."); setMsgs(msgs); setDraft(q); return; }
      setMsgs([...next, { role: "assistant", content: d.reply }]);
    } catch {
      setError("Couldn't reach the server — check the connection and try again."); setMsgs(msgs); setDraft(q);
    } finally { setBusy(false); }
  };

  if (locked) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-5">
        <Lock className="h-10 w-10 text-[var(--muted)] mx-auto" />
        <h1 className="font-serif text-[24px] text-ink mt-4">The Store Assistant is for owners & managers</h1>
      </div>
    );
  }

  return (
    <div className="px-11 pt-9 pb-6 max-[767px]:px-5 max-[767px]:pt-6 max-w-4xl">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-serif text-[30px] text-ink flex items-center gap-2.5"><Sparkles className="h-7 w-7 text-accent" /> Store Assistant</h1>
          <p className="text-[15px] text-[var(--muted)] mt-1">Ask about your items, consignors, sales, payouts and requests in plain English. It looks things up and suggests — it never changes anything.</p>
        </div>
        {msgs.length > 0 && (
          <button onClick={() => { setMsgs([]); setError(""); }} className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-line px-4 py-2 text-[14px] font-semibold text-ink hover:bg-chip">
            <RotateCcw className="h-4 w-4" /> New chat
          </button>
        )}
      </div>

      <div className="mt-6 space-y-4" aria-live="polite">
        {msgs.length === 0 && (
          <div className="rounded-2xl border-[1.5px] border-line bg-surface p-5">
            <p className="text-[14px] font-semibold text-[var(--muted)] mb-3">Try asking:</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => ask(s)} className="rounded-full bg-chip px-4 py-2 text-[14px] text-ink hover:bg-[var(--line-soft)] text-left">{s}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div className={`max-w-[85%] min-w-0 break-words [overflow-wrap:anywhere] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${m.role === "user" ? "bg-accent text-[var(--accent-ink)] whitespace-pre-wrap" : "bg-surface border-[1.5px] border-line text-ink"}`}>
              {m.role === "user" ? m.content : <Reply text={m.content} />}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start">
            <div className="rounded-2xl px-4 py-3 bg-surface border-[1.5px] border-line text-[15px] text-[var(--muted)] inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 animate-pulse text-accent" /> Looking that up…
            </div>
          </div>
        )}
        {error && <p className="text-[14px] text-[var(--danger-ink)]" role="alert">{error}</p>}
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask(draft); }} className="mt-5 flex gap-2 sticky bottom-[96px] max-[767px]:bottom-[84px] bg-[var(--background)] py-2">
        <label htmlFor="assistant-q" className="sr-only">Ask the Store Assistant</label>
        <textarea id="assistant-q" value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} maxLength={2000}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(draft); } }}
          placeholder="Ask anything about the store…" disabled={busy}
          className="flex-1 min-h-[52px] max-h-40 rounded-2xl border-[1.5px] border-line bg-surface px-4 py-3 text-[16px] text-ink resize-y focus:outline-none focus:border-accent" />
        <button type="submit" disabled={busy || !draft.trim()} aria-label="Send" className="h-[52px] w-[52px] shrink-0 rounded-full bg-accent text-[var(--accent-ink)] grid place-items-center disabled:opacity-50">
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
