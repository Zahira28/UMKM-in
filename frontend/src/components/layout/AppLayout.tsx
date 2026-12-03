'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Sidebar, { MobileNav, Wordmark } from './Sidebar';
import CommentsModal from '../feed/CommentsModal';
import DeleteModal from '../modals/DeleteModal';
import WarningModal from '../modals/WarningModal';
import ProductDetailModal from '../modals/ProductDetailModal';

const AUTH_PAGES = ['/login', '/signup', '/verify-otp', '/onboarding'];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (AUTH_PAGES.includes(pathname)) {
    return <main className="flex flex-1 flex-col">{children}</main>;
  }

  return (
    <div className="flex flex-1">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-white/90 px-4 py-3 backdrop-blur md:hidden">
          <Wordmark />
        </header>
        <main className="mx-auto flex w-full max-w-6xl min-w-0 flex-1 flex-col px-4 pt-6 pb-24 md:px-10 md:pt-10 md:pb-12">{children}</main>
      </div>
      <MobileNav />

      <ProductDetailModal />
      <CommentsModal />
      <DeleteModal />
      <WarningModal />
    </div>
  );
}
