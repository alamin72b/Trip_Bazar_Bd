import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': projectRoot,
    },
  },

  test: {
    environment: 'node',
    globals: false,
    clearMocks: true,
    setupFiles: ['./tests/setup.ts'],
  },
});