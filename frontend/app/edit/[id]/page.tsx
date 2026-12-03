'use client';

import { use, type ReactNode } from 'react';
import Link from 'next/link';
import { useRedirectGuest } from '@/src/modules/auth';
import { ProductForm, useProductQuery } from '@/src/modules/products';
import { PageHeader } from '@/src/components/shared/PageHeader';
import { ErrorState, NoAccessState, Skeleton } from '@/src/components/shared/PageStates';

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, isReady, query: meQuery } = useRedirectGuest(`/edit/${id}`);
  const productQuery = useProductQuery(id);

  let content: ReactNode;
  if (isReady && meQuery.isError) {
    content = <ErrorState title="Akun gagal dimuat" error={meQuery.error} onRetry={() => meQuery.refetch()} />;
  } else if (productQuery.isPending || !user) {
    content = <Skeleton className="h-[480px] w-full !rounded-xl" />;
  } else if (productQuery.isError) {
    content = <ErrorState title="Produk gagal dimuat" error={productQuery.error} onRetry={() => productQuery.refetch()} />;
  } else if (productQuery.data.userId !== user.id) {
    content = (
      <NoAccessState
        title="Ini bukan produkmu"
        description="Hanya pemilik toko yang dapat mengubah produk ini."
        action={
          <Link href="/" className="text-sm font-bold text-brand hover:underline">
            Kembali ke beranda
          </Link>
        }
      />
    );
  } else {
    content = <ProductForm key={productQuery.data.id} product={productQuery.data} />;
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8">
      <PageHeader title="Ubah produk" description="Perbarui foto, harga, atau deskripsi produkmu." />
      {content}
    </div>
  );
}
