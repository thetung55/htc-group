import type { NextConfig } from "next";

const apiUrl = (
  process.env.API_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  "http://localhost:5036"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // The original site's URLs end with "/" (e.g. /ve-chung-toi/) — keep them unchanged for SEO (Q-025).
  trailingSlash: true,
  output: 'standalone',

  experimental: {
    // Required with multiple root layouts ((site)/[locale] + (backoffice)) for global unmatched 404s.
    globalNotFound: true,
  },

  async rewrites() {
    return [
      // Rewrite /api/* → backend so axios calls relative to window.origin also work in SSR
      {
        source: "/api/:path*",
        destination: `${apiUrl}/api/:path*`,
      },
      // Media files are stored and served by the API (/uploads/yyyy/MM/file); content HTML links to them relatively.
      {
        source: "/uploads/:path*",
        destination: `${apiUrl}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
