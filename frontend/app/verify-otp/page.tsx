import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VerifyOtpForm } from '@/src/modules/auth';

export const metadata: Metadata = { title: 'Verifikasi email' };

export default function VerifyOtpPage() {
  return (
    <Suspense>
      <VerifyOtpForm />
    </Suspense>
  );
}
