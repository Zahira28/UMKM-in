'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Loader2, MapPin, User } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '@/src/lib/apiClient';
import { FormError, SubmitButton, TextAreaField, TextField } from '@/src/components/shared/FormField';
import { Button } from '@/src/components/shared/Button';
import { useUploadImageMutation } from '@/src/modules/products';
import { useUpdateProfileMutation } from '../api/useAuth';
import { profileSchema, type CurrentUser, type ProfileValues } from '../schemas/auth.schema';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

/** Lengkapi profil setelah daftar, sekaligus halaman edit profil. */
export function ProfileForm({ user }: { user: CurrentUser }) {
  const router = useRouter();
  const updateProfile = useUpdateProfileMutation();
  const uploadAvatar = useUploadImageMutation();
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [coords, setCoords] = useState(
    user.latitude != null && user.longitude != null ? { latitude: user.latitude, longitude: user.longitude } : null,
  );
  const [isLocating, setIsLocating] = useState(false);

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    mode: 'onTouched',
    defaultValues: {
      fullName: user.fullName,
      username: user.username,
      city: user.city,
      phoneNumber: user.phoneNumber,
      bio: user.bio,
    },
  });
  const { errors } = form.formState;

  const handleAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error('Ukuran foto maksimal 2 MB');
      return;
    }
    uploadAvatar.mutate(file, {
      onSuccess: (url) => setAvatarUrl(url),
      onError: (error) => toast.error(error.message),
    });
  };

  const handleLocate = () => {
    if (!('geolocation' in navigator)) {
      toast.error('Peramban ini tidak mendukung lokasi.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setIsLocating(false);
      },
      () => {
        toast.error('Izin lokasi ditolak. Aktifkan izin lokasi di peramban lalu coba lagi.');
        setIsLocating(false);
      },
      { timeout: 10_000 },
    );
  };

  const onSubmit = form.handleSubmit((values) =>
    updateProfile.mutate(
      {
        ...values,
        avatarUrl: avatarUrl ?? undefined,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      },
      {
        onSuccess: () => {
          toast.success('Profil disimpan');
          router.replace('/profile');
        },
        onError: (error) => {
          if (error instanceof ApiError && error.kind === 'conflict') form.setError('username', { message: error.message });
        },
      },
    ),
  );

  const topError =
    updateProfile.error instanceof ApiError && updateProfile.error.kind === 'conflict' ? undefined : updateProfile.error?.message;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="flex items-center gap-4 py-1">
        <div className="flex size-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-canvas text-muted ring-1 ring-line">
          {uploadAvatar.isPending ? (
            <Loader2 className="size-5 animate-spin" />
          ) : avatarUrl ? (
            <img src={avatarUrl} alt="Foto profil" className="w-full h-full object-cover" />
          ) : (
            <User className="size-7" strokeWidth={1.5} />
          )}
        </div>
        <div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatar} />
          <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()} disabled={uploadAvatar.isPending}>
            {avatarUrl ? 'Ganti foto profil' : 'Unggah foto profil'}
          </Button>
          <p className="mt-1.5 text-xs text-muted">JPG, PNG, atau WebP, maksimal 2 MB</p>
        </div>
      </div>

      <TextField id="fullName" label="Nama" autoComplete="name" error={errors.fullName?.message} {...form.register('fullName')} />
      <TextField
        id="username"
        label="Username"
        autoComplete="username"
        hint="Dipakai di alamat profil tokomu"
        error={errors.username?.message}
        {...form.register('username')}
      />
      <TextField
        id="city"
        label="Kota"
        autoComplete="address-level2"
        placeholder="Contoh: Yogyakarta"
        error={errors.city?.message}
        {...form.register('city')}
      />

      <div className="space-y-1.5">
        <p className="text-[13px] font-medium">Lokasi toko</p>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" size="sm" onClick={handleLocate} pending={isLocating}>
            {!isLocating && <MapPin className="size-4" />}
            {coords ? 'Perbarui lokasi' : 'Pakai lokasi saat ini'}
          </Button>
          {coords && (
            <span className="inline-flex items-center gap-1.5 text-[13px] text-ink">
              <CheckCircle2 className="size-4 text-brand" aria-hidden />
              Lokasi tersimpan
            </span>
          )}
        </div>
        <p className="text-xs text-muted">Pembeli di sekitarmu akan melihat produkmu di feed Terdekat.</p>
      </div>

      <TextField
        id="phoneNumber"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        label="Nomor WhatsApp"
        placeholder="081234567890"
        hint="Pembeli memesan lewat nomor ini"
        error={errors.phoneNumber?.message}
        {...form.register('phoneNumber')}
      />
      <TextAreaField id="bio" label="Bio" rows={3} placeholder="Ceritakan tokomu secara singkat" error={errors.bio?.message} {...form.register('bio')} />

      <FormError message={topError} />
      <SubmitButton pending={updateProfile.isPending} pendingLabel="Menyimpan…">
        Simpan profil
      </SubmitButton>
    </form>
  );
}
