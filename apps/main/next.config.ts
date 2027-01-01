import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  allowedDevOrigins: ['172.18.0.1', '10.22.71.184'],

  // Workspace packages ship raw TypeScript, so Next must compile them.
  transpilePackages: ['@trip-bazar/database'],
};

export default nextConfig;
