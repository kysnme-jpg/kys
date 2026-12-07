// US phone numbers are stored as 443-815-1047 — however they were typed
// ("4438151047", "(443) 815-1047", "+1 443 815 1047"). Anything that isn't a
// 10-digit US number (international, or with an extension) is kept as typed.

export function formatPhone(raw: string): string;
export function formatPhone(raw: string | null | undefined): string | null | undefined;
export function formatPhone(raw: string | null | undefined): string | null | undefined {
  if (typeof raw !== "string") return raw;
  const t = raw.trim();
  if (!t) return t;
  if (/[a-z]/i.test(t) && !/^\+?[\d\s().\-]+$/.test(t)) return t; // "ext", notes, etc.
  const d = t.replace(/\D/g, "");
  const ten = d.length === 10 ? d : d.length === 11 && d.startsWith("1") ? d.slice(1) : null;
  return ten ? `${ten.slice(0, 3)}-${ten.slice(3, 6)}-${ten.slice(6)}` : t;
}
