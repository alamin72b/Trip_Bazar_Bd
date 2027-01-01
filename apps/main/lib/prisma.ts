/**
 * Compatibility re-export.
 *
 * The Prisma client now lives in @trip-bazar/database so that the main app and
 * the editorial app share one schema, one generated client, and one connection pool.
 *
 * Existing imports of "@/lib/prisma" keep working unchanged. New code in this app
 * may import from "@trip-bazar/database" directly.
 */
export { prisma, Prisma } from "@trip-bazar/database";
