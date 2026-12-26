import { NextResponse } from 'next/server';

import { verifyOtpChallenge } from '@/lib/auth/verify-otp-challenge';
import { verifyOtpSchema } from '@/lib/validations/auth';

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

    const validation = verifyOtpSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid OTP information.',
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const result = await verifyOtpChallenge(validation.data);

    if (result.status !== 'VERIFIED') {
      return NextResponse.json(
        {
          success: false,
          message: result.status,
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'OTP verified successfully.',
        data: {
          purpose: result.purpose,
          channel: result.channel,
          accountType: result.accountType,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error('OTP verification error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'OTP verification failed.',
      },
      { status: 500 },
    );
  }
}
