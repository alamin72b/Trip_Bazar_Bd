import { createOtpChallenge } from './otp-challenge';
import { sendOtpEmail } from '@/lib/email/resend';

type SendEmailOtpInput = {
  accountType: 'CUSTOMER' | 'STAFF';
  accountId: string;
  email: string;
};

export async function sendEmailOtp(input: SendEmailOtpInput) {
  // 1. Generate and save the OTP challenge.
  const challenge = await createOtpChallenge({
    accountType: input.accountType,
    accountId: input.accountId,
    purpose: 'EMAIL_VERIFICATION',
    channel: 'EMAIL',
  });

  // 2. Send the OTP to the customer's email.
  await sendOtpEmail(input.email, challenge.otp);

  // 3. Return only information needed by the caller.
  return {
    challengeId: challenge.challengeId,
    expiresAt: challenge.expiresAt,
  };
}
