import type { HoursLine, SiteEvent } from "@/lib/site-content";

/**
 * Keyframes for N items taking turns (quotes, hero photos): each is visible
 * for 1/N of the cycle with a soft fade in and out.
 */
export function cycleKeyframes(name: string, n: number): string {
  if (n < 2) return "";
  const seg = 100 / n;
  const f = (x: number) => `${Math.min(100, Math.max(0, x)).toFixed(2)}%`;
  return `@keyframes ${name}{0%{opacity:0;transform:translateY(6px)}${f(seg * 0.1)}{opacity:1;transform:none}${f(seg * 0.88)}{opacity:1}${f(seg)}{opacity:0}100%{opacity:0}}`;
}

export function EventList({ events, empty }: { events: SiteEvent[]; empty: string }) {
  if (!events.length) return <div className="cc-event"><p style={{ margin: 0, fontSize: 16, color: "var(--cc-on-dark)" }}>{empty}</p></div>;
  return (
    <>
      {events.map((e, i) => {
        const [y, m, d] = e.date.split("-").map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d));
        return (
          <div key={i} className="cc-event">
            <div className="cc-event-date" aria-hidden="true">
              <div className="cc-event-mon">{dt.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase()}</div>
              <div className="cc-event-day">{d}</div>
            </div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 500 }}>{e.title}</div>
              <div style={{ fontSize: 14, color: "#d7c2d8", marginTop: 2 }}>
                <span className="cc-sr">{dt.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" })} · </span>
                {[e.time, e.location].filter(Boolean).join(" · ")}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

export function HoursList({ hours }: { hours: HoursLine[] }) {
  return (
    <ul className="cc-hours">
      {hours.map((h, i) => (
        <li key={i}><span>{h.days}</span><span>{h.hours}</span></li>
      ))}
    </ul>
  );
}

export function PageHero({ eyebrow, title, script, children }: { eyebrow?: string; title: string; script?: string; children?: React.ReactNode }) {
  return (
    <div className="cc-narrow cc-center cc-above">
      {script && <p className="cc-script" style={{ margin: 0, fontSize: 44, color: "var(--cc-berry)" }}>{script}</p>}
      {eyebrow && <p className="cc-eyebrow">{eyebrow}</p>}
      <h1 className="cc-h1">{title}</h1>
      {children}
    </div>
  );
}
