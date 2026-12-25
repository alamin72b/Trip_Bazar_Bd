import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import { randomUUID } from 'node:crypto';

import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/auth/session';
import { requirePermission } from '@/lib/auth/require-permission';

describe('RBAC permission integration', () => {
  const createdStaffIds: string[] = [];
  const createdCustomerIds: string[] = [];

  async function createTestStaff(
    roleCode: string,
    status: 'ACTIVE' | 'SUSPENDED' = 'ACTIVE',
  ) {
    const uniqueId = randomUUID();

    const role = await prisma.role.findUnique({
      where: { code: roleCode },
    });

    if (!role) {
      throw new Error(`Required test role not found: ${roleCode}`);
    }

    const staff = await prisma.staff.create({
      data: {
        fullName: 'RBAC Test Staff',
        email: `rbac-${uniqueId}@example.com`,
        phone: `+8801${uniqueId.replace(/\D/g, '').slice(0, 9)}`,
        passwordHash: 'test-only-password-hash',
        suspendedReason: status === 'SUSPENDED' ? 'Test suspension' : '',
        status,
        roles: {
          create: {
            roleId: role.id,
          },
        },
      },
    });

    createdStaffIds.push(staff.id);

    const session = await createSession({
      accountType: 'STAFF',
      accountId: staff.id,
    });

    return session.token;
  }

  beforeEach(() => {
    createdStaffIds.length = 0;
    createdCustomerIds.length = 0;
  });

  afterEach(async () => {
    if (createdStaffIds.length > 0) {
      await prisma.staff.deleteMany({
        where: {
          id: { in: createdStaffIds },
        },
      });
    }

    if (createdCustomerIds.length > 0) {
      await prisma.customer.deleteMany({
        where: {
          id: { in: createdCustomerIds },
        },
      });
    }
  });

  it('should authorize Super Admin with staff.create', async () => {
    const token = await createTestStaff('SUPER_ADMIN');

    const result = await requirePermission(token, 'staff.create');

    expect(result.status).toBe('AUTHORIZED');
  });

  it('should forbid Staff from using staff.create', async () => {
    const token = await createTestStaff('STAFF');

    const result = await requirePermission(token, 'staff.create');

    expect(result.status).toBe('FORBIDDEN');
  });

  it('should forbid Content Manager from accessing customers.read', async () => {
    const token = await createTestStaff('CONTENT_MANAGER');

    const result = await requirePermission(token, 'customers.read');

    expect(result.status).toBe('FORBIDDEN');
  });

  it('should reject a customer session as an invalid staff session', async () => {
    const uniqueId = randomUUID();

    const customer = await prisma.customer.create({
      data: {
        fullName: 'RBAC Test Customer',
        email: `rbac-customer-${uniqueId}@example.com`,
        phone: `+8801${uniqueId.replace(/\D/g, '').slice(0, 9)}`,
        passwordHash: 'test-only-password-hash',
        status: 'ACTIVE',
      },
    });

    createdCustomerIds.push(customer.id);

    const session = await createSession({
      accountType: 'CUSTOMER',
      accountId: customer.id,
    });

    const result = await requirePermission(
      session.token,
      'customers.read',
    );

    expect(result.status).toBe('INVALID_SESSION');
  });

  it('should reject suspended staff accounts', async () => {
    const token = await createTestStaff('SUPER_ADMIN', 'SUSPENDED');

    const result = await requirePermission(token, 'staff.create');

    expect(result.status).toBe('ACCOUNT_NOT_ACTIVE');
  });

  it('should reject an invalid session token', async () => {
    const result = await requirePermission(
      'invalid-test-session-token',
      'staff.create',
    );

    expect(result.status).toBe('INVALID_SESSION');
  });
});
