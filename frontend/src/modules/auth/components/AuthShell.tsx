import type { ReactNode } from 'react';

/** Tata letak halaman masuk/daftar: panel hijau merek di kiri, kartu form di kanan. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col md:flex-row bg-[#f6f8f5] min-h-dvh">
      <div className="w-full md:w-1/2 bg-[#0d6e42] text-white p-8 md:p-16 flex flex-col justify-between md:min-h-dvh">
        <span className="text-3xl font-black tracking-tight">UMKM-in</span>
        <div className="max-w-md my-auto space-y-4 py-8">
          <h1 className="text-3xl md:text-5xl font-extrabold leading-tight">Temukan karya lokal, dukung cerita di baliknya.</h1>
          <p className="text-sm md:text-base text-emerald-100/90 leading-relaxed">
            Ruang untuk produk UMKM tumbuh, ditemukan, dan terhubung dengan pelanggan baru.
          </p>
        </div>
        <div className="text-xs text-emerald-200/60 hidden md:block">UMKM-in, Social Commerce dan AI Creative Studio</div>
      </div>

      <div className="w-full md:w-1/2 p-6 md:p-12 flex items-center justify-center">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 md:p-10 shadow-sm border border-gray-100 space-y-6">
          <div>
            <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">{title}</h2>
            <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
