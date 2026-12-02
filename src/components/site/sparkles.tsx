// Twinkling gold/pink sparkles placed around the edges of a section (kept clear
// of the text in the middle). Purely decorative.

const STAR = "M12 0c.9 6.3 5.7 11.1 12 12-6.3.9-11.1 5.7-12 12-.9-6.3-5.7-11.1-12-12C6.3 11.1 11.1 6.3 12 0z";

const EDGE: [string, string][] = [
  ["8%", "2%"], ["26%", "6%"], ["58%", "3%"], ["82%", "7%"], ["14%", "93%"], ["40%", "97%"],
  ["66%", "91%"], ["88%", "95%"], ["6%", "48%"], ["92%", "36%"], ["4%", "72%"], ["94%", "64%"],
];
// For a photo hero, sparkles can sit over the right-hand side too.
const HERO: [string, string][] = [
  ["14%", "58%"], ["22%", "86%"], ["48%", "72%"], ["70%", "92%"], ["80%", "63%"], ["10%", "40%"],
  ["62%", "50%"], ["34%", "95%"], ["86%", "80%"], ["40%", "64%"], ["8%", "76%"], ["56%", "84%"],
];

const PALETTE = {
  light: ["#C9A24B", "#D97FAE", "#E9C46A"],
  dark: ["#E9C46A", "#FFF4D6", "#E9C46A"],
};
const SIZES = [24, 10, 16, 8, 20, 12];

export function Sparkles({ tone = "light", count = 10, seed = 0, hero = false, big = 24 }: { tone?: "light" | "dark"; count?: number; seed?: number; hero?: boolean; big?: number }) {
  const spots = hero ? HERO : EDGE;
  const colors = PALETTE[tone];
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const [top, left] = spots[(i + seed) % spots.length];
        const size = i % 6 === 0 ? big : SIZES[(i + seed) % SIZES.length];
        const delay = (((i * 7 + seed * 3) % 32) / 10).toFixed(1);
        return (
          <svg key={i} className="cc-spark" style={{ top, left, width: size, height: size, animationDelay: `${delay}s` }} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d={STAR} fill={colors[i % colors.length]} />
          </svg>
        );
      })}
    </>
  );
}

export function Flourish() {
  return (
    <div className="cc-flourish" aria-hidden="true">
      <span />
      <svg width="16" height="16" viewBox="0 0 24 24"><path d={STAR} fill="#C9A24B" /></svg>
      <span />
    </div>
  );
}
