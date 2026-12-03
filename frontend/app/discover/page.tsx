import { Suspense } from 'react';
import { DiscoverView } from '@/src/modules/products';

export default function DiscoverPage() {
  return (
    <div className="flex flex-1 flex-col gap-8 max-w-6xl w-full mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Temukan yang lokal</h1>
        <p className="text-sm text-gray-500 mt-1">Produk unik dan cerita baru dari pelaku UMKM di sekitarmu.</p>
      </div>
      <Suspense>
        <DiscoverView />
      </Suspense>
    </div>
  );
}
