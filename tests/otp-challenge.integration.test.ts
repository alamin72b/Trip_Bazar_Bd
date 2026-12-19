
import { afterEach, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';

import { prisma } from '@/lib/prisma';
import { createOtpChallenge } from '@/lib/auth/otp-challenge';
import { verifyOtpHash } from '@/lib/auth/otp';

describe('OTP challenge database integration', () => {
  let customerId: string | undefined;

  afterEach(async () => {
    if (customerId) {
      await prisma.customer.deleteMany({
        where: { id: customerId },
      });

      customerId = undefined;
    }
  });

  it('should create and save an OTP challenge in PostgreSQL', async () => {
    // 1. Create a test customer.
    const uniqueId = randomUUID();

    const customer = await prisma.customer.create({
      data: {
        fullName: 'OTP Test Customer',
        email: `otp-test-${uniqueId}@example.com`,
        phone: `+8801${uniqueId.replace(/\D/g, '').slice(0, 9)}`,
        passwordHash: 'test-only-password-hash',
      },
    });

    customerId = customer.id;

    // 2. Call the actual OTP challenge service.
    const result = await createOtpChallenge({
      accountType: 'CUSTOMER',
      accountId: customer.id,
      purpose: 'EMAIL_VERIFICATION',
      channel: 'EMAIL',
    });

    // 3. Retrieve the challenge from PostgreSQL.
    const savedChallenge = await prisma.verificationChallenge.findUnique({
      where: { id: result.challengeId },
    });

    // 4. Check the database record.
    expect(savedChallenge).not.toBeNull();

    if (!savedChallenge) {
      throw new Error('OTP challenge was not saved in the database');
    }

    expect(savedChallenge.customerId).toBe(customer.id);
    expect(savedChallenge.purpose).toBe('EMAIL_VERIFICATION');
    expect(savedChallenge.channel).toBe('EMAIL');

    // 5. Check that the OTP is stored as a hash.
    expect(savedChallenge.codeHash).not.toBe(result.otp);

    expect(verifyOtpHash(result.otp, savedChallenge.codeHash)).toBe(true);

    // 6. Check the expiry time.
    const currentTime = Date.now();

    expect(savedChallenge.expiresAt.getTime()).toBeGreaterThan(currentTime);

    expect(savedChallenge.expiresAt.getTime()).toBeLessThanOrEqual(
      currentTime + 11 * 60 * 1000,
    );

    // 7. Check the initial challenge state.
    expect(savedChallenge.attempts).toBe(0);
    expect(savedChallenge.consumedAt).toBeNull();
    expect(savedChallenge.invalidatedAt).toBeNull();
  });

  it('should create and save a phone verification OTP challenge using SMS', async () => {
    // 1. Create a test customer.
    const uniqueId = randomUUID();

    const customer = await prisma.customer.create({
      data: {
        fullName: 'OTP Phone Test Customer',
        email: `otp-phone-${uniqueId}@example.com`,
        phone: `+8801${uniqueId.replace(/\D/g, '').slice(0, 9)}`,
        passwordHash: 'test-only-password-hash',
      },
    });

    customerId = customer.id;

    // 2. Call the actual OTP challenge service.
    const result = await createOtpChallenge({
      accountType: 'CUSTOMER',
      accountId: customer.id,
      purpose: 'PHONE_VERIFICATION',
      channel: 'SMS',
    });

    // 3. Retrieve the challenge from PostgreSQL.
    const savedChallenge = await prisma.verificationChallenge.findUnique({
      where: { id: result.challengeId },
    });

    // 4. Check the database record.
    expect(savedChallenge).not.toBeNull();

    if (!savedChallenge) {
      throw new Error('Phone OTP challenge was not saved in the database');
    }

    expect(savedChallenge.customerId).toBe(customer.id);
    expect(savedChallenge.purpose).toBe('PHONE_VERIFICATION');
    expect(savedChallenge.channel).toBe('SMS');

    // 5. Check that the OTP is stored as a hash.
    expect(savedChallenge.codeHash).not.toBe(result.otp);

    expect(verifyOtpHash(result.otp, savedChallenge.codeHash)).toBe(true);

    // 6. Check the expiry time.
    const currentTime = Date.now();

    expect(savedChallenge.expiresAt.getTime()).toBeGreaterThan(currentTime);

    expect(savedChallenge.expiresAt.getTime()).toBeLessThanOrEqual(
      currentTime + 11 * 60 * 1000,
    );

    // 7. Check the initial challenge state.
    expect(savedChallenge.attempts).toBe(0);
    expect(savedChallenge.consumedAt).toBeNull();
    expect(savedChallenge.invalidatedAt).toBeNull();
  });
});
