import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const resolvePath = (relative: string) =>
  fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // Existing alias used by apps/main and the current test files.
      '@': resolvePath('./apps/main/'),

      // Workspace packages, resolved straight to source.
      // Longest specifier first: Vite matches aliases in order.
      '@trip-bazar/database/enums': resolvePath(
        './packages/database/generated/prisma/enums.ts',
      ),
      '@trip-bazar/database/client': resolvePath(
        './packages/database/generated/prisma/client.ts',
      ),
      '@trip-bazar/database': resolvePath('./packages/database/src/index.ts'),
      '@trip-bazar/auth': resolvePath('./packages/auth/src/index.ts'),
      '@trip-bazar/editorial-core': resolvePath(
        './packages/editorial-core/src/index.ts',
      ),
    },
  },

  test: {
    environment: 'node',
    globals: false,
    clearMocks: true,
    setupFiles: ['./tests/setup.ts'],

    // Integration tests share one Neon database. Running files in parallel
    // causes them to delete each other's fixtures. Keep it serial.
    fileParallelism: false,

    // Neon cold starts can exceed Vitest's 5s default.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
