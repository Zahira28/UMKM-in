import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Providers } from './Providers';
import AppLayout from '../src/components/layout/AppLayout';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  // Halaman anak cukup mengisi `title`, hasilnya "Jelajahi | UMKM-in".
  title: {
    template: '%s | UMKM-in',
    default: 'UMKM-in | Produk UMKM lokal di sekitarmu',
  },
  description: 'Temukan produk UMKM lokal di sekitarmu dan pesan langsung lewat WhatsApp.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${jakarta.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-canvas font-sans text-ink">
        <Providers>
          <AppLayout>{children}</AppLayout>
        </Providers>
      </body>
    </html>
  );
}
