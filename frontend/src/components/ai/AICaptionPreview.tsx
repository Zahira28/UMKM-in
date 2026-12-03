'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';
import { AICaptionPreviewData } from '../../lib/ai-caption';
import { Button } from '../shared/Button';

interface AICaptionPreviewProps {
  preview: AICaptionPreviewData;
  isRegenerating: boolean;
  disableRegenerate?: boolean;
  onApply: () => void;
  onRegenerate: () => void;
  onCancel: () => void;
}

export default function AICaptionPreview({ preview, isRegenerating, disableRegenerate = false, onApply, onRegenerate, onCancel }: AICaptionPreviewProps) {
  return (
    <div className="content-enter space-y-3 rounded-xl border border-line bg-canvas p-4">
      <p className="flex items-center gap-1.5 text-[13px] font-medium">
        <Sparkles className="size-4 text-brand" aria-hidden />
        Saran deskripsi dari AI
      </p>
      {/* key: hasil baru memudar masuk menggantikan yang lama. */}
      <div key={preview.description} className={`content-enter space-y-2 transition-opacity duration-200 ${isRegenerating ? 'opacity-50' : ''}`}>
        <p className="text-sm leading-relaxed whitespace-pre-line">{preview.description}</p>
        {preview.hashtags.length > 0 && <p className="text-[13px] text-muted">{preview.hashtags.join(' ')}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={onApply} disabled={isRegenerating}>
          Pakai saran
        </Button>
        <Button variant="secondary" size="sm" onClick={onRegenerate} pending={isRegenerating} disabled={disableRegenerate}>
          {isRegenerating ? 'Membuat ulang…' : 'Buat ulang'}
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Abaikan
        </Button>
      </div>
    </div>
  );
}
