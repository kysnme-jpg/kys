// Hand-typed sizes ("3xl", "XXL", "Medium", "8.5") tidied and put in a sensible
// order — used by the website shop and the staff screens (no server code here).

const SIZE_WORDS: Record<string, string> = {
  "EXTRA SMALL": "XS", "X-SMALL": "XS", "X SMALL": "XS", "SMALL": "S", "SM": "S", "MEDIUM": "M", "MED": "M", "LARGE": "L", "LG": "L",
  "EXTRA LARGE": "XL", "X-LARGE": "XL", "X LARGE": "XL", "XXL": "2XL", "XX-LARGE": "2XL", "XXXL": "3XL", "XXXXL": "4XL",
  "XXS": "2XS", "OS": "One size", "O/S": "One size", "ONE SIZE": "One size", "ONESIZE": "One size",
};
const LETTER_ORDER = ["2XS", "XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL", "1X", "2X", "3X", "4X", "One size"];

/** "3xl" → "3XL", "Medium" → "M", "xxl" → "2XL"; numbers and other sizes are tidied but kept. */
export function canonicalSize(raw: string): string {
  const s = raw.trim().replace(/\s+/g, " ").toUpperCase();
  if (!s) return "";
  return SIZE_WORDS[s] ?? s;
}

export function compareSizes(a: string, b: string): number {
  const la = LETTER_ORDER.indexOf(a), lb = LETTER_ORDER.indexOf(b);
  if (la !== -1 || lb !== -1) return la === -1 ? 1 : lb === -1 ? -1 : la - lb;
  const na = parseFloat(a), nb = parseFloat(b);
  const numA = /^\d/.test(a), numB = /^\d/.test(b);
  if (numA && numB && na !== nb) return na - nb;
  if (numA !== numB) return numA ? -1 : 1;
  return a.localeCompare(b, undefined, { numeric: true });
}
