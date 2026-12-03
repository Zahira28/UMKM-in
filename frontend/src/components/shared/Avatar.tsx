import { User } from 'lucide-react';

const SIZES = {
  xs: 'size-7',
  sm: 'size-9',
  md: 'size-10',
  xl: 'size-20 md:size-24',
} as const;

/** Foto profil bulat; inisial nama bila belum ada foto. */
export function Avatar({ url, name, size = 'md' }: { url?: string | null; name: string; size?: keyof typeof SIZES }) {
  const initial = name.trim().charAt(0).toUpperCase();
  return (
    <span className={`${SIZES[size]} inline-flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-brand`}>
      {url ? (
        <img src={url} alt={name} className="size-full object-cover" />
      ) : initial ? (
        <span className={`font-semibold ${size === 'xl' ? 'text-2xl' : 'text-[13px]'}`} aria-label={name}>
          {initial}
        </span>
      ) : (
        <User className="size-1/2" aria-hidden />
      )}
    </span>
  );
}
