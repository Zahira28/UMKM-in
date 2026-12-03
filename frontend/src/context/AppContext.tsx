'use client';

// Hanya state UI lintas komponen (modal mana yang terbuka). Data server ada di React Query.
import React, { createContext, useContext, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { Product } from '@/src/modules/products';

interface AppContextType {
  activeCommentProductId: string | null;
  activeDetailProductId: string | null;
  deleteModalProduct: Product | null;
  warningModalConfig: { isOpen: boolean; onConfirm?: () => void } | null;

  openCommentModal: (productId: string) => void;
  closeCommentModal: () => void;
  openDetailModal: (productId: string) => void;
  closeDetailModal: () => void;
  openDeleteModal: (product: Product) => void;
  closeDeleteModal: () => void;
  openWarningModal: (onConfirm: () => void) => void;
  closeWarningModal: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeCommentProductId, setActiveCommentProductId] = useState<string | null>(null);
  const [activeDetailProductId, setActiveDetailProductId] = useState<string | null>(null);
  const [deleteModalProduct, setDeleteModalProduct] = useState<Product | null>(null);
  const [warningModalConfig, setWarningModalConfig] = useState<{ isOpen: boolean; onConfirm?: () => void } | null>(null);

  // Pindah halaman (mis. klik nama toko atau hashtag di dalam modal) menutup semua modal.
  const pathname = usePathname();
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setActiveCommentProductId(null);
    setActiveDetailProductId(null);
    setDeleteModalProduct(null);
    setWarningModalConfig(null);
  }

  return (
    <AppContext.Provider
      value={{
        activeCommentProductId,
        activeDetailProductId,
        deleteModalProduct,
        warningModalConfig,
        openCommentModal: setActiveCommentProductId,
        closeCommentModal: () => setActiveCommentProductId(null),
        openDetailModal: setActiveDetailProductId,
        closeDetailModal: () => setActiveDetailProductId(null),
        openDeleteModal: setDeleteModalProduct,
        closeDeleteModal: () => setDeleteModalProduct(null),
        openWarningModal: (onConfirm) => setWarningModalConfig({ isOpen: true, onConfirm }),
        closeWarningModal: () => setWarningModalConfig(null),
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
}
