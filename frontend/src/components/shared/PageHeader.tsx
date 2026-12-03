import type { ReactNode } from 'react';

/** Judul halaman yang sama di semua layar: judul, deskripsi singkat, dan aksi opsional. */
export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="space-y-1">
        <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] md:text-[28px]">{title}</h1>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
