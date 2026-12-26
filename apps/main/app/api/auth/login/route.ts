import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

import { loginCustomer } from '@/lib/auth/login-customer';
import { createSession } from '@/lib/auth/session';
import { loginCustomerSchema } from '@/lib/validations/auth';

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

    const validation = loginCustomerSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid login information.',
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const result = await loginCustomer(validation.data);

    if (result.status === 'INVALID_CREDENTIALS') {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid email/phone number or password.',
        },
        { status: 401 },
      );
    }

    if (result.status === 'ACCOUNT_NOT_ACTIVE') {
      return NextResponse.json(
        {
          success: false,
          message: 'Please verify your email before logging in.',
        },
        { status: 403 },
      );
    }

    const session = await createSession({
      accountType: 'CUSTOMER',
      accountId: result.customer.id,
    });

    const cookieStore = await cookies();

    cookieStore.set('session', session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: session.expiresAt,
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Login successful.',
        data: {
          customer: result.customer,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error('Customer login error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Login failed. Please try again.',
      },
      { status: 500 },
    );
  }
}
