import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

import { SESSION_COOKIE_NAME } from '@trip-bazar/auth';
import { deleteSession } from '@/lib/auth/delete-session';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (token) {
      await deleteSession(token);
    }

    cookieStore.delete(SESSION_COOKIE_NAME);

    return NextResponse.json({
      success: true,
      message: 'Staff logged out successfully.',
    });
  } catch (error) {
    console.error('Staff logout error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Logout failed. Please try again.',
      },
      { status: 500 },
    );
  }
}
