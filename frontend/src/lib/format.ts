// Semua angka, uang, dan tanggal yang tampil ke pengguna lewat sini.
// Nilai kosong tampil sebagai "-" agar terlihat kosong, bukan 0 atau tebakan.
export const LOCALE = 'id-ID';
export const TIME_ZONE = 'Asia/Jakarta';
const MISSING = '-';

type Maybe<T> = T | null | undefined;

export function formatNumber(value: Maybe<number>, maxFractionDigits = 0): string {
  if (value == null || Number.isNaN(value)) return MISSING;
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: maxFractionDigits }).format(value);
}

export function formatCurrency(value: Maybe<number>): string {
  if (value == null || Number.isNaN(value)) return MISSING;
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

/** 0.4 → "400 m", 3.25 → "3,3 km" */
export function formatDistance(km: Maybe<number>): string {
  if (km == null || Number.isNaN(km)) return MISSING;
  if (km < 1) return `${formatNumber(Math.max(Math.round(km * 1000), 1))} m`;
  return `${formatNumber(km, 1)} km`;
}

export function formatDate(value: Maybe<string | number | Date>): string {
  if (value == null || value === '') return MISSING;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return MISSING;
  return new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeZone: TIME_ZONE }).format(date);
}

/**
 * "Baru saja", "5 menit lalu", "3 hari lalu"; lebih dari seminggu memakai tanggal.
 * Hanya dipanggil untuk data yang dimuat di browser, jadi tidak memicu hydration mismatch.
 */
export function formatRelativeTime(value: Maybe<string | number | Date>): string {
  if (value == null || value === '') return MISSING;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return MISSING;
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'Baru saja';
  const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return rtf.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return rtf.format(-hours, 'hour');
  const days = Math.round(hours / 24);
  if (days < 7) return rtf.format(-days, 'day');
  return formatDate(date);
}
