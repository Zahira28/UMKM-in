import { Suspense } from 'react';
import { ProductFeed } from '@/src/modules/products';

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="max-w-2xl w-full mx-auto">
        <span className="text-xs font-bold uppercase tracking-wider text-[#0d6e42]">KOMUNITAS HARI INI</span>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mt-0.5">Cerita produk lokal</h1>
      </div>
      <Suspense>
        <ProductFeed />
      </Suspense>
    </div>
  );
}
