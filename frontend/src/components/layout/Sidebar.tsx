'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Compass, PlusSquare, User as UserIcon, LogOut, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useLogout } from '@/src/modules/auth';
import { formatNumber } from '@/src/lib/format';
import { Skeleton } from '../shared/PageStates';
import { buttonClass } from '../shared/Button';
import { Avatar } from '../shared/Avatar';

export const NAV_ITEMS = [
  { name: 'Beranda', href: '/', icon: Home },
  { name: 'Jelajahi', href: '/discover', icon: Compass },
  { name: 'Unggah', href: '/create', icon: PlusSquare },
  { name: 'Profil', href: '/profile', icon: UserIcon },
];

export function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <Link href="/" className={`text-xl font-bold tracking-[-0.02em] text-ink ${className}`}>
      UMKM<span className="text-brand">-in</span>
    </Link>
  );
}

function UserFooter() {
  const router = useRouter();
  const logout = useLogout();
  const { user, isLoggedIn, isReady } = useCurrentUser();

  if (!isReady || (isLoggedIn && !user)) {
    return (
      <div className="flex items-center gap-3 p-2">
        <Skeleton className="size-9 !rounded-full" />
        <Skeleton className="h-4 flex-1" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-3 p-2">
        <p className="text-[13px] leading-relaxed text-muted">Masuk untuk menyukai, berkomentar, dan mengunggah produk.</p>
        <Link href="/login" className={buttonClass({ className: 'w-full' })}>
          Masuk
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <p className="flex items-center gap-1.5 px-2 pb-1 text-xs text-muted">
        <Sparkles className="size-3.5" aria-hidden />
        {formatNumber(user.aiCredits)} kredit AI tersisa
      </p>
      <div className="flex items-center gap-1">
        <Link href="/profile" className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 transition-colors hover:bg-black/[0.04]">
          <Avatar url={user.avatarUrl} name={user.fullName} size="sm" />
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold">{user.fullName}</span>
            <span className="block truncate text-xs text-muted">@{user.username}</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => {
            logout();
            toast.success('Kamu sudah keluar');
            router.push('/');
          }}
          aria-label="Keluar"
          className="group/logout relative grid size-9 place-items-center rounded-xl text-muted transition-colors hover:bg-red-50 hover:text-red-600 pointer-coarse:size-11"
        >
          <LogOut className="size-4" />
          {/* Tooltip sendiri, pengganti title bawaan browser. */}
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 scale-95 rounded-lg bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 transition-[opacity,scale] duration-150 ease-[var(--ease-out)] group-hover/logout:scale-100 group-hover/logout:opacity-100 group-focus-visible/logout:scale-100 group-focus-visible/logout:opacity-100"
          >
            Keluar
          </span>
        </button>
      </div>
    </div>
  );
}

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 z-30 hidden h-dvh w-60 flex-shrink-0 flex-col justify-between border-r border-line bg-white px-4 py-6 md:flex">
      <div>
        <Wordmark className="mb-8 block px-3" />
        <nav className="space-y-0.5" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  active ? 'bg-brand-soft font-semibold text-ink' : 'font-medium text-muted hover:bg-black/[0.04] hover:text-ink'
                }`}
              >
                <Icon className={`size-[18px] ${active ? 'text-brand' : ''}`} strokeWidth={active ? 2.25 : 1.75} />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-line pt-4">
        <UserFooter />
      </div>
    </aside>
  );
}

/** Navigasi bawah untuk ponsel. */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.name}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] ${active ? 'font-semibold text-ink' : 'font-medium text-muted'}`}
          >
            <Icon className={`size-5 ${active ? 'text-brand' : ''}`} strokeWidth={active ? 2.25 : 1.75} />
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}
