'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { useCategoriesQuery } from '../api/useProducts';
import { ProductGrid } from './ProductGrid';

/** Pencarian dan filter kategori; keduanya disimpan di URL agar bisa dibagikan. */
export function DiscoverView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const categoriesQuery = useCategoriesQuery();

  const search = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const [searchInput, setSearchInput] = useState(search);

  const updateParams = (next: { q?: string; category?: string }) => {
    const sp = new URLSearchParams(params);
    for (const [key, value] of Object.entries(next)) {
      if (value) sp.set(key, value);
      else sp.delete(key);
    }
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // Pencarian memanggil server, jadi ditunda 400 ms setelah berhenti mengetik.
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return;
    const timer = setTimeout(() => updateParams({ q: trimmed }), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const pillClass = (active: boolean) =>
    `px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
      active ? 'bg-[#0d6e42] text-white shadow-xs' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
    }`;

  const isFiltered = !!search || !!category;

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" aria-hidden />
          <label htmlFor="discover-search" className="sr-only">
            Cari produk
          </label>
          <input
            id="discover-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama atau deskripsi produk"
            className="w-full bg-white border border-gray-200 rounded-2xl pl-12 pr-4 py-3.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#0d6e42] focus:ring-1 focus:ring-[#0d6e42] transition-all shadow-xs"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" aria-label="Filter kategori">
          <button type="button" onClick={() => updateParams({ category: '' })} className={pillClass(!category)}>
            Semua
          </button>
          {categoriesQuery.data?.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParams({ category: cat.slug })}
              className={pillClass(category === cat.slug)}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <ProductGrid
        filters={{ search: search || undefined, category: category || undefined, sort: 'latest' }}
        empty={
          isFiltered
            ? {
                title: 'Tidak ada produk yang cocok',
                description: 'Coba kata kunci lain atau pilih kategori yang berbeda.',
                action: (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      updateParams({ q: '', category: '' });
                    }}
                    className="text-sm font-bold text-[#0d6e42] hover:underline"
                  >
                    Hapus filter
                  </button>
                ),
              }
            : { title: 'Belum ada produk', description: 'Produk dari toko UMKM akan tampil di sini.' }
        }
      />
    </div>
  );
}
