'use client';

import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { getQueryClient } from '@/src/lib/queryClient';
import { useMediaQuery } from '@/src/hooks/useMediaQuery';
import { AppProvider } from '@/src/context/AppContext';

const TABLET_UP = '(min-width: 768px)';

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();
  const isTabletUp = useMediaQuery(TABLET_UP);
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>{children}</AppProvider>
      <Toaster richColors closeButton position={isTabletUp ? 'bottom-right' : 'top-center'} />
    </QueryClientProvider>
  );
}
