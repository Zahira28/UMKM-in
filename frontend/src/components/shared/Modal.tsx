'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** Lebar panel di tablet ke atas. */
  size?: 'sm' | 'md' | 'lg';
  /** alertdialog untuk konfirmasi; tidak bisa ditutup dengan klik latar. */
  role?: 'dialog' | 'alertdialog';
  /** Saat aksi berjalan: Esc, klik latar, dan tombol tutup nonaktif. */
  busy?: boolean;
  footer?: ReactNode;
};

const WIDTHS = { sm: 'md:max-w-md', md: 'md:max-w-lg', lg: 'md:max-w-3xl' };

// Modal bisa bertumpuk (detail produk lalu komentar). Tumpukan ini memastikan Esc hanya
// menutup yang teratas, dan scroll halaman baru dibuka lagi setelah modal terakhir tertutup.
const openStack: string[] = [];
let savedOverflow = '';

function pushModal(id: string) {
  if (openStack.length === 0) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  openStack.push(id);
}

function popModal(id: string) {
  const i = openStack.lastIndexOf(id);
  if (i !== -1) openStack.splice(i, 1);
  if (openStack.length === 0) document.body.style.overflow = savedOverflow;
}

const isTopModal = (id: string) => openStack[openStack.length - 1] === id;

/** Bottom sheet di ponsel, dialog di tengah mulai tablet. */
export function Modal({ open, onClose, title, description, children, size = 'md', role = 'dialog', busy = false, footer }: ModalProps) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    pushModal(titleId);
    return () => {
      popModal(titleId);
      previous?.focus?.();
    };
  }, [open, titleId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy && isTopModal(titleId)) {
        e.stopImmediatePropagation();
        closeRef.current();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, busy, titleId]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <div
        aria-hidden
        className="overlay-enter absolute inset-0 bg-ink/40"
        onClick={() => {
          if (!busy && role === 'dialog') onClose();
        }}
      />
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={`dialog-enter relative flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-[0_24px_64px_rgba(27,29,25,0.16)] outline-none focus-visible:outline-none md:rounded-2xl ${WIDTHS[size]}`}
      >
        <span aria-hidden className="mx-auto mt-2.5 h-1 w-10 flex-shrink-0 rounded-full bg-line md:hidden" />
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3 md:px-6 md:pt-5">
          <div className="min-w-0 space-y-1">
            <h2 id={titleId} className="text-lg font-semibold tracking-[-0.01em]">
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-sm leading-relaxed text-muted">
                {description}
              </p>
            )}
          </div>
          {role === 'dialog' && (
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Tutup"
              className="-mr-2 grid size-9 flex-shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-black/[0.04] hover:text-ink pointer-coarse:size-11"
            >
              <X className="size-5" />
            </button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 md:px-6 md:pb-6">{children}</div>
        {footer && <div className="border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">{footer}</div>}
      </div>
    </div>
  );
}
