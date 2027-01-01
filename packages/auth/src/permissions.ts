import { prisma } from "@trip-bazar/database";

import { verifyStaffSession } from "./verify-staff-session";
import type { SessionAccount } from "./verify-session";

export type AuthorizedStaff = {
  status: "AUTHORIZED";
  staffId: string;
  account: SessionAccount;
  permissions: string[];
  permissionCode: string;
};

export type AuthorizationResult =
  | AuthorizedStaff
  | { status: "INVALID_SESSION" }
  | { status: "SESSION_EXPIRED" }
  | { status: "ACCOUNT_NOT_ACTIVE" }
  | { status: "FORBIDDEN" };

export async function getStaffPermissionCodes(
  staffId: string,
): Promise<string[] | null> {
  const staff = await prisma.staff.findUnique({
    where: { id: staffId },
    select: {
      status: true,
      roles: {
        select: {
          role: {
            select: {
              permissions: {
                select: { permission: { select: { code: true } } },
              },
            },
          },
        },
      },
    },
  });

  if (!staff || staff.status !== "ACTIVE") {
    return null;
  }

  const codes = new Set<string>();

  for (const staffRole of staff.roles) {
    for (const rolePermission of staffRole.role.permissions) {
      codes.add(rolePermission.permission.code);
    }
  }

  return [...codes];
}

type AuthorizeOptions = {
  allOf?: readonly string[];
  anyOf?: readonly string[];
};

export async function authorizeStaff(
  token: string,
  options: AuthorizeOptions = {},
): Promise<AuthorizationResult> {
  const session = await verifyStaffSession(token);

  if (session.status !== "VALID") {
    return session;
  }

  const permissions = await getStaffPermissionCodes(session.account.id);

  if (permissions === null) {
    return { status: "ACCOUNT_NOT_ACTIVE" };
  }

  const held = new Set(permissions);

  if (options.allOf && !options.allOf.every((code) => held.has(code))) {
    return { status: "FORBIDDEN" };
  }

  if (options.anyOf && !options.anyOf.some((code) => held.has(code))) {
    return { status: "FORBIDDEN" };
  }

  return {
    status: "AUTHORIZED",
    staffId: session.account.id,
    account: session.account,
    permissions,
    permissionCode: options.allOf?.[0] ?? options.anyOf?.[0] ?? "",
  };
}

export async function requirePermission(
  token: string,
  permissionCode: string,
): Promise<AuthorizationResult> {
  return authorizeStaff(token, { allOf: [permissionCode] });
}

export async function requireAnyPermission(
  token: string,
  permissionCodes: readonly string[],
): Promise<AuthorizationResult> {
  return authorizeStaff(token, { anyOf: permissionCodes });
}

export async function resolveStaffContext(
  token: string,
): Promise<AuthorizationResult> {
  return authorizeStaff(token);
}
