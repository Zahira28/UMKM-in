import { ApiError, apiClient, envelope, parseResponse } from '@/src/lib/apiClient';
import { clearToken } from '@/src/lib/authToken';
import { authResultSchema, currentUserSchema } from '../schemas/auth.schema';

export async function login(input: { emailOrUsername: string; password: string }) {
  const { data } = await apiClient.post('/auth/login', {
    email_or_username: input.emailOrUsername,
    password: input.password,
  });
  return parseResponse(envelope(authResultSchema), data).data;
}

export async function register(input: { fullName: string; email: string; password: string }) {
  await apiClient.post('/auth/register', {
    full_name: input.fullName,
    email: input.email,
    password: input.password,
  });
}

export async function verifyOtp(input: { email: string; otpCode: string }) {
  const { data } = await apiClient.post('/auth/verify-otp', {
    email: input.email,
    otp_code: input.otpCode,
  });
  return parseResponse(envelope(authResultSchema), data).data;
}

export async function resendOtp(email: string) {
  await apiClient.post('/auth/resend-otp', { email });
}

export async function googleAuth(idToken: string) {
  const { data } = await apiClient.post('/auth/google', { id_token: idToken });
  return parseResponse(envelope(authResultSchema), data).data;
}

export async function getMe(signal?: AbortSignal) {
  try {
    const { data } = await apiClient.get('/auth/me', { signal });
    return parseResponse(envelope(currentUserSchema), data).data;
  } catch (error) {
    // Token sah tetapi akunnya sudah tidak ada: buang token agar UI kembali ke mode tamu.
    if (error instanceof ApiError && error.kind === 'not_found') clearToken();
    throw error;
  }
}

export type UpdateProfileInput = {
  fullName?: string;
  username?: string;
  phoneNumber?: string;
  bio?: string;
  city?: string;
  avatarUrl?: string;
  latitude?: number;
  longitude?: number;
};

export async function updateProfile(input: UpdateProfileInput) {
  const { data } = await apiClient.put('/auth/me', {
    full_name: input.fullName,
    username: input.username,
    phone_number: input.phoneNumber,
    bio: input.bio,
    city: input.city,
    avatar_url: input.avatarUrl,
    latitude: input.latitude,
    longitude: input.longitude,
  });
  return parseResponse(envelope(currentUserSchema), data).data;
}
