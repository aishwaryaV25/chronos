import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The sandbox engine asks for Node's "module" only on a server, but the bundler looks for it everywhere.
  turbopack: { resolveAlias: { module: { browser: './src/site/empty.ts' } } },
  headers: async () => [{
    source: '/(.*)',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ],
  }],
};
export default nextConfig;
