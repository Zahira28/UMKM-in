'use client';

import { use, useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/src/modules/auth';
import { ProductForm, useProductQuery } from '@/src/modules/products';
import { ErrorState, NoAccessState, Skeleton } from '@/src/components/shared/PageStates';

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user, isLoggedIn, isReady } = useCurrentUser();
  const productQuery = useProductQuery(id);

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace('/login');
  }, [isReady, isLoggedIn, router]);

  let content: ReactNode;
  if (productQuery.isPending || !user) {
    content = <Skeleton className="h-[480px] w-full !rounded-3xl" />;
  } else if (productQuery.isError) {
    content = <ErrorState title="Produk gagal dimuat" error={productQuery.error} onRetry={() => productQuery.refetch()} />;
  } else if (productQuery.data.userId !== user.id) {
    content = (
      <NoAccessState
        title="Ini bukan produkmu"
        description="Hanya pemilik toko yang dapat mengubah produk ini."
        action={
          <Link href="/" className="text-sm font-bold text-[#0d6e42] hover:underline">
            Kembali ke beranda
          </Link>
        }
      />
    );
  } else {
    content = <ProductForm key={productQuery.data.id} product={productQuery.data} />;
  }

  return (
    <div className="flex flex-1 flex-col gap-6 max-w-2xl w-full mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Edit</h1>
        <p className="text-sm text-gray-500 mt-1">Perbarui informasi produk kamu.</p>
      </div>
      {content}
    </div>
  );
}
