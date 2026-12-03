'use client';

import { useState, useRef, useEffect } from 'react';
import {
  AICaptionInput,
  AICaptionPreviewData,
  generateImprovedCaptionPreview,
} from '../lib/ai-caption';

interface UseImproveCaptionPreviewOptions {
  onApply: (preview: AICaptionPreviewData) => void;
}

export function useImproveCaptionPreview({ onApply }: UseImproveCaptionPreviewOptions) {
  const [isImproving, setIsImproving] = useState(false);
  const [aiPreview, setAiPreview] = useState<AICaptionPreviewData | null>(null);
  const [variantIndex, setVariantIndex] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPendingTimer();
  }, []);

  const runImprove = (input: AICaptionInput, nextVariant: number) => {
    if (!input.description.trim()) return;
    clearPendingTimer();
    setIsImproving(true);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setIsImproving(false);
      setAiPreview(generateImprovedCaptionPreview(input, nextVariant));
    }, 1000);
  };

  const generatePreview = (input: AICaptionInput) => {
    setVariantIndex(0);
    runImprove(input, 0);
  };

  const regeneratePreview = (input: AICaptionInput) => {
    const nextVariant = variantIndex + 1;
    setVariantIndex(nextVariant);
    runImprove(input, nextVariant);
  };

  const applyPreview = () => {
    if (!aiPreview) return;
    onApply(aiPreview);
    setAiPreview(null);
  };

  const cancelPreview = () => {
    clearPendingTimer();
    setIsImproving(false);
    setAiPreview(null);
  };

  return {
    isImproving,
    aiPreview,
    generatePreview,
    regeneratePreview,
    applyPreview,
    cancelPreview,
  };
}
