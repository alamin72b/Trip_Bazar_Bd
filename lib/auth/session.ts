import {
    createHash,
    randomBytes,
} from 'node:crypto';

import { prisma } from '@/lib/prisma';

const SESSION_DURATION_DAYS = 7;

function generateSessionToken(): string {
    return randomBytes(32).toString('hex');
}

function hashSessionToken(token: string): string {
    return createHash('sha256')
        .update(token)
        .digest('hex');
}

type CreateSessionInput =
    | {
        accountType: 'CUSTOMER';
        accountId: string;
    }
    | {
        accountType: 'STAFF';
        accountId: string;
    };

export async function createSession(input: CreateSessionInput) {
    const token = generateSessionToken();
    const tokenHash = hashSessionToken(token);

    const expiresAt = new Date(
        Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000
    );

    if (input.accountType === 'CUSTOMER') {
        await prisma.session.create({
            data: {
                tokenHash,
                customerId: input.accountId,
                expiresAt,
            },
        });
    } else {
        await prisma.session.create({
            data: {
                tokenHash,
                staffId: input.accountId,
                expiresAt,
            },
        });
    }

    return {
        token,
        expiresAt,
    };
}