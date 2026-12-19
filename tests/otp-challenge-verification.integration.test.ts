
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import { randomUUID } from 'node:crypto';

import { prisma } from '@/lib/prisma';

import { createOtpChallenge, verifyOtpChallenge } from '@/lib/auth/otp-challenge';

describe('OTP challenge verification integration', () => {
  let customerId: string | undefined;

  beforeEach(async () => {
    const uniqueId = randomUUID();

    const customer = await prisma.customer.create({
      data: {
        fullName: 'OTP Verification Test Customer',
        email: `otp-verification-${uniqueId}@example.com`,
        phone: `+8801${uniqueId.replace(/\D/g, '').slice(0, 9)}`,
        passwordHash: 'test-only-password-hash',
      },
    });

    customerId = customer.id;
  });

  afterEach(async () => {
    if (customerId) {
      await prisma.customer.deleteMany({
        where: { id: customerId },
      });

      customerId = undefined;
    }
  });

  it('should accept a correct OTP and consume the challenge', async () => {
    const challenge = await createOtpChallenge({
      accountType: 'CUSTOMER',
      accountId: customerId!,
      purpose: 'EMAIL_VERIFICATION',
      channel: 'EMAIL',
    });

    const result = await verifyOtpChallenge({
      accountType: 'CUSTOMER',
      accountId: customerId!,
      challengeId: challenge.challengeId,
      purpose: 'EMAIL_VERIFICATION',
      channel: 'EMAIL',
      otp: challenge.otp,
    });

    expect(result).toBe(true);

    const savedChallenge =
      await prisma.verificationChallenge.findUnique({
        where: { id: challenge.challengeId },
      });

    expect(savedChallenge?.consumedAt).not.toBeNull();
  });

  it('should reject an incorrect OTP and increment attempts', async () => {
    const challenge = await createOtpChallenge({
      accountType: 'CUSTOMER',
      accountId: customerId!,
      purpose: 'EMAIL_VERIFICATION',
      channel: 'EMAIL',
    });

    const result = await verifyOtpChallenge({
      accountType: 'CUSTOMER',
      accountId: customerId!,
      challengeId: challenge.challengeId,
      purpose: 'EMAIL_VERIFICATION',
      channel: 'EMAIL',
      otp: '000000',
    });

    expect(result).toBe(false);

    const savedChallenge =
      await prisma.verificationChallenge.findUnique({
        where: { id: challenge.challengeId },
      });

    expect(savedChallenge?.attempts).toBe(1);
    expect(savedChallenge?.consumedAt).toBeNull();
  });

  it('should reject the correct OTP after five incorrect attempts', async () => {
    const challenge = await createOtpChallenge({
      accountType: 'CUSTOMER',
      accountId: customerId!,
      purpose: 'EMAIL_VERIFICATION',
      channel: 'EMAIL',
    });

    // Submit five incorrect OTPs.
    for (let i = 0; i < 5; i++) {
      const result = await verifyOtpChallenge({
        accountType: 'CUSTOMER',
        accountId: customerId!,
        challengeId: challenge.challengeId,
        purpose: 'EMAIL_VERIFICATION',
        channel: 'EMAIL',
        otp: '000000',
      });

      expect(result).toBe(false);
    }

    // Now submit the actual correct OTP.
    const result = await verifyOtpChallenge({
      accountType: 'CUSTOMER',
      accountId: customerId!,
      challengeId: challenge.challengeId,
      purpose: 'EMAIL_VERIFICATION',
      channel: 'EMAIL',
      otp: challenge.otp,
    });

    expect(result).toBe(false);

    const savedChallenge =
      await prisma.verificationChallenge.findUnique({
        where: { id: challenge.challengeId },
      });

    expect(savedChallenge?.attempts).toBe(5);
    expect(savedChallenge?.consumedAt).toBeNull();
  });
});
