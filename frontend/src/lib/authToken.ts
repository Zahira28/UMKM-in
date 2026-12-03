// Token JWT disimpan di localStorage. useSyncExternalStore membuat komponen ikut ter-render ulang
// saat token berubah (login, logout, token kedaluwarsa) tanpa hydration mismatch.
import { useSyncExternalStore } from 'react';

const KEY = 'umkmin_token';
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(KEY);
}

export function setToken(token: string) {
  window.localStorage.setItem(KEY, token);
  notify();
}

export function clearToken() {
  window.localStorage.removeItem(KEY);
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** Token saat ini; null di server dan pada render pertama di browser. */
export function useToken(): string | null {
  return useSyncExternalStore(subscribe, getToken, () => null);
}

/** false selama render server dan hidrasi, true setelah komponen terpasang di browser. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
