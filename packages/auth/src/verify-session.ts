import { prisma } from "@trip-bazar/database";

import { hashSessionToken } from "./token";

export type SessionAccount = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
};

export type VerifySessionResult =
  | { status: "INVALID_SESSION" }
  | { status: "SESSION_EXPIRED" }
  | { status: "ACCOUNT_NOT_ACTIVE" }
  | {
      status: "VALID";
      accountType: "CUSTOMER";
      sessionId: string;
      account: SessionAccount;
    }
  | {
      status: "VALID";
      accountType: "STAFF";
      sessionId: string;
      account: SessionAccount;
    };

export async function verifySession(
  token: string,
): Promise<VerifySessionResult> {
  if (!token) {
    return { status: "INVALID_SESSION" };
  }

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: {
      id: true,
      expiresAt: true,
      customer: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          status: true,
        },
      },
      staff: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          status: true,
        },
      },
    },
  });

  if (!session) {
    return { status: "INVALID_SESSION" };
  }

  if (session.expiresAt <= new Date()) {
    await prisma.session.delete({ where: { id: session.id } });
    return { status: "SESSION_EXPIRED" };
  }

  if (session.customer) {
    if (session.customer.status !== "ACTIVE") {
      return { status: "ACCOUNT_NOT_ACTIVE" };
    }

    return {
      status: "VALID",
      accountType: "CUSTOMER",
      sessionId: session.id,
      account: {
        id: session.customer.id,
        fullName: session.customer.fullName,
        email: session.customer.email,
        phone: session.customer.phone,
      },
    };
  }

  if (session.staff) {
    if (session.staff.status !== "ACTIVE") {
      return { status: "ACCOUNT_NOT_ACTIVE" };
    }

    return {
      status: "VALID",
      accountType: "STAFF",
      sessionId: session.id,
      account: {
        id: session.staff.id,
        fullName: session.staff.fullName,
        email: session.staff.email,
        phone: session.staff.phone,
      },
    };
  }

  return { status: "INVALID_SESSION" };
}
