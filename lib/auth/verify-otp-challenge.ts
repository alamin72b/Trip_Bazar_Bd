
import { prisma } from '@/lib/prisma';
import { verifyOtpHash } from './otp';

type VerifyOtpChallengeInput = {
  challengeId: string;
  otp: string;
};

export async function verifyOtpChallenge(input: VerifyOtpChallengeInput) {
  // Find the OTP challenge.
  const challenge = await prisma.verificationChallenge.findUnique({
    where: {
      id: input.challengeId,
    },
    select: {
      id: true,
      customerId: true,
      staffId: true,
      purpose: true,
      channel: true,
      codeHash: true,
      expiresAt: true,
      consumedAt: true,
      invalidatedAt: true,
      attempts: true,
    },
  });

  // Check whether the challenge exists.
  if (!challenge) {
    return { status: 'NOT_FOUND' as const };
  }

  const now = new Date();

  // Check whether the OTP has already been used.
  if (challenge.consumedAt) {
    return { status: 'ALREADY_USED' as const };
  }

  // Check whether the OTP has been invalidated.
  if (challenge.invalidatedAt) {
    return { status: 'INVALIDATED' as const };
  }

  // Check expiration.
  if (challenge.expiresAt <= now) {
    return { status: 'EXPIRED' as const };
  }

  // Check the maximum number of attempts.
  if (challenge.attempts >= 5) {
    return { status: 'MAX_ATTEMPTS_REACHED' as const };
  }

  // Ensure exactly one account owns this challenge.
  const hasCustomer = challenge.customerId !== null;
  const hasStaff = challenge.staffId !== null;

  if (hasCustomer === hasStaff) {
    return { status: 'INVALID_CHALLENGE' as const };
  }

  // Compare the submitted OTP with the stored HMAC hash.
  const isCorrect = verifyOtpHash(input.otp, challenge.codeHash);

  if (!isCorrect) {
    // Atomically increase the attempt count.
    const result = await prisma.verificationChallenge.updateMany({
      where: {
        id: challenge.id,
        consumedAt: null,
        invalidatedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: 5 },
      },
      data: {
        attempts: { increment: 1 },
      },
    });

    if (result.count !== 1) {
      return { status: 'NO_LONGER_VALID' as const };
    }

    return { status: 'INVALID_OTP' as const };
  }

  // Consume the OTP and update the account atomically.
  const result = await prisma.$transaction(async (tx) => {
    // First, consume the OTP.
    const consumed = await tx.verificationChallenge.updateMany({
      where: {
        id: challenge.id,
        consumedAt: null,
        invalidatedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: 5 },
      },
      data: {
        consumedAt: now,
      },
    });

    // If another request already used or invalidated it,
    // do not continue.
    if (consumed.count !== 1) {
      return { status: 'NO_LONGER_VALID' as const };
    }

    // Password-reset OTPs do not verify contact information.
    if (challenge.purpose !== 'PASSWORD_RESET') {
      if (hasCustomer) {
        const customer = await tx.customer.findUnique({
          where: {
            id: challenge.customerId!,
          },
        });

        if (
          !customer ||
          !['PENDING_VERIFICATION', 'ACTIVE'].includes(customer.status)
        ) {
          throw new Error('CUSTOMER_NOT_ELIGIBLE');
        }

        const emailVerified =
          !customer.email ||
          challenge.channel === 'EMAIL' ||
          customer.emailVerifiedAt !== null;

        const phoneVerified =
          !customer.phone ||
          challenge.channel === 'SMS' ||
          customer.phoneVerifiedAt !== null;

        await tx.customer.update({
          where: {
            id: customer.id,
          },
          data: {
            ...(challenge.channel === 'EMAIL'
              ? { emailVerifiedAt: now }
              : { phoneVerifiedAt: now }),

            status: emailVerified && phoneVerified ? 'ACTIVE' : customer.status,
          },
        });
      } else {
        const staff = await tx.staff.findUnique({
          where: {
            id: challenge.staffId!,
          },
        });

        if (!staff || !['INVITED', 'ACTIVE'].includes(staff.status)) {
          throw new Error('STAFF_NOT_ELIGIBLE');
        }

        await tx.staff.update({
          where: {
            id: staff.id,
          },
          data: {
            ...(challenge.channel === 'EMAIL'
              ? { emailVerifiedAt: now }
              : { phoneVerifiedAt: now }),
          },
        });
      }
    }

    return { status: 'VERIFIED' as const };
  });

  // Return the result.
  if (result.status !== 'VERIFIED') {
    return result;
  }

  return {
    status: 'VERIFIED' as const,
    purpose: challenge.purpose,
    channel: challenge.channel,
    accountType: hasCustomer ? ('CUSTOMER' as const) : ('STAFF' as const),
    accountId: challenge.customerId ?? challenge.staffId!,
  };
}
