'use client';

import React, { useState } from 'react';
import { Sparkles, Wand2, X, Check, RefreshCw, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { STUDIO_THEMES, useStudioPhotoMutation, type StudioPhotoResult, type StudioTheme } from '@/src/modules/ai';
import { formatNumber } from '@/src/lib/format';

interface AICreativeStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Foto asli yang dipilih penjual (belum diunggah). */
  file: File;
  /** URL pratinjau lokal untuk foto asli. */
  previewUrl: string;
  onApply: (result: StudioPhotoResult) => void;
}

export default function AICreativeStudioModal({ isOpen, onClose, file, previewUrl, onApply }: AICreativeStudioModalProps) {
  const [theme, setTheme] = useState<StudioTheme>('white');
  const [result, setResult] = useState<StudioPhotoResult | null>(null);
  const studio = useStudioPhotoMutation();

  if (!isOpen) return null;

  const handleClose = () => {
    if (!studio.isPending) onClose();
  };

  const handleGenerate = () => {
    studio.mutate(
      { file, theme },
      {
        onSuccess: (res) => setResult(res),
        onError: (error) => toast.error(error.message, { action: { label: 'Coba lagi', onClick: handleGenerate } }),
      },
    );
  };

  const handleApply = () => {
    if (!result) return;
    onApply(result);
    toast.success('Foto studio dipakai');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="absolute inset-0" onClick={handleClose} />

      <div
        role="dialog"
        aria-labelledby="studio-title"
        className="relative w-full max-w-3xl bg-white rounded-3xl p-6 md:p-8 shadow-2xl z-10 space-y-6 max-h-[90dvh] overflow-y-auto animate-in zoom-in-95 duration-200"
      >
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#e6f4ea] text-[#0d6e42] rounded-2xl">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 id="studio-title" className="text-xl font-extrabold text-gray-900 tracking-tight">
                AI Studio Foto
              </h3>
              <p className="text-xs text-gray-500">Latar foto dihapus otomatis lalu diganti latar studio. Memakai 1 kredit AI.</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            aria-label="Tutup AI Studio"
            className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <p className="text-xs font-bold text-gray-700">{result ? 'Hasil foto studio' : 'Foto asli'}</p>
            <div className="relative aspect-square w-full rounded-2xl bg-gray-100 overflow-hidden border border-gray-200">
              <img src={result?.studio_image_url ?? previewUrl} alt="Pratinjau foto produk" className="w-full h-full object-contain" />
              {studio.isPending && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white space-y-3">
                  <Loader2 className="w-8 h-8 animate-spin text-[#10B981]" />
                  <p className="text-sm font-semibold">Menghapus latar dan menata foto studio…</p>
                  <p className="text-xs text-white/70">Biasanya selesai dalam beberapa detik</p>
                </div>
              )}
            </div>
            {result && (
              <p className="text-[11px] text-gray-500">
                Selesai dalam {formatNumber(result.processing_time_s, 1)} detik. Sisa kredit AI {formatNumber(result.remaining_ai_credits)}.
              </p>
            )}
          </div>

          <div className="space-y-4 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold text-gray-700 mb-3">Pilih latar studio</p>
              <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Latar studio">
                {STUDIO_THEMES.map((t) => {
                  const selected = theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setTheme(t.id)}
                      disabled={studio.isPending}
                      className={`p-3 rounded-2xl border text-left transition-all flex items-start justify-between gap-3 ${
                        selected ? 'border-[#0d6e42] bg-[#e6f4ea]/40 ring-1 ring-[#0d6e42]' : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <span>
                        <span className="block text-sm font-bold text-gray-900">{t.label}</span>
                        <span className="block text-xs text-gray-500 mt-0.5 leading-snug">{t.desc}</span>
                      </span>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-[#0d6e42] text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2">
              {!result ? (
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={studio.isPending}
                  className="w-full py-3.5 px-5 bg-[#0d6e42] hover:bg-[#095432] text-white rounded-2xl font-bold transition-all shadow-xs flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {studio.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
                  {studio.isPending ? 'Memproses…' : 'Buat foto studio'}
                </button>
              ) : (
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={studio.isPending}
                    className="flex-1 py-3 px-4 border border-gray-200 rounded-2xl font-bold text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-1.5 text-xs disabled:opacity-60"
                  >
                    {studio.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    Buat ulang
                  </button>
                  <button
                    type="button"
                    onClick={handleApply}
                    disabled={studio.isPending}
                    className="flex-1 py-3 px-4 bg-[#0d6e42] hover:bg-[#095432] text-white rounded-2xl font-bold transition-colors text-xs flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-60"
                  >
                    <Check className="w-4 h-4" />
                    Gunakan hasil AI
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
