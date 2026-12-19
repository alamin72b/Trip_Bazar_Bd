import { NextResponse } from 'next/server';
import { registerCustomer } from '@/lib/auth/register-customer';
import { registerCustomerSchema } from '@/lib/validations/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const validation = registerCustomerSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid registration information.',
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const result = await registerCustomer(validation.data);

    return NextResponse.json(
      {
        success: true,
        message: 'Registration successful',
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        {
          success: false,
          message: 'Email or phone number is already registered.',
        },
        { status: 409 },
      );
    }

    console.error('Customer registration error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Registration failed. Please try again.',
      },
      { status: 500 },
    );
  }
}
