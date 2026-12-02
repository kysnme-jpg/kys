import type { MetadataRoute } from "next";
import { getBaseUrl } from "@/lib/base-url";

export default function robots(): MetadataRoute.Robots {
  const base = getBaseUrl();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/login", "/home", "/portal", "/dealer", "/setup", "/reset", "/welcome"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
