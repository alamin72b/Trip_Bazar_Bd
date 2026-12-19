import { prisma } from '@/lib/prisma';
import { generateOtp, hashOtp, verifyOtpHash } from './otp';

type AccountType = 'CUSTOMER' | 'STAFF';

type OtpPurpose =
  | 'EMAIL_VERIFICATION'
  | 'PHONE_VERIFICATION'
  | 'PASSWORD_RESET';

type OtpChannel = 'EMAIL' | 'SMS';

type CreateOtpChallengeInput = {
  accountType: AccountType;
  accountId: string;
  purpose: OtpPurpose;
  channel: OtpChannel;
};

type VerifyOtpChallengeInput = {
  accountType: AccountType;
  accountId: string;
  challengeId: string;
  purpose: OtpPurpose;
  channel: OtpChannel;
  otp: string;
};

export async function createOtpChallenge(input: CreateOtpChallengeInput) {
  // Validate the purpose and delivery channel.
  if (input.purpose === 'EMAIL_VERIFICATION' && input.channel !== 'EMAIL') {
    throw new Error('Email verification must use the EMAIL channel');
  }

  if (input.purpose === 'PHONE_VERIFICATION' && input.channel !== 'SMS') {
    throw new Error('Phone verification must use the SMS channel');
  }

  // Generate and hash the OTP.
  const otp = generateOtp();
  const codeHash = hashOtp(otp);

  // Set the expiration time to 10 minutes.
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  // Identify this account's specific OTP workflow.
  const lockKey = [
    input.accountType,
    input.accountId,
    input.purpose,
    input.channel,
  ].join(':');

  const result = await prisma.$transaction(async (tx) => {
    // Prevent simultaneous requests from creating
    // multiple valid challenges for the same workflow.
    await tx.$queryRaw`
      SELECT 1::int AS locked
      FROM (
        SELECT pg_advisory_xact_lock(
          hashtextextended(${lockKey}, 0)
        )
      ) AS lock_result
    `;

    const now = new Date();

    // Limit OTP requests to 3 within 15 minutes.
    const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);

    const recentRequests = await tx.verificationChallenge.count({
      where: {
        ...(input.accountType === 'CUSTOMER'
          ? { customerId: input.accountId }
          : { staffId: input.accountId }),
        purpose: input.purpose,
        channel: input.channel,
        createdAt: {
          gte: fifteenMinutesAgo,
        },
      },
    });

    if (recentRequests >= 3) {
      throw new Error('OTP_RATE_LIMITED');
    }

    // Invalidate previous unused challenges.
    if (input.accountType === 'CUSTOMER') {
      await tx.verificationChallenge.updateMany({
        where: {
          customerId: input.accountId,
          purpose: input.purpose,
          channel: input.channel,
          consumedAt: null,
          invalidatedAt: null,
        },
        data: {
          invalidatedAt: now,
        },
      });
    } else {
      await tx.verificationChallenge.updateMany({
        where: {
          staffId: input.accountId,
          purpose: input.purpose,
          channel: input.channel,
          consumedAt: null,
          invalidatedAt: null,
        },
        data: {
          invalidatedAt: now,
        },
      });
    }

    // Create the new challenge.
    const challenge = await tx.verificationChallenge.create({
      data: {
        ...(input.accountType === 'CUSTOMER'
          ? { customerId: input.accountId }
          : { staffId: input.accountId }),
        purpose: input.purpose,
        channel: input.channel,
        codeHash,
        expiresAt,
      },
    });

    return challenge;
  });

  // Return the original OTP only to the server-side caller.
  return {
    challengeId: result.id,
    otp,
    expiresAt: result.expiresAt,
  };
}

export async function verifyOtpChallenge(
  input: VerifyOtpChallengeInput,
): Promise<boolean> {
  const now = new Date();

  // 1. Find the matching active challenge.
  const challenge = await prisma.verificationChallenge.findFirst({
    where: {
      id: input.challengeId,
      ...(input.accountType === 'CUSTOMER'
        ? { customerId: input.accountId }
        : { staffId: input.accountId }),
      purpose: input.purpose,
      channel: input.channel,
      consumedAt: null,
      invalidatedAt: null,
      attempts: {
        lt: 5,
      },
      expiresAt: {
        gt: now,
      },
    },
  });

  // 2. Reject if no valid challenge exists.
  if (!challenge) {
    return false;
  }

  // 3. Compare the submitted OTP with the stored hash.
  const isCorrect = verifyOtpHash(input.otp, challenge.codeHash);

  if (!isCorrect) {
    await prisma.verificationChallenge.updateMany({
      where: {
        id: challenge.id,
        consumedAt: null,
        invalidatedAt: null,
        expiresAt: {
          gt: new Date(),
        },
        attempts: {
          lt: 5,
        },
      },
      data: {
        attempts: {
          increment: 1,
        },
      },
    });

    return false;
  }

  // 4. Consume the OTP atomically.
  const result = await prisma.verificationChallenge.updateMany({
    where: {
      id: challenge.id,
      ...(input.accountType === 'CUSTOMER'
        ? { customerId: input.accountId }
        : { staffId: input.accountId }),
      purpose: input.purpose,
      channel: input.channel,
      consumedAt: null,
      invalidatedAt: null,
      expiresAt: {
        gt: now,
      },
    },
    data: {
      consumedAt: now,
    },
  });

  // 5. Only one request can successfully consume the OTP.
  return result.count === 1;
}
