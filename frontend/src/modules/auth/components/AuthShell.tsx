import type { ReactNode } from 'react';
import Link from 'next/link';
import { MapPin, MessageCircle, Sparkles } from 'lucide-react';

const POINTS = [
  { icon: MapPin, text: 'Temukan produk dari toko UMKM di sekitarmu' },
  { icon: Sparkles, text: 'Foto studio dan deskripsi produk dibantu AI' },
  { icon: MessageCircle, text: 'Pesan langsung ke penjual lewat WhatsApp' },
];

/** Tata letak halaman masuk/daftar: panel merek di kiri (desktop), form di kanan. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1">
      <aside className="hidden w-[42%] max-w-xl flex-col justify-between bg-brand p-12 text-white lg:flex">
        <Link href="/" className="text-xl font-bold tracking-[-0.02em]">
          UMKM-in
        </Link>
        <div className="space-y-8">
          <p className="max-w-sm text-[30px] font-semibold leading-[1.2] tracking-[-0.02em]">
            Produk lokal yang dekat, cerita yang layak ditemukan.
          </p>
          <ul className="space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[15px] text-white/85">
                <span className="grid size-9 flex-shrink-0 place-items-center rounded-full bg-white/10">
                  <Icon className="size-4" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/50">Social commerce dan AI creative studio untuk UMKM</p>
      </aside>

      <div className="flex flex-1 flex-col bg-white">
        <div className="px-6 pt-6 lg:hidden">
          <Link href="/" className="text-xl font-bold tracking-[-0.02em]">
            UMKM<span className="text-brand">-in</span>
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-10">
          <div className="w-full max-w-sm space-y-7">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-[-0.02em]">{title}</h1>
              <p className="text-sm leading-relaxed text-muted">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
