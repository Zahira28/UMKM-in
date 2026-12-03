'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authKeys } from '@/src/modules/auth';
import { generateCopywriting, generateStudioPhoto } from './ai.api';

/** Kredit AI berkurang di server; muat ulang data pengguna agar sisa kredit di UI ikut berubah. */
function useRefreshCredits() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: authKeys.me() });
}

export function useCopywritingMutation() {
  const refreshCredits = useRefreshCredits();
  return useMutation({ mutationFn: generateCopywriting, onSettled: refreshCredits });
}

export function useStudioPhotoMutation() {
  const refreshCredits = useRefreshCredits();
  return useMutation({ mutationFn: generateStudioPhoto, onSettled: refreshCredits });
}
