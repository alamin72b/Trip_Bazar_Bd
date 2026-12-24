import { z } from 'zod';

export const registerCustomerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Full name is required')
    .max(150, 'Full name is too long'),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address')
    .max(254),

  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{7,15}$/, 'Enter a valid phone number'),

  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const loginCustomerSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or phone number is required'),

  password: z.string().min(1, 'Password is required'),
});

export const verifyOtpSchema = z.object({
  challengeId: z.string().trim().min(1, 'Challenge ID is required'),

  otp: z.string().regex(/^\d{6}$/, 'OTP must be exactly 6 digits'),
});

export const resendOtpSchema = z.object({
  challengeId: z.string().trim().min(1, 'Challenge ID is required'),
});
export const updateCustomerProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Full name is required")
    .max(150, "Full name is too long"),
});



export const loginStaffSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address')
    .max(254),

  password: z.string().min(1, 'Password is required'),
});