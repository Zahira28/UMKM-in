'use client';

import React from 'react';
import { useApp } from '@/src/context/AppContext';
import { useProductQuery } from '@/src/modules/products';
import PostCard from '../feed/PostCard';
import { ErrorState, Skeleton } from '../shared/PageStates';
import { Modal } from '../shared/Modal';

export default function ProductDetailModal() {
  const { activeDetailProductId, closeDetailModal } = useApp();
  const productQuery = useProductQuery(activeDetailProductId);

  return (
    <Modal open={!!activeDetailProductId} onClose={closeDetailModal} title="Detail produk" size="md">
      {productQuery.isPending ? (
        <div role="status" aria-busy="true" className="space-y-3">
          <span className="sr-only">Memuat produk…</span>
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-full" />
        </div>
      ) : productQuery.isError ? (
        <ErrorState title="Produk gagal dimuat" error={productQuery.error} onRetry={() => productQuery.refetch()} layout="section" />
      ) : (
        <div className="content-enter">
          <PostCard product={productQuery.data} plain />
        </div>
      )}
    </Modal>
  );
}
