import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

import { loginCustomer } from '@/lib/auth/login-customer';
import { createSession } from '@/lib/auth/session';

export async function POST(request: Request) {
    try {
        const body = await request.json();

        const result = await loginCustomer({
            identifier: body.identifier ?? '',
            password: body.password ?? '',
        });

        if (result.status !== 'SUCCESS') {
            return NextResponse.json(
                {
                    success: false,
                    message: result.status === 'ACCOUNT_NOT_ACTIVE'
                        ? 'Your account is not active.'
                        : 'Invalid email/phone or password.',
                },
                { status: 401 }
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

        return NextResponse.json({
            success: true,
            message: 'Login successful.',
            customer: result.customer,
        });
    } catch (error) {
        console.error('Customer login error:', error);

        return NextResponse.json(
            {
                success: false,
                message: 'Login failed. Please try again.',
            },
            { status: 500 }
        );
    }
}