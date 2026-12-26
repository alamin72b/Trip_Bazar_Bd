
import { verifySession } from './verify-session';

export async function verifyStaffSession(token: string) {
  const result = await verifySession(token);

  if (result.status !== 'VALID') {
    return result;
  }

  if (result.accountType !== 'STAFF') {
    return { status: 'INVALID_SESSION' as const };
  }

  return result;
}
