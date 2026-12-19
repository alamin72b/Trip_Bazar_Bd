import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

import { deleteSession } from '@/lib/auth/delete-session';

export async function POST() {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;

        if (token) {
            await deleteSession(token);
        }

        cookieStore.delete('session');

        return NextResponse.json({
            success: true,
            message: 'Logged out successfully.',
        });
    } catch (error) {
        console.error('Logout error:', error);

        return NextResponse.json(
            {
                success: false,
                message: 'Logout failed. Please try again.',
            },
            { status: 500 }
        );
    }
}