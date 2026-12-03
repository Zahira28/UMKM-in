'use client';

import type { ReactNode } from 'react';
import { ImageOff } from 'lucide-react';
import { useApp } from '@/src/context/AppContext';
import { EmptyState, ErrorState, Skeleton } from '@/src/components/shared/PageStates';
import { formatCurrency } from '@/src/lib/format';
import { useProductsInfiniteQuery } from '../api/useProducts';
import type { Product, ProductFilters } from '../schemas/product.schema';
import { LoadMoreButton } from './LoadMoreButton';

const GRID = 'grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4';

function ProductTile({ product, showSeller }: { product: Product; showSeller: boolean }) {
  const { openDetailModal } = useApp();
  return (
    <button type="button" onClick={() => openDetailModal(product.id)} className="group block w-full text-left">
      <span className="block aspect-square overflow-hidden rounded-xl border border-line bg-white">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <span className="grid size-full place-items-center text-muted">
            <ImageOff className="size-6" aria-hidden />
          </span>
        )}
      </span>
      <span className="mt-2.5 block space-y-0.5">
        <span className="line-clamp-1 block text-sm font-medium">{product.title}</span>
        <span className="block text-sm font-bold">{formatCurrency(product.price)}</span>
        {showSeller && (
          <span className="line-clamp-1 block text-xs text-muted">
            {[product.sellerName || product.username, product.userLocation].filter(Boolean).join(', ')}
          </span>
        )}
      </span>
    </button>
  );
}

function GridSkeleton() {
  return (
    <div role="status" aria-busy="true" className={GRID}>
      <span className="sr-only">Memuat produk…</span>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="space-y-2.5">
          <Skeleton className="aspect-square" />
          <Skeleton className="h-3.5 w-3/4" />
          <Skeleton className="h-3.5 w-1/3" />
        </div>
      ))}
    </div>
  );
}

/** Grid produk dengan state loading, error, kosong, dan tombol muat lebih banyak. */
export function ProductGrid({
  filters,
  empty,
  showSeller = true,
}: {
  filters: ProductFilters;
  /** Pesan saat tidak ada produk; bedakan "belum ada" dan "filter tidak cocok". */
  empty: { title: string; description?: string; action?: ReactNode };
  showSeller?: boolean;
}) {
  const query = useProductsInfiniteQuery({ limit: 12, ...filters });

  if (query.isPending) return <GridSkeleton />;
  if (query.isError) return <ErrorState title="Produk gagal dimuat" error={query.error} onRetry={() => query.refetch()} />;

  const products = query.data.pages.flatMap((page) => page.items);
  if (products.length === 0) return <EmptyState {...empty} />;

  return (
    <div className="content-enter space-y-8">
      <div className={GRID}>
        {products.map((product) => (
          <ProductTile key={product.id} product={product} showSeller={showSeller} />
        ))}
      </div>
      <LoadMoreButton hasNextPage={query.hasNextPage} isFetchingNextPage={query.isFetchingNextPage} onLoadMore={() => query.fetchNextPage()} />
    </div>
  );
}
