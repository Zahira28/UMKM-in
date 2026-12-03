import type { Metadata } from 'next';

// Halaman di folder ini adalah client component, jadi judulnya diatur dari layout.
export const metadata: Metadata = { title: 'Profil saya' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
