import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { sendEmailOtp } from '@/lib/auth/send-email-otp';
import { resendOtpSchema } from '@/lib/validations/auth';

export async function POST(request: Request) {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid JSON request body.',
        },
        { status: 400 },
      );
    }

    const validation = resendOtpSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid email address.',
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const { challengeId } = validation.data;

    const challenge = await prisma.verificationChallenge.findUnique({
      where: { id: challengeId },
      select: {
        purpose: true,
        channel: true,
        customerId: true,
        consumedAt: true,
        invalidatedAt: true,
        customer: {
          select: {
            id: true,
            email: true,
            emailVerifiedAt: true,
            status: true,
          },
        },
      },
    });

    if (
      !challenge ||
      challenge.purpose !== 'EMAIL_VERIFICATION' ||
      challenge.channel !== 'EMAIL' ||
      !challenge.customerId ||
      challenge.consumedAt ||
      challenge.invalidatedAt ||
      !challenge.customer ||
      challenge.customer.emailVerifiedAt ||
      challenge.customer.status !== 'PENDING_VERIFICATION'
    ) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid or unavailable verification request.',
        },
        { status: 400 },
      );
    }

    const newChallenge = await sendEmailOtp({
      accountType: 'CUSTOMER',
      accountId: challenge.customer.id,
      email: challenge.customer.email,
    });

    return NextResponse.json({
      success: true,
      message: 'A new verification code has been sent.',
      data: {
        challengeId: newChallenge.challengeId,
        expiresAt: newChallenge.expiresAt,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'OTP_RATE_LIMITED') {
      return NextResponse.json(
        {
          success: false,
          message: 'Too many OTP requests. Please try again after 15 minutes.',
        },
        { status: 429 },
      );
    }
    console.error('Resend OTP error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Unable to process your request.',
      },
      { status: 500 },
    );
  }
}
