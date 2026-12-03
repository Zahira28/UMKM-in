import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DiscoverView } from '@/src/modules/products';
import { PageHeader } from '@/src/components/shared/PageHeader';

export const metadata: Metadata = { title: 'Jelajahi' };

export default function DiscoverPage() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <PageHeader title="Jelajahi" description="Cari produk dari toko UMKM berdasarkan nama atau kategori." />
      <Suspense>
        <DiscoverView />
      </Suspense>
    </div>
  );
}
