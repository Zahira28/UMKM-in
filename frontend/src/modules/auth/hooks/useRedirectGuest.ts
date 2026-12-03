'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { consumeLoggedOutFlag } from '../logoutFlag';
import { useCurrentUser } from '../api/useAuth';

/**
 * Halaman yang butuh akun: tamu diarahkan ke login lalu kembali ke `next`.
 * Setelah pengguna sengaja keluar, arahkan ke beranda, bukan ke login.
 */
export function useRedirectGuest(next: string) {
  const router = useRouter();
  const auth = useCurrentUser();
  const { isReady, isLoggedIn } = auth;

  useEffect(() => {
    if (!isReady || isLoggedIn) return;
    router.replace(consumeLoggedOutFlag() ? '/' : `/login?next=${encodeURIComponent(next)}`);
  }, [isReady, isLoggedIn, next, router]);

  return auth;
}
