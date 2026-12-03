'use client';

import type { ReactNode } from 'react';
import { AuthShell, ProfileForm, useRedirectGuest } from '@/src/modules/auth';
import { ErrorState, Skeleton } from '@/src/components/shared/PageStates';

export default function OnboardingPage() {
  const { user, isLoggedIn, isReady, query } = useRedirectGuest('/onboarding');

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
    <AuthShell title="Profil toko" subtitle="Lengkapi profil agar pembeli bisa mengenal dan menghubungi tokomu.">
      {content}
    </AuthShell>
  );
}
