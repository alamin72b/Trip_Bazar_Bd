import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { sendEmailOtp } from '@/lib/auth/send-email-otp';
import { resendOtpSchema } from '@/lib/validations/auth';

const successResponse = {
  success: true,
  message: 'If the account needs verification, a new OTP will be sent.',
};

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

    const { email } = validation.data;

    const customer = await prisma.customer.findUnique({
      where: { email },
      select: {
        id: true,
        emailVerifiedAt: true,
        status: true,
      },
    });

    if (
      !customer ||
      customer.emailVerifiedAt ||
      customer.status !== 'PENDING_VERIFICATION'
    ) {
      return NextResponse.json(successResponse);
    }

    await sendEmailOtp({
      accountType: 'CUSTOMER',
      accountId: customer.id,
      email,
    });

    return NextResponse.json(successResponse);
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
