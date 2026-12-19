import { prisma } from '@/lib/prisma';
import { hashPassword } from './password';
import { sendEmailOtp } from './send-email-otp';

type RegisterCustomerInput = {
    fullName: string;
    email?: string;
    phone?: string;
    password: string;
};

export async function registerCustomer(
    input: RegisterCustomerInput
) {
    const fullName = input.fullName.trim();
    const email = input.email?.trim().toLowerCase() || null;
    const phone = input.phone?.trim() || null;

    if (!fullName) {
        throw new Error('Full name is required');
    }

    if (!email && !phone) {
        throw new Error('Email or phone number is required');
    }

    if (!input.password) {
        throw new Error('Password is required');
    }

    const passwordHash = await hashPassword(input.password);

    const customer = await prisma.customer.create({
        data: {
            fullName,
            email,
            phone,
            passwordHash,
        },
        select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            status: true,
        },
    });

    if (email) {
        const otpChallenge = await sendEmailOtp({
            accountType: 'CUSTOMER',
            accountId: customer.id,
            email,
        });

        return {
            customer,
            verification: {
                channel: 'EMAIL',
                challengeId: otpChallenge.challengeId,
                expiresAt: otpChallenge.expiresAt,
            },
        };
    }

    return {
        customer,
        verification: null,
    };
}