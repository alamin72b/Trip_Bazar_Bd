import { prisma } from '@/lib/prisma';
import { hashPassword } from './password';
import { sendEmailOtp } from './send-email-otp';

type RegisterCustomerInput = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export async function registerCustomer(input: RegisterCustomerInput) {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();

  if (!fullName) throw new Error('Full name is required');
  if (!email) throw new Error('Email is required');
  if (!phone) throw new Error('Phone number is required');
  if (!input.password) throw new Error('Password is required');

  const existingCustomer = await prisma.customer.findUnique({
    where: { email },
  });

  // Do not allow an already registered account to register again.
  if (existingCustomer && existingCustomer.status !== 'PENDING_VERIFICATION') {
    throw new Error('CUSTOMER_ACCOUNT_ALREADY_EXISTS');
  }

  const passwordHash = await hashPassword(input.password);

  // Update an existing pending account or create a new one.
  const customer = existingCustomer
    ? await prisma.customer.update({
        where: { id: existingCustomer.id },
        data: {
          fullName,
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
      })
    : await prisma.customer.create({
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

  // Send a fresh OTP.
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
