'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Loader2, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import PostCard from '@/src/components/feed/PostCard';
import { EmptyState, ErrorState, Skeleton } from '@/src/components/shared/PageStates';
import { Button, buttonClass } from '@/src/components/shared/Button';
import { useCurrentUser } from '@/src/modules/auth';
import { useProductsInfiniteQuery } from '../api/useProducts';
import { LoadMoreButton } from './LoadMoreButton';

function readCoord(value: string | null): number | undefined {
  if (value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function getBrowserLocation(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Peramban ini tidak mendukung lokasi.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => reject(new Error('Izin lokasi ditolak. Aktifkan izin lokasi di peramban lalu coba lagi.')),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    );
  });
}

/** Feed beranda: Terbaru atau Terdekat (hyperlocal). Pilihan tersimpan di URL. */
export function ProductFeed() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useCurrentUser();
  const [isLocating, setIsLocating] = useState(false);

  const latitude = readCoord(params.get('lat'));
  const longitude = readCoord(params.get('lng'));
  const isNearest = params.get('sort') === 'nearest' && latitude !== undefined && longitude !== undefined;

  const query = useProductsInfiniteQuery(
    isNearest ? { sort: 'nearest', latitude, longitude } : { sort: 'latest' },
  );

  const showLatest = () => router.replace(pathname, { scroll: false });

  const showNearest = async () => {
    setIsLocating(true);
    try {
      // Lokasi toko pengguna dipakai jika ada; jika tidak, minta lokasi peramban.
      const coords =
        user?.latitude != null && user?.longitude != null
          ? { latitude: user.latitude, longitude: user.longitude }
          : await getBrowserLocation();
      const sp = new URLSearchParams({
        sort: 'nearest',
        lat: coords.latitude.toFixed(5),
        lng: coords.longitude.toFixed(5),
      });
      router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Lokasi tidak dapat dibaca.');
    } finally {
      setIsLocating(false);
    }
  };

  const tabClass = (active: boolean) =>
    `inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold transition-colors pointer-coarse:h-10 ${
      active ? 'bg-white text-ink shadow-[0_1px_2px_rgba(27,29,25,0.08)]' : 'text-muted hover:text-ink'
    }`;

  let content: ReactNode;
  if (query.isPending) {
    content = (
      <div role="status" aria-busy="true" className="space-y-6">
        <span className="sr-only">Memuat feed…</span>
        {[0, 1].map((i) => (
          <div key={i} className="mx-auto w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-white">
            <div className="flex items-center gap-3 px-4 py-3">
              <Skeleton className="size-9 !rounded-full" />
              <Skeleton className="h-3.5 w-36" />
            </div>
            <Skeleton className="aspect-square w-full !rounded-none" />
            <div className="space-y-2 p-4">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3.5 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  } else if (query.isError) {
    content = <ErrorState title="Feed gagal dimuat" error={query.error} onRetry={() => query.refetch()} />;
  } else {
    const products = query.data.pages.flatMap((page) => page.items);
    content =
      products.length === 0 ? (
        <EmptyState
          title={isNearest ? 'Belum ada produk di sekitarmu' : 'Belum ada produk'}
          description={
            isNearest
              ? 'Toko di sekitarmu belum mengunggah produk. Lihat produk terbaru dari semua toko.'
              : 'Jadilah toko pertama yang membagikan produknya.'
          }
          action={
            isNearest ? (
              <Button variant="secondary" size="sm" onClick={showLatest}>
                Lihat produk terbaru
              </Button>
            ) : (
              <Link href="/create" className={buttonClass({ size: 'sm' })}>
                Unggah produk
              </Link>
            )
          }
        />
      ) : (
        <div className="content-enter space-y-6">
          {products.map((product) => (
            <PostCard key={product.id} product={product} />
          ))}
          <LoadMoreButton
            hasNextPage={query.hasNextPage}
            isFetchingNextPage={query.isFetchingNextPage}
            onLoadMore={() => query.fetchNextPage()}
          />
        </div>
      );
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="mx-auto w-full max-w-xl">
      <div className="inline-flex gap-1 rounded-xl bg-black/[0.05] p-1" role="tablist" aria-label="Urutan feed">
        <button type="button" role="tab" aria-selected={!isNearest} onClick={showLatest} className={tabClass(!isNearest)}>
          Terbaru
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isNearest}
          onClick={showNearest}
          disabled={isLocating}
          className={tabClass(isNearest)}
        >
          {isLocating ? <Loader2 className="size-3.5 animate-spin" /> : <MapPin className="size-3.5" />}
          Terdekat
        </button>
      </div>
      </div>
      {content}
    </div>
  );
}
