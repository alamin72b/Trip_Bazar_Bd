import { createHash } from 'node:crypto';
import { prisma } from '@/lib/prisma';

function hashSessionToken(token: string): string {
    return createHash('sha256')
        .update(token)
        .digest('hex');
}

export async function verifySession(token: string) {
    if (!token) {
        return { status: 'INVALID_SESSION' as const };
    }

    const tokenHash = hashSessionToken(token);

    const session = await prisma.session.findUnique({
        where: { tokenHash },
        include: {
            customer: true,
            staff: true,
        },
    });

    if (!session) {
        return { status: 'INVALID_SESSION' as const };
    }

    if (session.expiresAt <= new Date()) {
        await prisma.session.delete({
            where: { id: session.id },
        });

        return { status: 'SESSION_EXPIRED' as const };
    }

    if (session.customer) {
        if (session.customer.status !== 'ACTIVE') {
            return { status: 'ACCOUNT_NOT_ACTIVE' as const };
        }

        return {
            status: 'VALID' as const,
            accountType: 'CUSTOMER' as const,
            account: {
                id: session.customer.id,
                fullName: session.customer.fullName,
                email: session.customer.email,
                phone: session.customer.phone,
            },
        };
    }

    if (session.staff) {
        if (session.staff.status !== 'ACTIVE') {
            return { status: 'ACCOUNT_NOT_ACTIVE' as const };
        }

        return {
            status: 'VALID' as const,
            accountType: 'STAFF' as const,
            account: {
                id: session.staff.id,
                fullName: session.staff.fullName,
                email: session.staff.email,
                phone: session.staff.phone,
            },
        };
    }

    return { status: 'INVALID_SESSION' as const };
}