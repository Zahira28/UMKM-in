'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { FormError, SubmitButton, TextField } from '@/src/components/shared/FormField';
import { useResendOtpMutation, useVerifyOtpMutation } from '../api/useAuth';
import { otpSchema } from '../schemas/auth.schema';
import { AuthShell } from './AuthShell';

const RESEND_COOLDOWN_S = 60;

const verifySchema = otpSchema.extend({ email: z.email('Format email belum benar') });
type VerifyValues = z.infer<typeof verifySchema>;

export function VerifyOtpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const emailFromUrl = params.get('email') ?? '';
  const verifyMutation = useVerifyOtpMutation();
  const resendMutation = useResendOtpMutation();
  // Kode pertama baru saja dikirim saat daftar, jadi tombol kirim ulang menunggu dulu.
  const [cooldown, setCooldown] = useState(emailFromUrl ? RESEND_COOLDOWN_S : 0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const form = useForm<VerifyValues>({
    resolver: zodResolver(verifySchema),
    mode: 'onTouched',
    defaultValues: { email: emailFromUrl, otpCode: '' },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    verifyMutation.mutate(values, {
      onSuccess: () => {
        toast.success('Email terverifikasi');
        router.replace('/onboarding');
      },
    }),
  );

  const handleResend = async () => {
    const ok = await form.trigger('email');
    if (!ok) return;
    resendMutation.mutate(form.getValues('email').trim().toLowerCase(), {
      onSuccess: () => {
        toast.success('Kode baru sudah dikirim ke email');
        setCooldown(RESEND_COOLDOWN_S);
      },
      onError: (error) => toast.error(error.message),
    });
  };

  return (
    <AuthShell title="Verifikasi email" subtitle="Masukkan 6 angka kode OTP yang kami kirim ke email kamu. Kode berlaku 10 menit.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <TextField id="email" type="email" label="Email" autoComplete="email" error={errors.email?.message} {...form.register('email')} />
        <TextField
          id="otpCode"
          label="Kode OTP"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="123456"
          className="text-center text-lg font-semibold tracking-[0.5em]"
          error={errors.otpCode?.message}
          {...form.register('otpCode')}
        />
        <FormError message={verifyMutation.error?.message} />
        <SubmitButton pending={verifyMutation.isPending} pendingLabel="Memverifikasi…">
          Verifikasi
        </SubmitButton>
      </form>

      <div className="space-y-2 text-center text-xs text-muted">
        <p>
          Tidak menerima kode? Periksa folder spam, atau{' '}
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || resendMutation.isPending}
            className="font-semibold text-ink underline underline-offset-2 hover:text-brand disabled:text-muted disabled:no-underline"
          >
            {resendMutation.isPending ? 'mengirim…' : cooldown > 0 ? `kirim ulang dalam ${cooldown} detik` : 'kirim ulang kode'}
          </button>
        </p>
        <p>
          <Link href="/login" className="font-semibold text-ink underline underline-offset-2 hover:text-brand">
            Kembali ke halaman masuk
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
