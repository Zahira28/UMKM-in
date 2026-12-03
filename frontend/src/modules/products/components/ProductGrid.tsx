'use client';

import type { ReactNode } from 'react';
import { Heart, ImageOff, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/src/context/AppContext';
import { useRequireLogin } from '@/src/modules/auth';
import { EmptyState, ErrorState, Skeleton } from '@/src/components/shared/PageStates';
import { formatCurrency } from '@/src/lib/format';
import { useProductsInfiniteQuery, useToggleLikeMutation } from '../api/useProducts';
import type { Product, ProductFilters } from '../schemas/product.schema';
import { LoadMoreButton } from './LoadMoreButton';

const GRID = 'grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-5';

function ProductTile({ product }: { product: Product }) {
  const { openCommentModal, openDetailModal } = useApp();
  const requireLogin = useRequireLogin();
  const likeMutation = useToggleLikeMutation();

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => openDetailModal(product.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') openDetailModal(product.id);
      }}
      aria-label={`Lihat ${product.title}`}
      className="group relative bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-xs aspect-square cursor-pointer transition-all duration-300 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-[#0d6e42]"
    >
      {product.imageUrl ? (
        <img
          src={product.imageUrl}
          alt={product.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-100">
          <ImageOff className="w-8 h-8" aria-hidden />
        </div>
      )}

      {/* Di layar sentuh info selalu tampil; dengan mouse muncul saat hover. */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-3 md:p-4 flex flex-col justify-end text-white transition-opacity duration-200 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100">
        <h4 className="font-bold text-sm line-clamp-1">{product.title}</h4>
        <p className="text-xs text-white/85">{formatCurrency(product.price)}</p>
        <div className="flex items-center gap-3 text-xs font-semibold pt-2">
          <button
            type="button"
            aria-label={product.isLiked ? 'Batal suka' : 'Suka'}
            aria-pressed={product.isLiked}
            onClick={(e) => {
              e.stopPropagation();
              if (!requireLogin('menyukai produk')) return;
              likeMutation.mutate(product, { onError: (error) => toast.error(error.message) });
            }}
            className="flex items-center gap-1 hover:text-red-300 transition-colors"
          >
            <Heart fill={product.isLiked ? '#ef4444' : 'transparent'} className={`w-4 h-4 ${product.isLiked ? 'text-red-500' : 'text-white'}`} />
            <span>{product.likesCount}</span>
          </button>
          <button
            type="button"
            aria-label="Lihat komentar"
            onClick={(e) => {
              e.stopPropagation();
              openCommentModal(product.id);
            }}
            className="flex items-center gap-1 hover:text-emerald-300 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            {product.commentsCount}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Grid produk dengan state loading, error, kosong, dan tombol muat lebih banyak. */
export function ProductGrid({
  filters,
  empty,
  enabled = true,
}: {
  filters: ProductFilters;
  /** Pesan saat tidak ada produk; bedakan "belum ada" dan "filter tidak cocok". */
  empty: { title: string; description?: string; action?: ReactNode };
  enabled?: boolean;
}) {
  const query = useProductsInfiniteQuery({ limit: 12, ...filters }, { enabled });

  if (query.isPending) {
    return (
      <div role="status" aria-busy="true" className={GRID}>
        <span className="sr-only">Memuat produk…</span>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="aspect-square" />
        ))}
      </div>
    );
  }
  if (query.isError) {
    return <ErrorState title="Produk gagal dimuat" error={query.error} onRetry={() => query.refetch()} />;
  }

  const products = query.data.pages.flatMap((page) => page.items);
  if (products.length === 0) return <EmptyState {...empty} />;

  return (
    <div className="space-y-6">
      <div className={GRID}>
        {products.map((product) => (
          <ProductTile key={product.id} product={product} />
        ))}
      </div>
      <LoadMoreButton
        hasNextPage={query.hasNextPage}
        isFetchingNextPage={query.isFetchingNextPage}
        onLoadMore={() => query.fetchNextPage()}
      />
    </div>
  );
}
