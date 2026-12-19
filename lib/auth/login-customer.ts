import { prisma } from '@/lib/prisma';
import { verifyPassword } from './password';

type LoginCustomerInput = {
    identifier: string;
    password: string;
};

export async function loginCustomer(input: LoginCustomerInput) {
    const identifier = input.identifier.trim().toLowerCase();

    if (!identifier || !input.password) {
        return { status: 'INVALID_CREDENTIALS' as const };
    }

    const customer = await prisma.customer.findFirst({
        where: {
            OR: [
                { email: identifier },
                { phone: identifier },
            ],
        },
        select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            passwordHash: true,
            status: true,
        },
    });

    if (!customer) {
        return { status: 'INVALID_CREDENTIALS' as const };
    }

    const passwordIsValid = await verifyPassword(
        input.password,
        customer.passwordHash
    );

    if (!passwordIsValid) {
        return { status: 'INVALID_CREDENTIALS' as const };
    }

    if (customer.status !== 'ACTIVE') {
        return { status: 'ACCOUNT_NOT_ACTIVE' as const };
    }

    return {
        status: 'SUCCESS' as const,
        customer: {
            id: customer.id,
            fullName: customer.fullName,
            email: customer.email,
            phone: customer.phone,
        },
    };
}