import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'packages/database/prisma/schema.prisma',
  migrations: {
    path: 'packages/database/prisma/migrations',
  },
  // Deliberately NO seed entry: tests seed what they need themselves.
  datasource: {
    url: env('TEST_DIRECT_URL'),
  },
});
