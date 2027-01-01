// ---------------------------------------------------------------------------
// The single entry point for database access across the monorepo.
// Nothing outside this package should import from `generated/prisma` directly.
// ---------------------------------------------------------------------------

export { prisma } from "./client";

// Re-export the generated namespace so callers can type raw inputs,
// e.g. `Prisma.InputJsonValue` when writing a Publication's `content` column.
export { Prisma, PrismaClient } from "../generated/prisma/client";

// Model row types.
export type {
  Customer,
  Staff,
  Role,
  permission,
  RolePermission,
  StaffRole,
  Session,
  VerificationChallenge,
  Publication,
  PublicationCategory,
} from "../generated/prisma/client";

// Enums are values at runtime, so they are exported, not `export type`.
export {
  CustomerStatus,
  StaffStatus,
  VerificationPurpose,
  VerificationChannel,
  PublicationStatus,
  PublicationTemplate,
} from "../generated/prisma/enums";
