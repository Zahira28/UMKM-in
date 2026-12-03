'use client';

import { useRedirectGuest } from '@/src/modules/auth';
import { ProductForm } from '@/src/modules/products';
import { PageHeader } from '@/src/components/shared/PageHeader';
import { Skeleton } from '@/src/components/shared/PageStates';

export default function CreatePage() {
  const { isLoggedIn, isReady } = useRedirectGuest('/create');

  return (
    <div className="mx-auto w-full max-w-2xl space-y-8">
      <PageHeader title="Unggah produk" description="Foto yang menarik dan deskripsi yang jelas membantu produkmu ditemukan." />
      {isReady && isLoggedIn ? <ProductForm /> : <Skeleton className="h-[480px] w-full !rounded-xl" />}
    </div>
  );
}
