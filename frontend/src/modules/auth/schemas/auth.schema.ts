import { z } from 'zod';

export const currentUserSchema = z
  .object({
    id: z.string(),
    username: z.string(),
    email: z.string(),
    full_name: z.string(),
    phone_number: z.string(),
    bio: z.string(),
    avatar_url: z.string(),
    city: z.string(),
    address_detail: z.string(),
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
    ai_credits: z.number(),
    is_verified: z.boolean(),
  })
  .transform((u) => ({
    id: u.id,
    username: u.username,
    email: u.email,
    fullName: u.full_name,
    phoneNumber: u.phone_number,
    bio: u.bio,
    avatarUrl: u.avatar_url || null,
    city: u.city,
    addressDetail: u.address_detail,
    latitude: u.latitude,
    longitude: u.longitude,
    aiCredits: u.ai_credits,
    isVerified: u.is_verified,
  }));
export type CurrentUser = z.output<typeof currentUserSchema>;

export const authResultSchema = z.object({
  token: z.string(),
  user: currentUserSchema,
});

export const loginSchema = z.object({
  emailOrUsername: z.string().trim().min(1, 'Email atau username wajib diisi'),
  password: z.string().min(1, 'Password wajib diisi'),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter'),
    email: z.email('Format email belum benar'),
    password: z.string().min(8, 'Password minimal 8 karakter'),
    confirmPassword: z.string().min(1, 'Ulangi password'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Password tidak sama',
  });
export type RegisterValues = z.infer<typeof registerSchema>;

export const otpSchema = z.object({
  otpCode: z.string().regex(/^\d{6}$/, 'Kode OTP terdiri dari 6 angka'),
});
export type OtpValues = z.infer<typeof otpSchema>;

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Nama minimal 2 karakter'),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.]{3,30}$/, 'Username 3 sampai 30 karakter, berisi huruf, angka, titik, atau garis bawah'),
  city: z.string().trim().min(2, 'Kota wajib diisi'),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^(\+?62|0)8\d{7,12}$/, 'Gunakan nomor WhatsApp aktif, contoh 081234567890'),
  bio: z.string().trim().max(300, 'Bio maksimal 300 karakter'),
});
export type ProfileValues = z.infer<typeof profileSchema>;
