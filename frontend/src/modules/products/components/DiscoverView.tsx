'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { Button } from '@/src/components/shared/Button';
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
  // URL berubah dari luar (klik hashtag, tombol kembali): kolom pencarian ikut.
  const [lastSearch, setLastSearch] = useState(search);
  if (search !== lastSearch) {
    setLastSearch(search);
    setSearchInput(search);
  }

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
    `h-9 rounded-full border px-4 text-[13px] font-medium whitespace-nowrap transition-colors pointer-coarse:h-11 ${
      active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-[#d0d0c9]'
    }`;

  const isFiltered = !!search || !!category;

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
          <label htmlFor="discover-search" className="sr-only">
            Cari produk
          </label>
          <input
            id="discover-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama atau deskripsi produk"
            className="h-12 w-full rounded-xl border border-line bg-white pr-12 pl-11 text-sm placeholder:text-muted/70 transition-colors focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => {
                setSearchInput('');
                document.getElementById('discover-search')?.focus();
              }}
              className="menu-enter absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted transition-[color,background-color,scale] hover:bg-canvas hover:text-ink active:scale-[0.94] pointer-coarse:size-10"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden" aria-label="Filter kategori">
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
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSearchInput('');
                      updateParams({ q: '', category: '' });
                    }}
                  >
                    Hapus filter
                  </Button>
                ),
              }
            : { title: 'Belum ada produk', description: 'Produk dari toko UMKM akan tampil di sini.' }
        }
      />
    </div>
  );
}
