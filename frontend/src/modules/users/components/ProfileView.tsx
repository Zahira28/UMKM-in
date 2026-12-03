'use client';

import Link from 'next/link';
import { LogOut, MapPin, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useCurrentUser, useLogout, useRequireLogin } from '@/src/modules/auth';
import { ProductGrid } from '@/src/modules/products';
import { EmptyState, ErrorState, Skeleton } from '@/src/components/shared/PageStates';
import { ApiError } from '@/src/lib/apiClient';
import { Avatar } from '@/src/components/shared/Avatar';
import { Button, buttonClass } from '@/src/components/shared/Button';
import { WhatsAppIcon } from '@/src/components/shared/WhatsAppIcon';
import { formatNumber } from '@/src/lib/format';
import { buildWhatsAppLink, normalizeWhatsAppNumber } from '@/src/lib/whatsapp';
import { usePublicProfileQuery, useToggleFollowMutation } from '../api/useUsers';
import type { PublicProfile } from '../schemas/user.schema';

function FollowButton({ profile }: { profile: PublicProfile }) {
  const requireLogin = useRequireLogin();
  const followMutation = useToggleFollowMutation(profile.username);
  return (
    <Button
      variant={profile.isFollowing ? 'secondary' : 'primary'}
      pending={followMutation.isPending}
      aria-pressed={profile.isFollowing}
      className="flex-1 sm:flex-none sm:min-w-28"
      onClick={() => {
        if (!requireLogin('mengikuti toko')) return;
        followMutation.mutate(undefined, { onError: (error) => toast.error(error.message) });
      }}
    >
      {profile.isFollowing ? 'Mengikuti' : 'Ikuti'}
    </Button>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <span className="text-sm text-muted">
      <span className="font-semibold text-ink">{formatNumber(value)}</span> {label}
    </span>
  );
}

function ProfileHeaderSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex items-center gap-5">
      <span className="sr-only">Memuat profil…</span>
      <Skeleton className="size-20 !rounded-full md:size-24" />
      <div className="flex-1 space-y-2.5">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-4 w-56" />
      </div>
    </div>
  );
}

export function ProfileView({ username }: { username: string }) {
  const profileQuery = usePublicProfileQuery(username);
  const { user } = useCurrentUser();
  const logout = useLogout();
  const router = useRouter();

  if (profileQuery.isPending) {
    return (
      <div className="flex flex-1 flex-col gap-8">
        <ProfileHeaderSkeleton />
      </div>
    );
  }
  if (profileQuery.isError) {
    if (profileQuery.error instanceof ApiError && profileQuery.error.kind === 'not_found') {
      return (
        <EmptyState
          title="Toko tidak ditemukan"
          description={`Tidak ada toko dengan username @${username}. Mungkin username-nya sudah diganti.`}
          action={
            <Link href="/discover" className={buttonClass({ variant: 'secondary', size: 'sm' })}>
              Jelajahi produk lain
            </Link>
          }
        />
      );
    }
    return <ErrorState title="Profil gagal dimuat" error={profileQuery.error} onRetry={() => profileQuery.refetch()} />;
  }

  const profile = profileQuery.data;
  const isOwn = user?.id === profile.id;
  const waNumber = normalizeWhatsAppNumber(profile.phoneNumber);

  return (
    <div className="flex flex-1 flex-col gap-8">
      <section className="flex flex-col gap-5 border-b border-line pb-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-5">
          <Avatar url={profile.avatarUrl} name={profile.fullName} size="xl" />
          <div className="min-w-0 space-y-2 pt-1">
            <div>
              <h1 className="text-[22px] font-bold leading-tight tracking-[-0.02em] md:text-[26px]">{profile.fullName}</h1>
              <p className="text-sm text-muted break-all">@{profile.username}</p>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <Stat value={profile.productsCount} label="produk" />
              <Stat value={profile.followersCount} label="pengikut" />
              <Stat value={profile.followingCount} label="mengikuti" />
            </div>
            {profile.city && (
              <p className="flex items-center gap-1.5 text-sm text-muted">
                <MapPin className="size-4" aria-hidden />
                {profile.city}
              </p>
            )}
            {profile.bio && <p className="max-w-prose text-sm leading-relaxed whitespace-pre-line">{profile.bio}</p>}
            {isOwn && user && (
              <p className="flex items-center gap-1.5 text-xs text-muted md:hidden">
                <Sparkles className="size-3.5" aria-hidden />
                {formatNumber(user.aiCredits)} kredit AI tersisa
              </p>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          {isOwn ? (
            <>
              <Link href="/onboarding" className={buttonClass({ variant: 'secondary', className: 'flex-1 sm:flex-none' })}>
                Ubah profil
              </Link>
              {/* Di ponsel sidebar tersembunyi, jadi tombol keluar ada di sini. */}
              <Button
                variant="secondary"
                className="flex-1 text-red-600 md:hidden"
                onClick={() => {
                  logout();
                  toast.success('Kamu sudah keluar');
                  router.push('/');
                }}
              >
                <LogOut className="size-4" />
                Keluar
              </Button>
            </>
          ) : (
            <>
              <FollowButton profile={profile} />
              {waNumber && (
                <a
                  href={buildWhatsAppLink(waNumber, `Halo ${profile.fullName}, saya ingin bertanya tentang produk Anda di UMKM-in.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass({ variant: 'secondary', className: 'flex-1 sm:flex-none' })}
                >
                  <WhatsAppIcon className="size-4 text-[#25d366]" />
                  Chat WhatsApp
                </a>
              )}
            </>
          )}
        </div>
      </section>

      <div className="flex flex-1 flex-col gap-4">
        <h2 className="text-lg font-semibold">Produk</h2>
        <ProductGrid
          showSeller={false}
          filters={{ userId: profile.id, sort: 'latest' }}
          empty={
            isOwn
              ? {
                  title: 'Kamu belum mengunggah produk',
                  description: 'Produk yang kamu unggah akan tampil di sini dan di feed.',
                  action: (
                    <Link href="/create" className={buttonClass({ size: 'sm' })}>
                      Unggah produk pertama
                    </Link>
                  ),
                }
              : { title: 'Toko ini belum punya produk', description: 'Ikuti tokonya untuk tahu saat produk baru diunggah.' }
          }
        />
      </div>
    </div>
  );
}
