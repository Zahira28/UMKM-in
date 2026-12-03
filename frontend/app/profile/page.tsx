'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/src/modules/auth';
import { ProfileView } from '@/src/modules/users';
import { ErrorState, Skeleton } from '@/src/components/shared/PageStates';

export default function ProfilePage() {
  const router = useRouter();
  const { user, isLoggedIn, isReady, query } = useCurrentUser();

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace('/login');
  }, [isReady, isLoggedIn, router]);

  if (isReady && isLoggedIn && query.isError) {
    return <ErrorState title="Profil gagal dimuat" error={query.error} onRetry={() => query.refetch()} />;
  }
  if (!user) {
    return (
      <div role="status" aria-busy="true" className="max-w-5xl w-full mx-auto">
        <span className="sr-only">Memuat profil…</span>
        <Skeleton className="h-40 w-full !rounded-3xl" />
      </div>
    );
  }
  return <ProfileView username={user.username} />;
}
