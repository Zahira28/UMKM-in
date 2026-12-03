'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useToken } from '@/src/lib/authToken';

/**
 * Untuk aksi yang butuh akun (suka, komentar, ikuti). Mengembalikan true jika sudah login;
 * jika belum, tampilkan toast dengan tombol "Masuk".
 */
export function useRequireLogin() {
  const token = useToken();
  const router = useRouter();
  return (reason: string) => {
    if (token) return true;
    toast(`Masuk dulu untuk ${reason}`, {
      action: { label: 'Masuk', onClick: () => router.push('/login') },
    });
    return false;
  };
}
