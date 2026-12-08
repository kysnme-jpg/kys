"use client";

// The shop's "Sort by" list: changing it reloads the results right away
// (the Apply button is only for browsers without JavaScript).
export function SortSelect({ value, options }: { value: string; options: [string, string][] }) {
  return (
    <select id="cc-sort" name="sort" defaultValue={value} className="cc-select" style={{ minWidth: 200 }}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}>
      {options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
}
