import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Where the ASP.NET Core API runs. The browser never talks to it directly:
// /api, /seed and /uploads are forwarded to it, so cookies and images stay on the same site.
const API_URL = process.env.API_URL ?? "http://localhost:5080";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${API_URL}/api/:path*` },
      { source: "/seed/:path*", destination: `${API_URL}/seed/:path*` },
      { source: "/uploads/:path*", destination: `${API_URL}/uploads/:path*` },
    ];
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
export default withNextIntl(nextConfig);
