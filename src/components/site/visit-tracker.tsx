"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Reports each page view to /api/site/visit for Website → Visitors. No cookies;
// sessionStorage only remembers whether this tab's first page was already sent,
// so "where they came from" is counted once per visit.
export function VisitTracker() {
  const pathname = usePathname();
  useEffect(() => {
    let entry = false;
    try {
      entry = !sessionStorage.getItem("cc-visit");
      sessionStorage.setItem("cc-visit", "1");
    } catch { entry = true; }
    const utm = new URLSearchParams(window.location.search).get("utm_source") || "";
    fetch("/api/site/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname, entry, referrer: entry ? document.referrer : "", utm: entry ? utm.slice(0, 60) : "" }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);
  return null;
}
