import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

import { verifySession } from '@/lib/auth/verify-session';

export async function GET() {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('session')?.value;

        if (!token) {
            return NextResponse.json(
                {
                    success: false,
                    message: 'Not authenticated.',
                },
                { status: 401 }
            );
        }

        const result = await verifySession(token);

        if (result.status !== 'VALID') {
            return NextResponse.json(
                {
                    success: false,
                    message: 'Session is invalid or expired.',
                },
                { status: 401 }
            );
        }

        if (result.accountType !== 'CUSTOMER') {
            return NextResponse.json(
                {
                    success: false,
                    message: 'Customer access only.',
                },
                { status: 403 }
            );
        }

        return NextResponse.json({
            success: true,
            customer: result.account,
        });
    } catch (error) {
        console.error('Authentication check error:', error);

        return NextResponse.json(
            {
                success: false,
                message: 'Unable to verify authentication.',
            },
            { status: 500 }
        );
    }
}