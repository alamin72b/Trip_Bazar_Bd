import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendEmailOtp } from '@/lib/auth/send-email-otp';

export async function POST(request: Request) {
    try {
        const body = await request.json();

        const email =
            typeof body.email === 'string'
                ? body.email.trim().toLowerCase()
                : '';

        if (!email) {
            return NextResponse.json(
                { success: false, message: 'Email is required.' },
                { status: 400 }
            );
        }

        const customer = await prisma.customer.findUnique({
            where: { email },
            select: {
                id: true,
                email: true,
                emailVerifiedAt: true,
                status: true,
            },
        });

        // Use the same response whether the account exists or not.
        if (
            !customer ||
            customer.emailVerifiedAt ||
            customer.status !== 'PENDING_VERIFICATION'
        ) {
            return NextResponse.json({
                success: true,
                message: 'If the account needs verification, a new OTP will be sent.',
            });
        }

        await sendEmailOtp({
            accountType: 'CUSTOMER',
            accountId: customer.id,
            email,
        });

        return NextResponse.json({
            success: true,
            message: 'If the account needs verification, a new OTP will be sent.',
        });
    } catch (error) {
        console.error('Resend OTP error:', error);

        return NextResponse.json(
            { success: false, message: 'Unable to process your request.' },
            { status: 500 }
        );
    }
}