import { NextResponse } from 'next/server';
import { registerCustomer } from '@/lib/auth/register-customer';

export async function POST(request: Request) {
    try {
        const body = await request.json();

        const result = await registerCustomer({
            fullName: body.fullName,
            email: body.email,
            phone: body.phone,
            password: body.password,
        });

        return NextResponse.json(
            {
                success: true,
                message: 'Registration successful',
                data: result,
            },
            { status: 201 }
        );
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.includes('Unique constraint')
        ) {
            return NextResponse.json(
                {
                    success: false,
                    message: 'Email or phone number is already registered.',
                },
                { status: 409 }
            );
        }

        console.error('Customer registration error:', error);

        return NextResponse.json(
            {
                success: false,
                message: 'Registration failed. Please try again.',
            },
            { status: 500 }
        );
    }
}