import { z } from 'zod';

const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password is too long');

export const loginSchema = z.object({
  body: z.object({
    identifier: z.string().trim().min(3, 'Email, username, or phone is required').max(120),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const refreshSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(10, 'Refresh token is required'),
  }),
});

export const logoutSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(10).optional(),
  }),
});

export const changePasswordSchema = z
  .object({
    body: z.object({
      currentPassword: z.string().min(1, 'Current password is required'),
      newPassword: passwordRule,
      confirmPassword: z.string().min(1, 'Password confirmation is required'),
    }),
  })
  .refine((data) => data.body.newPassword === data.body.confirmPassword, {
    message: 'New password and confirmation do not match',
    path: ['body', 'confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().trim().email('A valid email address is required'),
  }),
});

export const resetPasswordSchema = z
  .object({
    body: z.object({
      token: z.string().min(16, 'Valid reset token is required'),
      newPassword: passwordRule,
      confirmPassword: z.string().min(1, 'Password confirmation is required'),
    }),
  })
  .refine((data) => data.body.newPassword === data.body.confirmPassword, {
    message: 'New password and confirmation do not match',
    path: ['body', 'confirmPassword'],
  });

export const createTeacherSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120),
    username: z.string().trim().min(3).max(50).regex(/^[a-zA-Z0-9._-]+$/, 'Invalid username'),
    email: z.string().trim().email().optional(),
    phone: z.string().trim().min(7).max(20).optional(),
    password: passwordRule,
    madrasaId: z.string().trim().min(1, 'madrasaId is required').optional(),
  }),
});

export const updateTeacherSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    email: z.union([z.string().trim().email(), z.literal('')]).optional(),
    phone: z.union([z.string().trim().min(7).max(20), z.literal('')]).optional(),
    address: z.string().trim().max(300).optional(),
    qualification: z.string().trim().max(120).optional(),
    specialization: z.string().trim().max(120).optional(),
    joiningDate: z.string().datetime().optional(),
  }),
});

export const updateStatusSchema = z.object({
  body: z.object({
    status: z.enum(['active', 'inactive', 'suspended', 'pending']),
  }),
});

export const createStudentAccountSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120),
    username: z.string().trim().min(3).max(50).regex(/^[a-zA-Z0-9._-]+$/, 'Invalid username'),
    email: z.string().trim().email().optional(),
    phone: z.string().trim().min(7).max(20).optional(),
    password: passwordRule,
  }),
});
