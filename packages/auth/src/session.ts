import { prisma } from "@trip-bazar/database";

import { SESSION_DURATION_MS } from "./constants";
import { generateSessionToken, hashSessionToken } from "./token";

export type AccountType = "CUSTOMER" | "STAFF";

export type CreateSessionInput = {
  accountType: AccountType;
  accountId: string;
};

export type CreateSessionResult = {
  token: string;
  expiresAt: Date;
};

export async function createSession(
  input: CreateSessionInput,
): Promise<CreateSessionResult> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: {
      tokenHash,
      expiresAt,
      customerId: input.accountType === "CUSTOMER" ? input.accountId : null,
      staffId: input.accountType === "STAFF" ? input.accountId : null,
    },
  });

  return { token, expiresAt };
}

export async function deleteSession(token: string): Promise<void> {
  if (!token) {
    return;
  }

  await prisma.session.deleteMany({
    where: { tokenHash: hashSessionToken(token) },
  });
}

export async function deleteAllSessionsForAccount(
  input: CreateSessionInput,
): Promise<number> {
  const result = await prisma.session.deleteMany({
    where:
      input.accountType === "CUSTOMER"
        ? { customerId: input.accountId }
        : { staffId: input.accountId },
  });

  return result.count;
}

export async function pruneExpiredSessions(): Promise<number> {
  const result = await prisma.session.deleteMany({
    where: { expiresAt: { lte: new Date() } },
  });

  return result.count;
}
