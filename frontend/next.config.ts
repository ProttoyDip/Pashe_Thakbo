import type { NextConfig } from "next";

// The API is reached only through this server (127.0.0.1, never the LAN or a tunnel); the browser calls same-origin /api/*.
const API_ORIGIN = (process.env.API_ORIGIN || "http://127.0.0.1:8081").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // the external rewrite pipes the upstream response, so the SSE chat streams through unbuffered
  rewrites: async () => [{ source: "/api/:path*", destination: `${API_ORIGIN}/api/:path*` }],
  // there is no /faq page: the FAQ is a section of /legal
  redirects: async () => [{ source: "/faq", destination: "/legal#faq-title", permanent: false }],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
