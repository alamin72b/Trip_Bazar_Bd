import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

import { prisma } from '../apps/main/lib/prisma';
import { hashPassword } from '../apps/main/lib/auth/password';

const SUPER_ADMIN_ROLE = 'SUPER_ADMIN';

// A fixed PostgreSQL transaction-level advisory lock.
const BOOTSTRAP_LOCK_ID = BigInt('7262412026');

function validateName(name: string): string {
  const value = name.trim();

  if (value.length < 2 || value.length > 150) {
    throw new Error('Name must contain between 2 and 150 characters.');
  }

  return value;
}

function validateEmail(email: string): string {
  const value = email.trim().toLowerCase();

  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw new Error('Please enter a valid email address.');
  }

  return value;
}

function validatePhone(phone: string): string {
  const value = phone.trim();

  if (!/^\+?[0-9]{7,16}$/.test(value)) {
    throw new Error(
      'Phone must contain 7–16 digits, with an optional leading +.',
    );
  }

  return value;
}

async function readHidden(prompt: string): Promise<string> {
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error('Hidden password input requires an interactive terminal.');
  }

  stdout.write(prompt);

  return new Promise((resolve, reject) => {
    let value = '';

    const restoreTerminal = () => {
      stdin.removeListener('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
    };

    const onData = (chunk: Buffer | string) => {
      const input = chunk.toString('utf8');

      for (const character of input) {
        if (character === '\u0003') {
          restoreTerminal();
          reject(new Error('Password input cancelled.'));
          return;
        }

        if (character === '\u0004') {
          restoreTerminal();
          reject(new Error('Password input cancelled.'));
          return;
        }

        if (character === '\r' || character === '\n') {
          restoreTerminal();
          resolve(value);
          return;
        }

        if (character === '\u007f' || character === '\b') {
          const characters = Array.from(value);

          if (characters.length > 0) {
            characters.pop();
            value = characters.join('');
            stdout.write('\b \b');
          }

          continue;
        }

        if (character >= ' ') {
          value += character;
          stdout.write('*');
        }
      }
    };

    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', onData);
  });
}

async function main() {
  console.log('\n=== Trip Bazar BD — Super Admin Bootstrap ===\n');

  // 1. Check that the required role exists.
  const role = await prisma.role.findUnique({
    where: {
      code: SUPER_ADMIN_ROLE,
    },
  });

  if (!role) {
    throw new Error('SUPER_ADMIN role not found. Run the database seed first.');
  }

  // 2. Collect account information.
  const rl = createInterface({
    input: stdin,
    output: stdout,
  });

  let fullName: string;
  let email: string;
  let phone: string;

  try {
    fullName = validateName(await rl.question('Full name: '));

    email = validateEmail(await rl.question('Email: '));

    phone = validatePhone(await rl.question('Phone: '));
  } finally {
    rl.close();
  }

  // 3. Collect the password without displaying it.
  const password = await readHidden('Password: ');

  if (password.length < 12) {
    throw new Error('Password must contain at least 12 characters.');
  }

  const confirmPassword = await readHidden('Confirm password: ');

  if (password !== confirmPassword) {
    throw new Error('Passwords do not match.');
  }

  // 4. Hash the password using the existing Argon2id utility.
  const passwordHash = await hashPassword(password);

  // 5. Create the account and assign its role atomically.
  await prisma.$transaction(async (tx) => {
    // Prevent concurrent bootstrap executions.
    await tx.$queryRaw`
        SELECT pg_advisory_xact_lock(${BOOTSTRAP_LOCK_ID})::text
    `;

    // Recheck inside the transaction.
    const existingAdmin = await tx.staff.findFirst({
      where: {
        roles: {
          some: {
            role: {
              code: SUPER_ADMIN_ROLE,
            },
          },
        },
      },
    });

    if (existingAdmin) {
      throw new Error('A Super Admin already exists. Bootstrap cancelled.');
    }

    // Check email and phone uniqueness.
    const existingStaff = await tx.staff.findFirst({
      where: {
        OR: [{ email }, { phone }],
      },
    });

    if (existingStaff) {
      throw new Error(
        'This email or phone number is already registered to a staff account.',
      );
    }

    // Create staff account and assign Super Admin role.
    await tx.staff.create({
      data: {
        fullName,
        email,
        phone,
        passwordHash,
        status: 'ACTIVE',

        emailVerficationAt: new Date(),

        roles: {
          create: {
            role: {
              connect: {
                id: role.id,
              },
            },
          },
        },
      },
    });
  });

  console.log('\nSuper Admin account created successfully.');
  console.log(`Name: ${fullName}`);
  console.log(`Email: ${email}`);
  console.log('Status: ACTIVE');
  console.log('Role: SUPER_ADMIN');
}

main()
  .catch((error: unknown) => {
    console.error(
      '\nBootstrap failed:',
      error instanceof Error ? error.message : error,
    );

    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
