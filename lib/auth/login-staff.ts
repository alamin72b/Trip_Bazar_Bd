import { prisma } from '@/lib/prisma';
import { verifyPassword } from './password';

type LoginStaffInput = {
  email: string;
  password: string;
};

export async function loginStaff(input: LoginStaffInput) {
  const email = input.email.trim().toLowerCase();

  if (!email || !input.password) {
    return { status: 'INVALID_CREDENTIALS' as const };
  }

  const staff = await prisma.staff.findUnique({
    where: { email },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      passwordHash: true,
      status: true,
    },
  });

  if (!staff || !staff.passwordHash) {
    return { status: 'INVALID_CREDENTIALS' as const };
  }

  const passwordIsValid = await verifyPassword(
    input.password,
    staff.passwordHash,
  );

  if (!passwordIsValid) {
    return { status: 'INVALID_CREDENTIALS' as const };
  }

  if (staff.status !== 'ACTIVE') {
    return { status: 'ACCOUNT_NOT_ACTIVE' as const };
  }

  return {
    status: 'SUCCESS' as const,
    staff: {
      id: staff.id,
      fullName: staff.fullName,
      email: staff.email,
      phone: staff.phone,
    },
  };
}