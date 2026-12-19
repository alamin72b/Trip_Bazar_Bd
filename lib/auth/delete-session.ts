import { createHash } from 'node:crypto';
import { prisma } from '@/lib/prisma';

export async function deleteSession(token: string) {
    if (!token) {
        return;
    }

    const tokenHash = createHash('sha256')
        .update(token)
        .digest('hex');

    await prisma.session.deleteMany({
        where: {
            tokenHash,
        },
    });
}