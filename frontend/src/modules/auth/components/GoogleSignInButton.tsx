'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { env } from '@/src/lib/env';
import { useGoogleAuthMutation } from '../api/useAuth';
import type { CurrentUser } from '../schemas/auth.schema';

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
export function GoogleSignInButton({ text, onSuccess }: { text: 'signin_with' | 'signup_with'; onSuccess: (user: CurrentUser) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const googleAuth = useGoogleAuthMutation();
  const clientId = env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  // Pemisah dan ruang tombol baru tampil setelah Google benar-benar merender tombolnya.
  const [isRendered, setIsRendered] = useState(false);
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
              onSuccess: ({ user }) => onSuccessRef.current(user),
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
        setIsRendered(true);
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
      <div className={isRendered ? 'flex items-center gap-3 text-xs text-muted' : 'hidden'}>
        <span className="h-px flex-1 bg-line" />
        atau
        <span className="h-px flex-1 bg-line" />
      </div>
      <div ref={ref} className={`content-enter flex w-full justify-center ${isRendered ? 'min-h-11' : 'h-0 overflow-hidden'}`} aria-busy={googleAuth.isPending} />
    </>
  );
}
