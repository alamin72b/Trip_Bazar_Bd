import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import type { NextConfig } from 'next';

// Load the single repository-level environment file for this workspace app.
dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
});

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  allowedDevOrigins: ['172.18.0.1', '10.22.71.184'],

  // Workspace packages ship raw TypeScript, so Next must compile them.
  transpilePackages: ['@trip-bazar/database', '@trip-bazar/auth'],
};

export default nextConfig;
