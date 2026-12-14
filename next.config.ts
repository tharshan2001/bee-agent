import type { NextConfig } from 'next';

// The app and the API share an address, here and in production, so the sign-in cookies just work.
// Read when the app is built.
const API_URL = process.env.API_URL || 'http://localhost:8085';

const config: NextConfig = {
  poweredByHeader: false,
  // The container image runs the self-contained server; `npm start` is unchanged elsewhere.
  output: process.env.STANDALONE ? 'standalone' : undefined,
  rewrites: async () => [{ source: '/api/:path*', destination: `${API_URL}/api/:path*` }],
  headers: async () => [{ source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] }],
};

export default config;
