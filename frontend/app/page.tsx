import { Suspense } from 'react';
import { ProductFeed } from '@/src/modules/products';

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="mx-auto w-full max-w-xl space-y-1">
        <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] md:text-[28px]">Produk lokal hari ini</h1>
        <p className="text-sm text-muted">Produk terbaru dari toko UMKM. Pilih Terdekat untuk melihat yang di sekitarmu.</p>
      </div>
      <Suspense>
        <ProductFeed />
      </Suspense>
    </div>
  );
}
