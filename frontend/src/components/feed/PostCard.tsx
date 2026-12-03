'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Heart, MessageCircle, MoreVertical, Edit3, Trash2, ImageOff, Loader2, User as UserIcon } from 'lucide-react';
import { useApp } from '@/src/context/AppContext';
import { useCurrentUser, useRequireLogin } from '@/src/modules/auth';
import { useToggleLikeMutation, useWhatsAppOrderMutation, type Product } from '@/src/modules/products';
import { formatCurrency, formatDistance, formatRelativeTime } from '@/src/lib/format';

interface PostCardProps {
  product: Product;
}

export default function PostCard({ product }: PostCardProps) {
  const { openCommentModal, openDeleteModal, closeDetailModal } = useApp();
  const { user } = useCurrentUser();
  const requireLogin = useRequireLogin();
  const likeMutation = useToggleLikeMutation();
  const whatsAppMutation = useWhatsAppOrderMutation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isLiked = product.isLiked;
  const isOwner = !!user && product.userId === user.id;
  const location = [product.userLocation, product.distanceKm != null ? formatDistance(product.distanceKm) : null]
    .filter(Boolean)
    .join(', ');

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleWhatsAppOrder = () => {
    setMenuOpen(false);
    whatsAppMutation.mutate(product.id, {
      onError: (error) => toast.error(error.message),
    });
  };

  const handleLike = () => {
    if (!requireLogin('menyukai produk')) return;
    likeMutation.mutate(product, {
      onError: (error) => toast.error(error.message),
    });
  };

  return (
    <article className="bg-white rounded-2xl border border-gray-100 shadow-xs max-w-2xl mx-auto overflow-hidden transition-all duration-200 hover:shadow-md">
      {/* Header */}
      <header className="flex items-center justify-between p-4 bg-white">
        <div className="flex items-center gap-3">
          <Link href={`/profile/${product.username}`} className="flex-shrink-0">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-[#e6f4ea] border border-gray-200 flex items-center justify-center">
              {product.userAvatar ? (
                <img src={product.userAvatar} alt={product.username} className="w-full h-full object-cover" />
              ) : (
                <UserIcon className="w-5 h-5 text-[#0d6e42]" aria-hidden />
              )}
            </div>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Link
                href={`/profile/${product.username}`}
                className="font-bold text-sm text-gray-900 hover:underline"
              >
                {product.username}
              </Link>
              {product.category && (
                <span className="bg-[#e6f4ea] text-[#0d6e42] text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                  {product.category}
                </span>
              )}
            </div>
            {location && <p className="text-xs text-gray-500">{location}</p>}
          </div>
        </div>

        {/* 3 Dots Menu Dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            aria-label="Opsi postingan"
          >
            <MoreVertical className="w-5 h-5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-1 w-44 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 z-20 animate-in fade-in zoom-in-95 duration-100">
              {isOwner ? (
                <>
                  <Link
                    href={`/edit/${product.id}`}
                    onClick={() => {
                      setMenuOpen(false);
                      closeDetailModal();
                    }}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <Edit3 className="w-4 h-4 text-gray-500" />
                    Edit Produk
                  </Link>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      closeDetailModal();
                      openDeleteModal(product);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors text-left"
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                    Hapus Produk
                  </button>
                </>
              ) : (
                <button
                  onClick={handleWhatsAppOrder}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#0d6e42] hover:bg-[#e6f4ea] transition-colors text-left"
                >
                  Pesan via WhatsApp
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Main Image */}
      <div className="relative aspect-square w-full bg-gray-100 overflow-hidden">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <ImageOff className="w-10 h-10" aria-label="Produk belum memiliki foto" />
          </div>
        )}
      </div>

      {/* Action Bar */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Like Button */}
            <button
              onClick={handleLike}
              aria-label={isLiked ? 'Batal suka' : 'Suka'}
              aria-pressed={isLiked}
              className="group flex items-center gap-1.5 transition-colors"
            >
              <Heart
                fill={isLiked ? '#ef4444' : 'none'}
                className={`w-6 h-6 transition-transform group-active:scale-125 ${
                  isLiked ? 'text-red-500' : 'text-gray-700'
                }`}
              />
              <span className={`text-xs font-semibold ${isLiked ? 'text-red-500' : 'text-gray-700'}`}>
                {product.likesCount}
              </span>
            </button>

            {/* Comment Button */}
            <button
              onClick={() => openCommentModal(product.id)}
              aria-label="Lihat komentar"
              className="flex items-center gap-1.5 text-gray-700 hover:text-[#0d6e42] transition-colors"
            >
              <MessageCircle className="w-6 h-6 text-gray-700" />
              <span className="text-xs font-semibold text-gray-700">
                {product.commentsCount}
              </span>
            </button>

            {/* WhatsApp Instant Order Button */}
            {!isOwner && (
            <button
              onClick={handleWhatsAppOrder}
              disabled={whatsAppMutation.isPending}
              className="p-1 rounded-full text-emerald-600 hover:bg-emerald-50 transition-colors disabled:opacity-60"
              title="Pesan via WhatsApp"
              aria-label="Pesan via WhatsApp"
            >
              {whatsAppMutation.isPending ? (
                <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              ) : (
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none">
                <path
                  d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"
                  fill="#10B981"
                />
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 2C6.477 2 2 6.477 2 12c0 1.95.558 3.771 1.524 5.313L2.05 21.95l4.743-1.442A9.957 9.957 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm-8 10c0-4.411 3.589-8 8-8s8 3.589 8 8-3.589 8-8 8a7.95 7.95 0 01-4.223-1.205l-.303-.18-2.82.857.87-2.753-.195-.312A7.953 7.953 0 014 12z"
                  fill="#10B981"
                />
              </svg>
              )}
            </button>
            )}
          </div>
        </div>

        {/* Nama & Harga */}
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-bold text-gray-900">{product.title}</h3>
          <span className="text-sm font-extrabold text-[#0d6e42] whitespace-nowrap">
            {formatCurrency(product.price)}
            {product.unit && <span className="text-xs font-semibold text-gray-500"> / {product.unit}</span>}
          </span>
        </div>

        {/* Caption */}
        <div className="text-sm text-gray-800 leading-relaxed">
          <span className="font-bold text-gray-900 mr-2">{product.username}</span>
          <span className="whitespace-pre-line">{product.caption}</span>
        </div>

        {/* Hashtags */}
        {product.hashtags && product.hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {product.hashtags.map((tag, idx) => (
              <span key={idx} className="text-xs font-semibold text-[#0d6e42] hover:underline cursor-pointer">
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Timestamp */}
        <p className="text-[11px] text-gray-400 font-medium pt-1">
          {formatRelativeTime(product.createdAt)}
        </p>
      </div>
    </article>
  );
}
