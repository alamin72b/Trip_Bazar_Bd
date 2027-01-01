import { PrismaNeon } from "@prisma/adapter-neon";

import { PrismaClient } from "../generated/prisma/client";

/**
 * In development Next.js hot-reloads modules on every edit. Without a global cache
 * each reload would construct a new PrismaClient and open a new connection pool,
 * and Neon would start rejecting connections after a few dozen saves.
 *
 * In production the module is evaluated once, so the cache is never used.
 */
const globalForPrisma = globalThis as unknown as {
  __tripBazarPrisma?: PrismaClient;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not defined. " +
        "Check your .env file, or tests/setup.ts if this happened during a test run.",
    );
  }

  // The Neon adapter speaks Neon's serverless protocol over HTTP/WebSocket,
  // which is what lets Prisma 7 run without a native query engine binary.
  const adapter = new PrismaNeon({ connectionString });

  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["warn", "error"]
        : ["error"],
  });
}

export const prisma: PrismaClient =
  globalForPrisma.__tripBazarPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__tripBazarPrisma = prisma;
}
