import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Generates a 256-bit session token, hex-encoded (64 characters).
 * This raw value goes to the browser and is NEVER stored.
 */
export function generateSessionToken(): string {
  return randomBytes(32).toString("hex");
}

/**
 * SHA-256 of the raw token. This is what lives in Session.tokenHash.
 *
 * Why hash a session token at all, when it is already random?
 * If someone obtains a read-only copy of the database (a leaked backup,
 * a misconfigured replica, an SQL-injection read), raw tokens would let them
 * impersonate every logged-in user immediately. Hashes do not.
 *
 * Why SHA-256 and not Argon2id like passwords?
 * Argon2id is deliberately slow to defeat brute force against low-entropy
 * human passwords. A 256-bit random token has no brute-force surface, and
 * session validation happens on every request, so slowness would be a
 * denial-of-service. Fast hash + high entropy is the correct trade here.
 */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Constant-time comparison of two hex-encoded hashes. */
export function compareTokenHashes(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, "hex");
  const bufferB = Buffer.from(b, "hex");

  if (bufferA.length !== bufferB.length) {
    return false;
  }

  return timingSafeEqual(bufferA, bufferB);
}
