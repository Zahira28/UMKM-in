/** Tujuan setelah login dari ?next=, hanya path internal (bukan //host atau URL luar). */
export function readNextPath(fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const next = new URLSearchParams(window.location.search).get('next');
  return next && next.startsWith('/') && !next.startsWith('//') ? next : fallback;
}
