'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Sidebar, { MobileNav } from './Sidebar';
import CommentsModal from '../feed/CommentsModal';
import DeleteModal from '../modals/DeleteModal';
import WarningModal from '../modals/WarningModal';
import ProductDetailModal from '../modals/ProductDetailModal';

const AUTH_PAGES = ['/login', '/signup', '/verify-otp', '/onboarding'];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (AUTH_PAGES.includes(pathname)) {
    return <main className="flex flex-1 flex-col bg-[#f6f8f5]">{children}</main>;
  }

  return (
    <div className="flex flex-1 bg-[#f6f8f5] text-gray-900 font-sans">
      <Sidebar />
      <div className="flex flex-1 min-w-0 flex-col">
        <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#e5e8e3] px-4 py-3">
          <Link href="/" className="text-xl font-black text-[#0d6e42] tracking-tight">
            UMKM-in
          </Link>
        </header>
        <main className="flex flex-1 min-w-0 flex-col w-full max-w-7xl mx-auto p-4 pb-24 md:p-10">{children}</main>
      </div>
      <MobileNav />

      <ProductDetailModal />
      <CommentsModal />
      <DeleteModal />
      <WarningModal />
    </div>
  );
}
