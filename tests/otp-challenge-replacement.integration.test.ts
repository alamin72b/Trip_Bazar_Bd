
import { afterEach, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';

import { prisma } from '@/lib/prisma';
import { createOtpChallenge } from '@/lib/auth/otp-challenge';

describe('OTP challenge replacement integration', () => {
  let customerId: string | undefined;

  afterEach(async () => {
    if (customerId) {
      await prisma.customer.deleteMany({
        where: { id: customerId },
      });

      customerId = undefined;
    }
  });

  it('should invalidate the previous unused challenge when creating a new one', async () => {
    // 1. Create a test customer.
    const uniqueId = randomUUID();

    const customer = await prisma.customer.create({
      data: {
        fullName: 'OTP Replacement Test Customer',
        email: `otp-replacement-${uniqueId}@example.com`,
        phone: `+8801${uniqueId.replace(/\D/g, '').slice(0, 9)}`,
        passwordHash: 'test-only-password-hash',
      },
    });

    customerId = customer.id;

    // 2. Create the first OTP challenge.
    const firstChallenge = await createOtpChallenge({
      accountType: 'CUSTOMER',
      accountId: customer.id,
      purpose: 'EMAIL_VERIFICATION',
      channel: 'EMAIL',
    });

    // 3. Create a second challenge for the same workflow.
    const secondChallenge = await createOtpChallenge({
      accountType: 'CUSTOMER',
      accountId: customer.id,
      purpose: 'EMAIL_VERIFICATION',
      channel: 'EMAIL',
    });

    // 4. Confirm that two different challenges were created.
    expect(secondChallenge.challengeId).not.toBe(
      firstChallenge.challengeId,
    );

    // 5. Retrieve both challenges from PostgreSQL.
    const savedFirstChallenge =
      await prisma.verificationChallenge.findUnique({
        where: { id: firstChallenge.challengeId },
      });

    const savedSecondChallenge =
      await prisma.verificationChallenge.findUnique({
        where: { id: secondChallenge.challengeId },
      });

    // 6. Confirm that both records exist.
    expect(savedFirstChallenge).not.toBeNull();
    expect(savedSecondChallenge).not.toBeNull();

    if (!savedFirstChallenge || !savedSecondChallenge) {
      throw new Error('One or both OTP challenges were not found');
    }

    // 7. The first challenge must be invalidated.
    expect(savedFirstChallenge.invalidatedAt).not.toBeNull();

    // 8. The second challenge must remain active.
    expect(savedSecondChallenge.invalidatedAt).toBeNull();
    expect(savedSecondChallenge.consumedAt).toBeNull();

    // 9. Both challenges must belong to the same customer.
    expect(savedFirstChallenge.customerId).toBe(customer.id);
    expect(savedSecondChallenge.customerId).toBe(customer.id);
  }, 15000);
});
