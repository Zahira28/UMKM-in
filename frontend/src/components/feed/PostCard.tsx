'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Heart, MessageCircle, MoreHorizontal, Pencil, Trash2, ImageOff } from 'lucide-react';
import { useApp } from '@/src/context/AppContext';
import { useCurrentUser, useRequireLogin } from '@/src/modules/auth';
import { useToggleLikeMutation, useWhatsAppOrderMutation, type Product } from '@/src/modules/products';
import { formatCurrency, formatDistance, formatNumber, formatRelativeTime } from '@/src/lib/format';
import { Avatar } from '../shared/Avatar';
import { Button } from '../shared/Button';
import { WhatsAppIcon } from '../shared/WhatsAppIcon';

function OwnerMenu({ product }: { product: Product }) {
  const { openDeleteModal, closeDetailModal } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const item = 'flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[13px] font-medium transition-colors pointer-coarse:min-h-11';

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Kelola produk"
        aria-expanded={open}
        className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-black/[0.04] hover:text-ink pointer-coarse:size-11"
      >
        <MoreHorizontal className="size-5" />
      </button>
      {open && (
        <div role="menu" className="menu-enter absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-[0_8px_24px_rgba(27,29,25,0.08)]">
          <Link
            role="menuitem"
            href={`/edit/${product.id}`}
            onClick={() => {
              setOpen(false);
              closeDetailModal();
            }}
            className={`${item} text-ink hover:bg-canvas`}
          >
            <Pencil className="size-4 text-muted" />
            Ubah produk
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false);
              closeDetailModal();
              openDeleteModal(product);
            }}
            className={`${item} text-red-600 hover:bg-red-50`}
          >
            <Trash2 className="size-4" />
            Hapus produk
          </button>
        </div>
      )}
    </div>
  );
}

/** `plain`: tanpa bingkai, untuk ditaruh di dalam modal. */
export default function PostCard({ product, plain = false }: { product: Product; plain?: boolean }) {
  const { openCommentModal, closeDetailModal } = useApp();
  const { user } = useCurrentUser();
  const requireLogin = useRequireLogin();
  const likeMutation = useToggleLikeMutation();
  const whatsAppMutation = useWhatsAppOrderMutation();

  const isOwner = !!user && product.userId === user.id;
  const meta = [product.userLocation, product.distanceKm != null ? `${formatDistance(product.distanceKm)} dari kamu` : null]
    .filter(Boolean)
    .join(', ');

  const handleLike = () => {
    if (!requireLogin('menyukai produk')) return;
    // Satu permintaan per kartu: klik beruntun tidak saling bertabrakan di server.
    if (likeMutation.isPending) return;
    likeMutation.mutate(product, { onError: (error) => toast.error(error.message) });
  };

  const handleOrder = () =>
    whatsAppMutation.mutate(product.id, {
      onError: (error) => toast.error(error.message, { action: { label: 'Coba lagi', onClick: handleOrder } }),
    });

  return (
    <article className={plain ? 'w-full' : 'mx-auto w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-white'}>
      <header className={`flex items-center justify-between gap-3 py-3 ${plain ? '' : 'px-4'}`}>
        <Link href={`/profile/${product.username}`} onClick={closeDetailModal} className="flex min-w-0 items-center gap-3">
          <Avatar url={product.userAvatar} name={product.sellerName || product.username} size="sm" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold hover:underline">{product.sellerName || product.username}</span>
            {meta && <span className="block truncate text-xs text-muted">{meta}</span>}
          </span>
        </Link>
        {isOwner && <OwnerMenu product={product} />}
      </header>

      <div className={`aspect-[4/5] w-full overflow-hidden bg-canvas sm:aspect-square ${plain ? 'rounded-xl' : ''}`}>
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.title} className="size-full object-cover" />
        ) : (
          <div className="grid size-full place-items-center text-muted">
            <ImageOff className="size-8" aria-label="Produk belum memiliki foto" />
          </div>
        )}
      </div>

      <div className={`space-y-3 ${plain ? 'pt-4' : 'p-4'}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold leading-snug">{product.title}</h3>
            {product.category && <p className="text-xs text-muted">{product.category}</p>}
          </div>
          <p className="text-right text-[15px] font-bold whitespace-nowrap">
            {formatCurrency(product.price)}
            {product.unit && <span className="block text-xs font-medium text-muted">per {product.unit}</span>}
          </p>
        </div>

        {product.caption && <p className="line-clamp-4 text-sm leading-relaxed whitespace-pre-line text-ink/80">{product.caption}</p>}
        {product.hashtags.length > 0 && (
          <ul className="flex flex-wrap gap-x-2.5 gap-y-1" aria-label="Hashtag">
            {product.hashtags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/discover?q=${encodeURIComponent(tag.slice(1))}`}
                  onClick={closeDetailModal}
                  className="text-[13px] font-medium text-brand underline-offset-2 transition-colors hover:text-brand-hover hover:underline"
                >
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
          <div className="-ml-2 flex items-center">
            <button
              type="button"
              onClick={handleLike}
              aria-label={product.isLiked ? 'Batal suka' : 'Suka'}
              aria-pressed={product.isLiked}
              className="flex h-9 items-center gap-1.5 rounded-full px-2 text-[13px] font-medium text-muted transition-colors hover:text-ink pointer-coarse:h-11"
            >
              <Heart
                className={`size-5 transition-transform duration-150 active:scale-90 ${product.isLiked ? 'fill-red-500 text-red-500' : ''}`}
                strokeWidth={1.75}
              />
              <span key={product.likesCount} className="count-pop">{formatNumber(product.likesCount)}</span>
            </button>
            <button
              type="button"
              onClick={() => openCommentModal(product.id)}
              aria-label="Lihat komentar"
              className="flex h-9 items-center gap-1.5 rounded-full px-2 text-[13px] font-medium text-muted transition-colors hover:text-ink pointer-coarse:h-11"
            >
              <MessageCircle className="size-5" strokeWidth={1.75} />
              <span key={product.commentsCount} className="count-pop">{formatNumber(product.commentsCount)}</span>
            </button>
            <span className="pl-2 text-xs text-muted">{formatRelativeTime(product.createdAt)}</span>
          </div>

          {!isOwner && (
            <Button size="sm" onClick={handleOrder} pending={whatsAppMutation.isPending}>
              {!whatsAppMutation.isPending && <WhatsAppIcon className="size-4" />}
              Pesan
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
