import { useSyncExternalStore } from 'react';

/** false di server dan saat hidrasi; hanya untuk perilaku, bukan tata letak (pakai CSS untuk itu). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
