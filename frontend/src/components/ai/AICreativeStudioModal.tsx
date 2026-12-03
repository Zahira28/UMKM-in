'use client';

import React, { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { STUDIO_THEMES, useStudioPhotoMutation, type StudioPhotoResult, type StudioTheme } from '@/src/modules/ai';
import { formatNumber } from '@/src/lib/format';
import { Modal } from '../shared/Modal';
import { Button } from '../shared/Button';

interface AICreativeStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Foto asli yang dipilih penjual (belum diunggah). */
  file: File;
  /** URL pratinjau lokal untuk foto asli. */
  previewUrl: string;
  onApply: (result: StudioPhotoResult) => void;
}

/** Warna contoh untuk tiap tema, hanya sebagai penanda visual di pilihan. */
const SWATCH: Record<StudioTheme, string> = {
  white: '#f4f4f2',
  beige: '#eadfcd',
  warm: '#e7c9a4',
  sage: '#c9d5c1',
  pastel: '#e6d5e6',
  dark: '#2b2b2b',
};

export default function AICreativeStudioModal({ isOpen, onClose, file, previewUrl, onApply }: AICreativeStudioModalProps) {
  const [theme, setTheme] = useState<StudioTheme>('white');
  const [result, setResult] = useState<{ data: StudioPhotoResult; theme: StudioTheme } | null>(null);
  const studio = useStudioPhotoMutation();

  const handleGenerate = () => {
    studio.mutate(
      { file, theme },
      {
        onSuccess: (data, vars) => setResult({ data, theme: vars.theme }),
        onError: (error) => toast.error(error.message, { action: { label: 'Coba lagi', onClick: handleGenerate } }),
      },
    );
  };

  const handleApply = () => {
    if (!result) return;
    onApply(result.data);
    toast.success('Foto studio dipakai');
    onClose();
  };

  // Tema diganti setelah hasil jadi: tawarkan buat ulang, bukan pakai hasil lama.
  const isStale = !!result && result.theme !== theme;

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="lg"
      busy={studio.isPending}
      title="Foto studio dengan AI"
      description="Latar foto dihapus lalu diganti latar studio. Setiap pembuatan memakai 1 kredit AI."
      footer={
        <div className="flex flex-col gap-2 md:flex-row md:justify-end">
          {result && !isStale ? (
            <>
              <Button size="lg" className="w-full md:order-2 md:w-auto" onClick={handleApply} disabled={studio.isPending}>
                <Check className="size-4" />
                Pakai foto ini
              </Button>
              <Button variant="secondary" size="lg" className="w-full md:order-1 md:w-auto" onClick={handleGenerate} pending={studio.isPending}>
                Buat ulang
              </Button>
            </>
          ) : (
            <Button size="lg" className="w-full md:w-auto" onClick={handleGenerate} pending={studio.isPending}>
              {studio.isPending ? 'Memproses…' : 'Buat foto studio'}
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-5 md:grid-cols-[1.1fr_1fr] md:gap-6">
        <div className="space-y-2">
          <div className="relative aspect-square overflow-hidden rounded-xl border border-line bg-canvas">
            {/* Crossfade antara foto asli dan hasil. */}
            <img src={previewUrl} alt="Foto asli" className={`absolute inset-0 size-full object-contain transition-opacity duration-200 ease-out ${result ? 'opacity-0' : 'opacity-100'}`} />
            {result && <img key={result.data.studio_image_url} src={result.data.studio_image_url} alt="Hasil foto studio" className="content-enter absolute inset-0 size-full object-contain" />}
            {studio.isPending && (
              <div className="overlay-enter absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/80 p-6 text-center">
                <Loader2 className="size-6 animate-spin text-brand" />
                <p className="text-sm font-medium">Menghapus latar dan menata foto…</p>
                <p className="text-xs text-muted">Biasanya selesai dalam beberapa detik</p>
              </div>
            )}
          </div>
          <p className="text-xs text-muted">
            {result
              ? `Selesai dalam ${formatNumber(result.data.processing_time_s, 1)} detik. Sisa kredit AI ${formatNumber(result.data.remaining_ai_credits)}. Kurang pas? Tutup saja, foto asli tetap dipakai.`
              : 'Tips: pastikan seluruh produk dan wadahnya masuk foto, beri sedikit ruang di sekelilingnya, dan pakai latar yang warnanya beda dari wadah.'}
          </p>
        </div>

        <fieldset className="space-y-2">
          <legend className="pb-2 text-[13px] font-medium">Latar studio</legend>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-1" role="radiogroup">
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
                  className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-[border-color,background-color,transform] duration-150 ease-out active:scale-[0.98] ${
                    selected ? 'border-ink bg-canvas' : 'border-line hover:border-[#d0d0c9]'
                  }`}
                >
                  <span className="size-8 flex-shrink-0 rounded-lg ring-1 ring-black/10" style={{ background: SWATCH[t.id] }} aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold">{t.label}</span>
                    <span className="hidden text-xs leading-snug text-muted md:block">{t.desc}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>
    </Modal>
  );
}
