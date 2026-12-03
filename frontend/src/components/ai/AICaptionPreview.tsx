'use client';

import React from 'react';
import { Wand2, Check, RefreshCw, X } from 'lucide-react';
import { AICaptionPreviewData } from '../../lib/ai-caption';

interface AICaptionPreviewProps {
  preview: AICaptionPreviewData;
  isRegenerating: boolean;
  disableRegenerate?: boolean;
  onApply: () => void;
  onRegenerate: () => void;
  onCancel: () => void;
}

export default function AICaptionPreview({
  preview,
  isRegenerating,
  disableRegenerate = false,
  onApply,
  onRegenerate,
  onCancel,
}: AICaptionPreviewProps) {
  return (
    <div className="bg-[#f6f8f5] border border-gray-200 rounded-2xl p-4 space-y-3 mt-3">
      <div className="flex items-center gap-2">
        <div className="p-1.5 bg-[#e6f4ea] text-[#0d6e42] rounded-lg">
          <Wand2 className="w-3.5 h-3.5" />
        </div>
        <span className="text-xs font-bold text-gray-900">
          Pratinjau Hasil AI
        </span>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-3.5 space-y-2">
        <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-line">
          {preview.description}
        </p>
        {preview.hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {preview.hashtags.map((tag, idx) => (
              <span key={idx} className="text-xs font-semibold text-[#0d6e42]">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onApply}
          disabled={isRegenerating}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#0d6e42] hover:bg-[#095432] text-white rounded-xl text-xs font-bold transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Check className="w-4 h-4" />
          Pakai
        </button>

        <button
          type="button"
          onClick={onRegenerate}
          disabled={isRegenerating || disableRegenerate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white border border-gray-200 hover:border-[#0d6e42] text-gray-800 rounded-xl text-xs font-bold transition-all hover:bg-gray-50 shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:bg-white"
        >
          <RefreshCw className={`w-4 h-4 text-[#0d6e42] ${isRegenerating ? 'animate-spin' : ''}`} />
          {isRegenerating ? 'Membuat ulang...' : 'Buat ulang'}
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white border border-gray-200 text-gray-800 rounded-xl text-xs font-bold transition-colors hover:bg-gray-50 shadow-2xs"
        >
          <X className="w-4 h-4 text-gray-500" />
          Batal
        </button>
      </div>
    </div>
  );
}
