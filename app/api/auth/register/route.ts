import { NextResponse } from 'next/server';
import { registerCustomer } from '@/lib/auth/register-customer';
import { registerCustomerSchema } from '@/lib/validations/auth';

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

    const validation = registerCustomerSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid registration information.',
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const result = await registerCustomer(validation.data);

    return NextResponse.json(
      {
        success: true,
        message: 'Registration successful',
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === 'CUSTOMER_ACCOUNT_ALREADY_EXISTS'
    ) {
      return NextResponse.json(
        {
          success: false,
          message: 'An account with this email already exists. Please log in.',
        },
        { status: 409 },
      );
    }
    if (error instanceof Error && error.message === 'OTP_RATE_LIMITED') {
      return NextResponse.json(
        {
          success: false,
          message: 'Too many OTP requests. Please try again after 15 minutes.',
        },
        { status: 429 },
      );
    }
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        {
          success: false,
          message: 'Email or phone number is already registered.',
        },
        { status: 409 },
      );
    }

    console.error('Customer registration error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Registration failed. Please try again.',
      },
      { status: 500 },
    );
  }
}
