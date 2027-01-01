import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

import { SESSION_COOKIE_NAME } from '@trip-bazar/auth';
import { prisma } from '@/lib/prisma';
import { verifySession } from '@/lib/auth/verify-session';
import { updateCustomerProfileSchema } from '@/lib/validations/auth';

export async function PATCH(request: Request) {
  try {
    // 1. Get the customer's session cookie.
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated.' },
        { status: 401 },
      );
    }

    // 2. Verify the session.
    const session = await verifySession(token);

    if (session.status !== 'VALID') {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired session.' },
        { status: 401 },
      );
    }

    if (session.accountType !== 'CUSTOMER') {
      return NextResponse.json(
        { success: false, message: 'Customer access required.' },
        { status: 403 },
      );
    }

    // 3. Read and validate the submitted data.
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid request body.' },
        { status: 400 },
      );
    }

    const validation = updateCustomerProfileSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: 'Please check your information.',
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    // 4. Update only the customer's full name.
    const customer = await prisma.customer.update({
      where: { id: session.account.id },
      data: {
        fullName: validation.data.fullName,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully.',
      customer,
    });
  } catch (error) {
    console.error('Customer profile update error:', error);

    return NextResponse.json(
      { success: false, message: 'Something went wrong.' },
      { status: 500 },
    );
  }
}
