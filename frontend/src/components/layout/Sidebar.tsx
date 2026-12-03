'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Compass, PlusSquare, User as UserIcon, LogOut, LogIn, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useLogout } from '@/src/modules/auth';
import { formatNumber } from '@/src/lib/format';
import { Skeleton } from '../shared/PageStates';

const NAV_ITEMS = [
  { name: 'Beranda', href: '/', icon: Home },
  { name: 'Discover', href: '/discover', icon: Compass },
  { name: 'Create', href: '/create', icon: PlusSquare },
  { name: 'Profil', href: '/profile', icon: UserIcon },
];

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}

function UserFooter() {
  const router = useRouter();
  const logout = useLogout();
  const { user, isLoggedIn, isReady } = useCurrentUser();

  if (!isReady || (isLoggedIn && !user)) {
    return (
      <div className="flex items-center gap-3 px-2 py-2">
        <Skeleton className="w-10 h-10 !rounded-full" />
        <Skeleton className="h-4 flex-1" />
      </div>
    );
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="flex items-center justify-center gap-2 w-full py-3 bg-[#0d6e42] hover:bg-[#095432] text-white rounded-xl text-sm font-bold transition-colors"
      >
        <LogIn className="w-4 h-4" />
        Masuk
      </Link>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 px-2 text-[11px] font-semibold text-gray-500">
        <Sparkles className="w-3.5 h-3.5 text-[#0d6e42]" aria-hidden />
        Kredit AI tersisa {formatNumber(user.aiCredits)}
      </div>
      <div className="flex items-center gap-1">
        <Link href="/profile" className="flex flex-1 min-w-0 items-center gap-3 px-2 py-2 rounded-xl hover:bg-gray-50 transition-colors group">
          <div className="w-10 h-10 rounded-full overflow-hidden bg-[#e6f4ea] border border-gray-200 flex-shrink-0 flex items-center justify-center">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
            ) : (
              <UserIcon className="w-5 h-5 text-[#0d6e42]" />
            )}
          </div>
          <div className="overflow-hidden">
            <h4 className="text-xs font-bold text-gray-900 group-hover:text-[#0d6e42] truncate">{user.username}</h4>
            <p className="text-[11px] text-gray-400 truncate">Akun saya</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => {
            logout();
            toast.success('Kamu sudah keluar');
            router.push('/');
          }}
          aria-label="Keluar"
          title="Keluar"
          className="p-2.5 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex w-64 bg-white border-r border-[#e5e8e3] flex-col justify-between p-6 sticky top-0 h-dvh z-30 flex-shrink-0">
      <div>
        <div className="mb-8 px-2">
          <Link href="/" className="text-2xl font-black text-[#0d6e42] tracking-tight">
            UMKM-in
          </Link>
        </div>

        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-150 ${
                  active
                    ? 'bg-[#e6f4ea] text-[#0d6e42] font-semibold shadow-xs'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900 font-medium'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-[#0d6e42]' : 'text-gray-500'}`} />
                <span className="text-sm">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-gray-100">
        <UserFooter />
      </div>
    </aside>
  );
}

/** Navigasi bawah untuk layar ponsel. */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigasi utama"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#e5e8e3] grid grid-cols-4 pb-[env(safe-area-inset-bottom)]"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.name}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-14 text-[11px] font-semibold ${
              active ? 'text-[#0d6e42]' : 'text-gray-500'
            }`}
          >
            <Icon className="w-5 h-5" />
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}
