import { z } from 'zod';

export const indianPhoneRegex = /^(\+91)?[6-9][0-9]{9}$/;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(120),
  email: z.string().trim().email('Enter a valid email address').max(254),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .max(128),
  privacyConsent: z.literal(true, {
    error: 'Consent is required to create an account',
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(254),
  password: z.string().min(1, 'Enter your password').max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(254),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(10, 'Password must be at least 10 characters').max(128),
    confirmPassword: z.string().min(10).max(128),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .regex(indianPhoneRegex, 'Enter a valid 10-digit Indian mobile number')
    .optional()
    .or(z.literal('')),
});
