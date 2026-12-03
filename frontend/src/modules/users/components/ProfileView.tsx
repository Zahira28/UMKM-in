'use client';

import Link from 'next/link';
import { Loader2, MapPin, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useRequireLogin } from '@/src/modules/auth';
import { ProductGrid } from '@/src/modules/products';
import { ErrorState, Skeleton } from '@/src/components/shared/PageStates';
import { formatNumber } from '@/src/lib/format';
import { buildWhatsAppLink, normalizeWhatsAppNumber } from '@/src/lib/whatsapp';
import { usePublicProfileQuery, useToggleFollowMutation } from '../api/useUsers';
import type { PublicProfile } from '../schemas/user.schema';

function FollowButton({ profile }: { profile: PublicProfile }) {
  const requireLogin = useRequireLogin();
  const followMutation = useToggleFollowMutation(profile.username);
  return (
    <button
      type="button"
      onClick={() => {
        if (!requireLogin('mengikuti toko')) return;
        followMutation.mutate(undefined, { onError: (error) => toast.error(error.message) });
      }}
      disabled={followMutation.isPending}
      aria-pressed={profile.isFollowing}
      className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all shadow-2xs disabled:opacity-70 ${
        profile.isFollowing
          ? 'bg-white border border-gray-200 text-gray-800 hover:bg-gray-50'
          : 'bg-[#0d6e42] hover:bg-[#095432] text-white'
      }`}
    >
      {followMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {profile.isFollowing ? 'Mengikuti' : 'Ikuti'}
    </button>
  );
}

function ProfileHeaderSkeleton() {
  return (
    <div role="status" aria-busy="true" className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm flex items-center gap-6">
      <span className="sr-only">Memuat profil…</span>
      <Skeleton className="w-24 h-24 md:w-28 md:h-28 !rounded-full flex-shrink-0" />
      <div className="flex-1 space-y-3">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
  );
}

export function ProfileView({ username }: { username: string }) {
  const profileQuery = usePublicProfileQuery(username);
  const { user } = useCurrentUser();

  if (profileQuery.isPending) {
    return (
      <div className="flex flex-1 flex-col gap-8 max-w-5xl w-full mx-auto">
        <ProfileHeaderSkeleton />
      </div>
    );
  }
  if (profileQuery.isError) {
    return <ErrorState title="Profil gagal dimuat" error={profileQuery.error} onRetry={() => profileQuery.refetch()} />;
  }

  const profile = profileQuery.data;
  const isOwn = user?.id === profile.id;
  const waNumber = normalizeWhatsAppNumber(profile.phoneNumber);

  return (
    <div className="flex flex-1 flex-col gap-8 max-w-5xl w-full mx-auto">
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="w-24 h-24 md:w-28 md:h-28 rounded-full bg-[#e6f4ea] overflow-hidden border-2 border-gray-100 flex-shrink-0 flex items-center justify-center">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={profile.fullName} className="w-full h-full object-cover" />
            ) : (
              <UserIcon className="w-10 h-10 text-[#0d6e42]" aria-hidden />
            )}
          </div>

          <div className="space-y-2">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight break-all">{profile.username}</h1>
              <p className="text-sm font-bold text-gray-800 mt-0.5">{profile.fullName}</p>
            </div>
            {profile.city && (
              <p className="flex items-center gap-1 text-xs text-gray-500">
                <MapPin className="w-3.5 h-3.5" aria-hidden />
                {profile.city}
              </p>
            )}
            {profile.bio && <p className="text-sm text-gray-600 max-w-lg leading-relaxed whitespace-pre-line">{profile.bio}</p>}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-gray-600 pt-1">
              <span>{formatNumber(profile.productsCount)} Produk</span>
              <span>{formatNumber(profile.followersCount)} Pengikut</span>
              <span>{formatNumber(profile.followingCount)} Mengikuti</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 self-stretch md:self-start">
          {isOwn ? (
            <Link
              href="/onboarding"
              className="px-5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 hover:bg-gray-50 transition-colors shadow-2xs text-center flex-1 md:flex-none"
            >
              Edit profil
            </Link>
          ) : (
            <>
              <FollowButton profile={profile} />
              {waNumber && (
                <a
                  href={buildWhatsAppLink(waNumber, `Halo ${profile.fullName}, saya ingin bertanya tentang produk Anda di UMKM-in.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 bg-emerald-50 text-[#0d6e42] hover:bg-emerald-100 rounded-xl text-xs font-bold transition-colors"
                >
                  Chat WhatsApp
                </a>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4">
        <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">Produk</h2>
        <ProductGrid
          filters={{ userId: profile.id, sort: 'latest' }}
          empty={
            isOwn
              ? {
                  title: 'Kamu belum mengunggah produk',
                  description: 'Produk yang kamu unggah akan tampil di sini dan di feed.',
                  action: (
                    <Link href="/create" className="text-sm font-bold text-[#0d6e42] hover:underline">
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
