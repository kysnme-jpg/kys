import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // The proxy (src/middleware.ts) buffers request bodies; the default 10 MB
    // would cut off website video uploads (capped at 100 MB in /api/upload).
    proxyClientMaxBodySize: "120mb",
  },
};

export default nextConfig;
