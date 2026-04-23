/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: false,

  // CRITICAL: Recharts and its dependencies ship as ESM.
  // Next.js needs to transpile them to CommonJS or the page crashes silently.
  transpilePackages: ['recharts', 'react-smooth', 'd3-scale', 'd3-shape', 'd3-path', 'victory-vendor'],

  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
