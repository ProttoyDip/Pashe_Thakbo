import type { NextConfig } from "next";

// The browser calls same-origin /api/*; app/api/chat and app/api/[...path] forward it to API_ORIGIN (lib/api/upstream.ts).
const nextConfig: NextConfig = {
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
