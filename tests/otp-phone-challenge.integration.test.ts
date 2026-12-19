import { afterEach, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';

import { prisma } from '@/lib/prisma';

import { createOtpChallenge } from '@/lib/auth/otp-challenge';
import { verifyOtpHash } from '@/lib/auth/otp';

describe('Phone OTP challenge integration', () => {
  let customerId: string | undefined;

  afterEach(async () => {
    if (customerId) {
      await prisma.customer.deleteMany({
        where: { id: customerId },
      });

      customerId = undefined;
    }
  });

  it('should create and save a phone verification OTP challenge using SMS', async () => {
    // 1. Create a test customer.
    const uniqueId = randomUUID();

    const customer = await prisma.customer.create({
      data: {
        fullName: 'Phone OTP Test Customer',
        email: `phone-otp-${uniqueId}@example.com`,
        phone: `+8801${uniqueId.replace(/\D/g, '').slice(0, 9)}`,
        passwordHash: 'test-only-password-hash',
      },
    });

    customerId = customer.id;

    // 2. Create a phone verification challenge.
    const result = await createOtpChallenge({
      accountType: 'CUSTOMER',
      accountId: customer.id,
      purpose: 'PHONE_VERIFICATION',
      channel: 'SMS',
    });

    // 3. Retrieve the challenge from PostgreSQL.
    const savedChallenge =
      await prisma.verificationChallenge.findUnique({
        where: { id: result.challengeId },
      });

    // 4. Check the database record.
    expect(savedChallenge).not.toBeNull();

    if (!savedChallenge) {
      throw new Error('OTP challenge was not found');
    }

    expect(savedChallenge.customerId).toBe(customer.id);
    expect(savedChallenge.purpose).toBe('PHONE_VERIFICATION');
    expect(savedChallenge.channel).toBe('SMS');

    // 5. Confirm that the OTP was stored as a hash.
    expect(savedChallenge.codeHash).not.toBe(result.otp);

    expect(
      verifyOtpHash(result.otp, savedChallenge.codeHash),
    ).toBe(true);

    // 6. Check the expiration time.
    expect(savedChallenge.expiresAt).toBeInstanceOf(Date);
    expect(savedChallenge.expiresAt.getTime()).toBeGreaterThan(Date.now());

    // 7. A newly created challenge should be active.
    expect(savedChallenge.consumedAt).toBeNull();
    expect(savedChallenge.invalidatedAt).toBeNull();
  });
});