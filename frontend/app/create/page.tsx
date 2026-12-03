'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/src/modules/auth';
import { ProductForm } from '@/src/modules/products';
import { Skeleton } from '@/src/components/shared/PageStates';

export default function CreatePage() {
  const router = useRouter();
  const { isLoggedIn, isReady } = useCurrentUser();

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace('/login');
  }, [isReady, isLoggedIn, router]);

  return (
    <div className="space-y-6 max-w-2xl w-full mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Create</h1>
        <p className="text-sm text-gray-500 mt-1">Bagikan produk lokalmu kepada komunitas.</p>
      </div>
      {isReady && isLoggedIn ? <ProductForm /> : <Skeleton className="h-[480px] w-full !rounded-3xl" />}
    </div>
  );
}
