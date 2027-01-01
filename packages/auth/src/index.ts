export {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_DAYS,
  SESSION_DURATION_MS,
  sessionCookieOptions,
} from "./constants";

export {
  generateSessionToken,
  hashSessionToken,
  compareTokenHashes,
} from "./token";

export {
  createSession,
  deleteSession,
  deleteAllSessionsForAccount,
  pruneExpiredSessions,
} from "./session";
export type {
  AccountType,
  CreateSessionInput,
  CreateSessionResult,
} from "./session";

export { verifySession } from "./verify-session";
export type { SessionAccount, VerifySessionResult } from "./verify-session";

export { verifyStaffSession } from "./verify-staff-session";
export type { VerifyStaffSessionResult } from "./verify-staff-session";

export {
  authorizeStaff,
  requirePermission,
  requireAnyPermission,
  resolveStaffContext,
  getStaffPermissionCodes,
} from "./permissions";
export type { AuthorizationResult, AuthorizedStaff } from "./permissions";
