'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthShell, GoogleSignInButton, loginSchema, useLoginMutation, type LoginValues } from '@/src/modules/auth';
import { FormError, SubmitButton, TextField } from '@/src/components/shared/FormField';

export default function LoginPage() {
  const router = useRouter();
  const loginMutation = useLoginMutation();
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { emailOrUsername: '', password: '' },
  });
  const { errors } = form.formState;
  const typed = form.watch('emailOrUsername');

  const onSubmit = form.handleSubmit((values) =>
    loginMutation.mutate(values, {
      onSuccess: ({ user }) => router.replace(user.phoneNumber && user.city ? '/' : '/onboarding'),
    }),
  );

  return (
    <AuthShell title="Selamat datang kembali" subtitle="Masuk untuk melanjutkan menjelajahi produk lokal.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <TextField
          id="emailOrUsername"
          label="Email atau username"
          autoComplete="username"
          placeholder="nama@email.com"
          error={errors.emailOrUsername?.message}
          {...form.register('emailOrUsername')}
        />
        <TextField
          id="password"
          type="password"
          label="Password"
          autoComplete="current-password"
          placeholder="Masukkan password"
          error={errors.password?.message}
          {...form.register('password')}
        />
        <FormError message={loginMutation.error?.message} />
        <SubmitButton pending={loginMutation.isPending} pendingLabel="Memproses…">
          Masuk
        </SubmitButton>
      </form>

      <GoogleSignInButton text="signin_with" onSuccess={() => router.replace('/')} />

      <div className="space-y-2 text-center text-xs text-gray-600 pt-1">
        <p>
          Belum punya akun?{' '}
          <Link href="/signup" className="text-[#138a53] font-bold hover:underline">
            Daftar
          </Link>
        </p>
        <p>
          Sudah daftar tapi belum verifikasi email?{' '}
          <Link
            href={typed.includes('@') ? `/verify-otp?email=${encodeURIComponent(typed.trim())}` : '/verify-otp'}
            className="text-[#138a53] font-bold hover:underline"
          >
            Masukkan kode OTP
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
