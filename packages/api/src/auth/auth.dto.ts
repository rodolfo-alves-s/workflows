import { z } from 'zod';

// Zod schemas for validation
export const RegisterSchema = z.object({
  tenantSecret: z.string().min(1, 'Missing invite secret'),
  email: z.string().email(),
  name: z
    .string()
    .trim()
    .min(2, 'Name too short')
    .refine((val) => val.split(/\s+/).filter(Boolean).length >= 2, 'Please enter your full name'),
  password: z.string().min(6, 'Password too short'),
});
export type RegisterDto = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});
export type LoginDto = z.infer<typeof LoginSchema>;

export interface AuthToken {
  token: string;
}
