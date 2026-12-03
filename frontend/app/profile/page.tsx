'use client';

import { useRedirectGuest } from '@/src/modules/auth';
import { ProfileView } from '@/src/modules/users';
import { ErrorState, Skeleton } from '@/src/components/shared/PageStates';

export default function ProfilePage() {
  const { user, isLoggedIn, isReady, query } = useRedirectGuest('/profile');

  if (isReady && isLoggedIn && query.isError) {
    return <ErrorState title="Profil gagal dimuat" error={query.error} onRetry={() => query.refetch()} />;
  }
  if (!user) {
    return (
      <div role="status" aria-busy="true" className="flex items-center gap-5">
        <span className="sr-only">Memuat profil…</span>
        <Skeleton className="size-20 !rounded-full md:size-24" />
        <Skeleton className="h-6 w-48" />
      </div>
    );
  }
  return <ProfileView username={user.username} />;
}
