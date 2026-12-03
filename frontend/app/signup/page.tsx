'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError } from '@/src/lib/apiClient';
import { AuthShell, GoogleSignInButton, registerSchema, useRegisterMutation, type RegisterValues } from '@/src/modules/auth';
import { FormError, SubmitButton, TextField } from '@/src/components/shared/FormField';

export default function SignupPage() {
  const router = useRouter();
  const registerMutation = useRegisterMutation();
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    registerMutation.mutate(values, {
      onSuccess: () => router.push(`/verify-otp?email=${encodeURIComponent(values.email.trim().toLowerCase())}`),
      onError: (error) => {
        if (error instanceof ApiError && error.kind === 'conflict') form.setError('email', { message: error.message });
      },
    }),
  );

  const topError =
    registerMutation.error instanceof ApiError && registerMutation.error.kind === 'conflict' ? undefined : registerMutation.error?.message;

  return (
    <AuthShell title="Buat akun baru" subtitle="Mulai bagikan dan temukan produk UMKM favoritmu.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <TextField id="fullName" label="Nama lengkap" autoComplete="name" placeholder="Nama lengkapmu" error={errors.fullName?.message} {...form.register('fullName')} />
        <TextField id="email" type="email" label="Email" autoComplete="email" placeholder="nama@email.com" error={errors.email?.message} {...form.register('email')} />
        <TextField
          id="password"
          type="password"
          label="Password"
          autoComplete="new-password"
          placeholder="Minimal 8 karakter"
          error={errors.password?.message}
          {...form.register('password')}
        />
        <TextField
          id="confirmPassword"
          type="password"
          label="Konfirmasi password"
          autoComplete="new-password"
          placeholder="Ulangi password"
          error={errors.confirmPassword?.message}
          {...form.register('confirmPassword')}
        />
        <FormError message={topError} />
        <SubmitButton pending={registerMutation.isPending} pendingLabel="Mendaftarkan…">
          Daftar
        </SubmitButton>
      </form>

      <GoogleSignInButton text="signup_with" onSuccess={(user) => router.replace(user.phoneNumber && user.city ? '/' : '/onboarding')} />

      <p className="text-center text-xs text-muted pt-1">
        Sudah punya akun?{' '}
        <Link href="/login" className="font-semibold text-ink underline underline-offset-2 hover:text-brand">
          Masuk
        </Link>
      </p>
    </AuthShell>
  );
}
