'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useToken } from '@/src/lib/authToken';
import { Toaster } from 'sonner';
import { getQueryClient } from '@/src/lib/queryClient';
import { useMediaQuery } from '@/src/hooks/useMediaQuery';
import { AppProvider } from '@/src/context/AppContext';

const TABLET_UP = '(min-width: 768px)';

/**
 * Token hilang (sesi kedaluwarsa) atau berganti di tab lain: buang data milik akun lama.
 * Login dan logout di tab ini sudah membersihkan cache sendiri.
 */
function AuthCacheSync() {
  const token = useToken();
  const queryClient = useQueryClient();
  const previous = useRef(token);
  useEffect(() => {
    if (previous.current && previous.current !== token) queryClient.clear();
    previous.current = token;
  }, [token, queryClient]);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();
  const isTabletUp = useMediaQuery(TABLET_UP);
  return (
    <QueryClientProvider client={queryClient}>
      <AuthCacheSync />
      <AppProvider>{children}</AppProvider>
      <Toaster richColors closeButton position={isTabletUp ? 'bottom-right' : 'top-center'} />
    </QueryClientProvider>
  );
}
