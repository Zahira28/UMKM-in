import { Suspense } from 'react';
import { VerifyOtpForm } from '@/src/modules/auth';

export default function VerifyOtpPage() {
  return (
    <Suspense>
      <VerifyOtpForm />
    </Suspense>
  );
}
