import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

import { loginStaff } from '@/lib/auth/login-staff';
import { createSession } from '@/lib/auth/session';
import { loginStaffSchema } from '@/lib/validations/auth';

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

    const validation = loginStaffSchema.safeParse(body);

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

    const result = await loginStaff(validation.data);

    if (result.status === 'INVALID_CREDENTIALS') {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid email address or password.',
        },
        { status: 401 },
      );
    }

    if (result.status === 'ACCOUNT_NOT_ACTIVE') {
      return NextResponse.json(
        {
          success: false,
          message: 'Your staff account is not active.',
        },
        { status: 403 },
      );
    }

    const session = await createSession({
      accountType: 'STAFF',
      accountId: result.staff.id,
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
        message: 'Staff login successful.',
        data: {
          staff: result.staff,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error('Staff login error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Login failed. Please try again.',
      },
      { status: 500 },
    );
  }
}
