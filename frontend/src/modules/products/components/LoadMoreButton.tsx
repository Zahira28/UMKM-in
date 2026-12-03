'use client';

import { Loader2 } from 'lucide-react';

export function LoadMoreButton({
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
}: {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
}) {
  if (!hasNextPage) return null;
  return (
    <div className="flex justify-center pt-2">
      <button
        type="button"
        onClick={() => {
          if (!isFetchingNextPage) onLoadMore();
        }}
        disabled={isFetchingNextPage}
        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-xs font-bold text-gray-800 transition-colors hover:bg-gray-50 disabled:opacity-60"
      >
        {isFetchingNextPage && <Loader2 className="size-4 animate-spin" />}
        {isFetchingNextPage ? 'Memuat…' : 'Muat lebih banyak'}
      </button>
    </div>
  );
}
