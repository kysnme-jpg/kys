"use client";

import { useState } from "react";

// Shop filters: always shown beside the items on computers; on phones they fold
// away behind a "Filters" button so the items come first.
export function FilterPanel({ active, children }: { active: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <aside className="cc-filters" data-open={open || undefined} aria-label="Filters">
      <button type="button" className="cc-btn cc-btn-outline cc-filters-toggle" aria-expanded={open} aria-controls="cc-filters-body" onClick={() => setOpen((o) => !o)}>
        {open ? "Hide filters" : `Filters${active ? ` (${active})` : ""}`}
      </button>
      <div id="cc-filters-body" className="cc-filters-body">{children}</div>
    </aside>
  );
}
