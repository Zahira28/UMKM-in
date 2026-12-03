'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell, ProfileForm, useCurrentUser } from '@/src/modules/auth';
import { ErrorState, Skeleton } from '@/src/components/shared/PageStates';

export default function OnboardingPage() {
  const router = useRouter();
  const { user, isLoggedIn, isReady, query } = useCurrentUser();

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace('/login');
  }, [isReady, isLoggedIn, router]);

  let content: ReactNode;
  if (user) content = <ProfileForm key={user.id} user={user} />;
  else if (isReady && query.isError) content = <ErrorState title="Profil gagal dimuat" error={query.error} onRetry={() => query.refetch()} layout="section" />;
  else
    content = (
      <div role="status" aria-busy="true" className="space-y-4">
        <span className="sr-only">Memuat profil…</span>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );

  return (
    <AuthShell title="Lengkapi profilmu" subtitle="Bantu komunitas mengenal tokomu lebih dekat.">
      {content}
    </AuthShell>
  );
}
