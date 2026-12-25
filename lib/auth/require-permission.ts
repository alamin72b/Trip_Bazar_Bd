
import { prisma } from '@/lib/prisma';
import { verifyStaffSession } from './verify-staff-session';

export async function requirePermission(
  token: string,
  permissionCode: string,
) {
  // 1. Verify the staff session.
  const session = await verifyStaffSession(token);

  if (session.status !== 'VALID') {
    return session;
  }

  // 2. Retrieve the staff member's assigned permissions.
  const staff = await prisma.staff.findUnique({
    where: {
      id: session.account.id,
    },
    select: {
      status: true,
      roles: {
        select: {
          role: {
            select: {
              permissions: {
                select: {
                  permission: {
                    select: {
                      code: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  // 3. Reject missing or inactive staff accounts.
  if (!staff || staff.status !== 'ACTIVE') {
    return { status: 'ACCOUNT_NOT_ACTIVE' as const };
  }

  // 4. Check whether any assigned role grants this permission.
  const hasPermission = staff.roles.some((staffRole) =>
    staffRole.role.permissions.some(
      (rolePermission) =>
        rolePermission.permission.code === permissionCode,
    ),
  );

  if (!hasPermission) {
    return { status: 'FORBIDDEN' as const };
  }

  return {
    status: 'AUTHORIZED' as const,
    staffId: session.account.id,
    permissionCode,
  };
}
