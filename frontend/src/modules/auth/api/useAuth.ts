'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { clearToken, setToken, useIsClient, useToken } from '@/src/lib/authToken';
import type { CurrentUser } from '../schemas/auth.schema';
import { markLoggedOutByUser } from '../logoutFlag';
import { getMe, googleAuth, login, register, resendOtp, updateProfile, verifyOtp, type UpdateProfileInput } from './auth.api';

export const authKeys = {
  all: ['auth'] as const,
  me: () => [...authKeys.all, 'me'] as const,
};

/**
 * Pengguna yang sedang login.
 * - isReady false selama render server/hidrasi (token di localStorage belum terbaca).
 * - user undefined untuk tamu.
 */
export function useCurrentUser() {
  const token = useToken();
  const isClient = useIsClient();
  const query = useQuery({
    queryKey: authKeys.me(),
    queryFn: ({ signal }) => getMe(signal),
    enabled: !!token,
    staleTime: 5 * 60_000,
  });
  const user: CurrentUser | undefined = token ? query.data : undefined;
  return {
    user,
    isLoggedIn: !!token,
    isReady: isClient && (!token || !query.isPending),
    query,
  };
}

function useStoreSession() {
  const queryClient = useQueryClient();
  return ({ token, user }: { token: string; user: CurrentUser }) => {
    // Buang cache akun sebelumnya (status suka, ikuti) sebelum memakai akun baru.
    queryClient.clear();
    setToken(token);
    queryClient.setQueryData(authKeys.me(), user);
  };
}

export function useLoginMutation() {
  const storeSession = useStoreSession();
  return useMutation({ mutationFn: login, onSuccess: storeSession });
}

export function useGoogleAuthMutation() {
  const storeSession = useStoreSession();
  return useMutation({ mutationFn: googleAuth, onSuccess: storeSession });
}

export function useRegisterMutation() {
  return useMutation({ mutationFn: register });
}

export function useVerifyOtpMutation() {
  const storeSession = useStoreSession();
  return useMutation({ mutationFn: verifyOtp, onSuccess: storeSession });
}

export function useResendOtpMutation() {
  return useMutation({ mutationFn: resendOtp });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => updateProfile(input),
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me(), user);
      // Nama, foto, dan kota toko juga tampil di kartu produk.
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['users'] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
      ]);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return () => {
    markLoggedOutByUser();
    clearToken();
    queryClient.clear();
  };
}
