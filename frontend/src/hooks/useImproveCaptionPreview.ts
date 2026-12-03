'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useCopywritingMutation } from '@/src/modules/ai';
import type { AICaptionInput, AICaptionPreviewData } from '../lib/ai-caption';

interface UseImproveCaptionPreviewOptions {
  onApply: (preview: AICaptionPreviewData) => void;
}

/** Pratinjau deskripsi & hashtag dari AI (Gemini) tanpa langsung menimpa teks penjual. */
export function useImproveCaptionPreview({ onApply }: UseImproveCaptionPreviewOptions) {
  const copywriting = useCopywritingMutation();
  const [aiPreview, setAiPreview] = useState<AICaptionPreviewData | null>(null);

  const runImprove = (input: AICaptionInput) => {
    if (!input.description.trim()) return;
    copywriting.mutate(input, {
      onSuccess: (result) =>
        setAiPreview({
          description: result.description,
          // Hanya huruf, angka, dan garis bawah, agar tetap terbaca sebagai hashtag setelah disimpan.
          hashtags: result.hashtags
            .map((tag) => `#${tag.replace(/^#/, '').replace(/[^\p{L}\p{N}_]/gu, '')}`)
            .filter((tag) => tag.length > 1),
        }),
      onError: (error) => toast.error(error.message),
    });
  };

  const applyPreview = () => {
    if (!aiPreview) return;
    onApply(aiPreview);
    setAiPreview(null);
  };

  const cancelPreview = () => {
    copywriting.reset();
    setAiPreview(null);
  };

  return {
    isImproving: copywriting.isPending,
    aiPreview,
    generatePreview: runImprove,
    regeneratePreview: runImprove,
    applyPreview,
    cancelPreview,
  };
}
