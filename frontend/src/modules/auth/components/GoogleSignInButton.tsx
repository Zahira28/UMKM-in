'use client';

import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { env } from '@/src/lib/env';
import { useGoogleAuthMutation } from '../api/useAuth';

type GoogleId = {
  initialize: (config: { client_id: string; callback: (res: { credential: string }) => void }) => void;
  renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    const script = existing ?? document.createElement('script');
    script.addEventListener('load', () => resolve());
    script.addEventListener('error', () => reject(new Error('Google tidak dapat dimuat')));
    if (!existing) {
      script.src = SCRIPT_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

/** Tombol resmi Google Identity Services. Tidak tampil jika client ID belum diatur. */
export function GoogleSignInButton({ text, onSuccess }: { text: 'signin_with' | 'signup_with'; onSuccess: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const googleAuth = useGoogleAuthMutation();
  const clientId = env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  // Callback Google dipasang sekali; ref menjaga agar ia selalu memanggil fungsi terbaru.
  const onSuccessRef = useRef(onSuccess);
  const mutateRef = useRef(googleAuth.mutate);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
    mutateRef.current = googleAuth.mutate;
  });

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !ref.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: ({ credential }) =>
            mutateRef.current(credential, {
              onSuccess: () => onSuccessRef.current(),
              onError: (error) => toast.error(error.message),
            }),
        });
        window.google.accounts.id.renderButton(ref.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          width: ref.current.offsetWidth || 320,
        });
      })
      .catch(() => {
        /* Tanpa Google, form email tetap bisa dipakai. */
      });
    return () => {
      cancelled = true;
    };
  }, [clientId, text]);

  if (!clientId) return null;

  return (
    <>
      <div className="relative flex items-center justify-center">
        <div className="border-t border-gray-200 w-full" />
        <span className="bg-white px-3 text-xs text-gray-400 absolute">atau</span>
      </div>
      <div ref={ref} className="flex w-full justify-center min-h-11" aria-busy={googleAuth.isPending} />
    </>
  );
}
