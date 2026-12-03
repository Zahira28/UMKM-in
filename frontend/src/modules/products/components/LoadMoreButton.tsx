'use client';

import { Button } from '@/src/components/shared/Button';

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
      <Button variant="secondary" onClick={onLoadMore} pending={isFetchingNextPage}>
        {isFetchingNextPage ? 'Memuat…' : 'Muat lebih banyak'}
      </Button>
    </div>
  );
}
