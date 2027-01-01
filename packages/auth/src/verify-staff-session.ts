import type { SessionAccount } from "./verify-session";
import { verifySession } from "./verify-session";

export type VerifyStaffSessionResult =
  | { status: "INVALID_SESSION" }
  | { status: "SESSION_EXPIRED" }
  | { status: "ACCOUNT_NOT_ACTIVE" }
  | {
      status: "VALID";
      accountType: "STAFF";
      sessionId: string;
      account: SessionAccount;
    };

export async function verifyStaffSession(
  token: string,
): Promise<VerifyStaffSessionResult> {
  const result = await verifySession(token);

  if (result.status !== "VALID") {
    return result;
  }

  if (result.accountType !== "STAFF") {
    return { status: "INVALID_SESSION" };
  }

  return result;
}
