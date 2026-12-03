'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Upload, Sparkles, Wand2, X } from 'lucide-react';
import { toast } from 'sonner';
import AICreativeStudioModal from '@/src/components/ai/AICreativeStudioModal';
import AICaptionPreview from '@/src/components/ai/AICaptionPreview';
import { useImproveCaptionPreview } from '@/src/hooks/useImproveCaptionPreview';
import { FieldShell, FormError, TextAreaField, TextField, borderClass } from '@/src/components/shared/FormField';
import { Button } from '@/src/components/shared/Button';
import { NumberInput } from '@/src/components/shared/NumberInput';
import { useCategoriesQuery, useCreateProductMutation, useUpdateProductMutation, useUploadImageMutation } from '../api/useProducts';
import { PRODUCT_UNITS, joinHashtags, productFormSchema, type Product, type ProductFormValues } from '../schemas/product.schema';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

type ImageState = {
  /** Foto baru dari perangkat yang belum diunggah. */
  file: File | null;
  /** URL pratinjau lokal (object URL) untuk `file`. */
  localUrl: string | null;
  /** URL yang sudah ada di server (dari produk lama atau dari AI Studio). */
  rawImageUrl: string;
  studioImageUrl: string;
};

export function ProductForm({ product }: { product?: Product }) {
  const isEdit = !!product;
  const router = useRouter();
  const categoriesQuery = useCategoriesQuery();
  const uploadMutation = useUploadImageMutation();
  const createMutation = useCreateProductMutation();
  const updateMutation = useUpdateProductMutation(product?.id ?? '');
  const saveMutation = isEdit ? updateMutation : createMutation;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<ImageState>({
    file: null,
    localUrl: null,
    rawImageUrl: product?.rawImageUrl ?? '',
    studioImageUrl: product?.studioImageUrl ?? '',
  });
  const [imageError, setImageError] = useState<string | null>(null);
  const [hashtags, setHashtags] = useState<string[]>(product?.hashtags ?? []);
  const [aiStudioOpen, setAiStudioOpen] = useState(false);

  // Bebaskan object URL lama agar memori tidak bocor.
  useEffect(() => {
    const url = image.localUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [image.localUrl]);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    mode: 'onTouched',
    defaultValues: {
      name: product?.title ?? '',
      categoryId: product?.categoryId ?? null,
      price: product?.price ?? null,
      unit: product?.unit ?? '',
      description: product?.caption ?? '',
    },
  });
  const { errors } = form.formState;
  const description = form.watch('description');

  const categoryName = (id: number | null) => categoriesQuery.data?.find((c) => c.id === id)?.name ?? '';

  const { isImproving, aiPreview, generatePreview, regeneratePreview, applyPreview, cancelPreview } = useImproveCaptionPreview({
    onApply: (preview) => {
      form.setValue('description', preview.description, { shouldDirty: true, shouldValidate: true });
      setHashtags(preview.hashtags);
    },
  });

  const getCaptionInput = () => {
    const v = form.getValues();
    return { name: v.name, category: categoryName(v.categoryId), price: v.price ?? 0, description: v.description };
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      setImageError('Gunakan foto JPG, PNG, atau WebP');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError('Ukuran foto maksimal 5 MB');
      return;
    }
    setImageError(null);
    setImage({ file, localUrl: URL.createObjectURL(file), rawImageUrl: '', studioImageUrl: '' });
  };

  const previewUrl = image.studioImageUrl || image.localUrl || image.rawImageUrl;
  const isUploading = uploadMutation.isPending;
  const isSaving = isUploading || saveMutation.isPending;

  const onSubmit = form.handleSubmit(async (values) => {
    if (!image.file && !image.rawImageUrl) {
      setImageError('Unggah foto produk dulu');
      return;
    }
    try {
      let rawImageUrl = image.rawImageUrl;
      if (image.file && !rawImageUrl) {
        rawImageUrl = await uploadMutation.mutateAsync(image.file);
        setImage((prev) => ({ ...prev, rawImageUrl }));
      }
      await saveMutation.mutateAsync({
        name: values.name.trim(),
        categoryId: values.categoryId as number,
        price: values.price as number,
        unit: values.unit,
        description: joinHashtags(values.description, hashtags),
        rawImageUrl,
        studioImageUrl: image.studioImageUrl,
      });
      toast.success(isEdit ? 'Perubahan disimpan' : 'Produk diterbitkan');
      router.push(isEdit ? '/profile' : '/');
    } catch {
      // Pesan error tampil di atas tombol simpan; isian form tetap utuh.
    }
  });

  const submitError = uploadMutation.error?.message ?? saveMutation.error?.message;

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="space-y-8">
        <section className="space-y-3">
          <h2 className="text-[15px] font-semibold">Foto produk</h2>
          <input type="file" ref={fileInputRef} onChange={handleImagePick} accept={IMAGE_TYPES.join(',')} className="hidden" aria-label="Pilih foto produk" />

          {previewUrl ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-line bg-white sm:w-64">
                <img key={previewUrl} src={previewUrl} alt="Pratinjau foto produk" className="content-enter size-full object-contain" />
                {image.studioImageUrl && (
                  <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-semibold backdrop-blur">
                    <Sparkles className="size-3 text-brand" aria-hidden />
                    Foto studio AI
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-2 sm:pt-1">
                <Button
                  variant={image.studioImageUrl ? 'secondary' : 'primary'}
                  onClick={() => setAiStudioOpen(true)}
                  disabled={!image.file || !image.localUrl}
                >
                  <Sparkles className="size-4" />
                  {image.studioImageUrl && image.file ? 'Ganti latar studio' : 'Jadikan foto studio'}
                </Button>
                <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="size-4" />
                  Ganti foto
                </Button>
                <p className="max-w-56 text-xs leading-relaxed text-muted">
                  {image.file
                    ? 'AI menghapus latar foto dan menggantinya dengan latar studio.'
                    : 'Pilih foto baru untuk memakai foto studio AI.'}
                </p>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`group flex min-h-56 w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-white p-6 text-center transition-colors duration-150 ${
                imageError ? 'border-red-400' : 'border-[#cfcfc8] hover:border-brand hover:bg-brand-soft/40'
              }`}
            >
              <span className="grid size-11 place-items-center rounded-full bg-brand-soft text-brand transition-transform duration-200 ease-out group-hover:-translate-y-0.5">
                <Upload className="size-5" />
              </span>
              <span className="space-y-0.5">
                <span className="block text-sm font-semibold">Pilih foto produk</span>
                <span className="block text-xs text-muted">JPG, PNG, atau WebP, maksimal 5 MB</span>
              </span>
            </button>
          )}
          {imageError && (
            <p role="alert" className="text-xs text-red-600">
              {imageError}
            </p>
          )}
        </section>

        {/* Informasi produk */}
        <section className="space-y-5 border-t border-line pt-8">
          <h2 className="text-[15px] font-semibold">Informasi produk</h2>

          <TextField id="name" label="Nama produk" placeholder="Contoh: Cookies gula aren" error={errors.name?.message} {...form.register('name')} />

          <Controller
            control={form.control}
            name="categoryId"
            render={({ field }) => (
              <FieldShell id="categoryId" label="Kategori" error={errors.categoryId?.message}>
                <select
                  id="categoryId"
                  value={field.value ?? ''}
                  onChange={(e) => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                  onBlur={field.onBlur}
                  disabled={categoriesQuery.isPending}
                  aria-invalid={!!errors.categoryId}
                  className={`h-11 w-full appearance-none rounded-xl border bg-white bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%236b6e66' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")] bg-[position:right_0.85rem_center] bg-no-repeat pr-10 pl-3.5 text-sm transition-colors focus:outline-none disabled:bg-canvas ${borderClass(errors.categoryId?.message)}`}
                >
                  <option value="">{categoriesQuery.isPending ? 'Memuat kategori…' : 'Pilih kategori'}</option>
                  {categoriesQuery.data?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {categoriesQuery.isError && (
                  <button type="button" onClick={() => categoriesQuery.refetch()} className="text-xs font-semibold underline underline-offset-2">
                    Kategori gagal dimuat, coba lagi
                  </button>
                )}
              </FieldShell>
            )}
          />

          <div className="grid grid-cols-[1.6fr_1fr] gap-3">
          <Controller
            control={form.control}
            name="price"
            render={({ field }) => (
              <FieldShell id="price" label="Harga" error={errors.price?.message}>
                <NumberInput
                  id="price"
                  ref={field.ref}
                  prefix="Rp"
                  placeholder="35.000"
                  value={field.value ?? null}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={!!errors.price}
                  describedBy={errors.price ? 'price-error' : undefined}
                />
              </FieldShell>
            )}
          />

            <FieldShell id="unit" label="Satuan" error={errors.unit?.message}>
              <select
                id="unit"
                aria-invalid={!!errors.unit}
                className={`h-11 w-full appearance-none rounded-xl border bg-white bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%236b6e66' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")] bg-[position:right_0.85rem_center] bg-no-repeat pr-10 pl-3.5 text-sm transition-colors focus:outline-none disabled:bg-canvas ${borderClass(errors.unit?.message)}`}
                {...form.register('unit')}
              >
                <option value="">Pilih satuan</option>
                {PRODUCT_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </FieldShell>
          </div>

          <div className="space-y-2">
            <TextAreaField
              id="description"
              label="Deskripsi"
              rows={5}
              placeholder="Ceritakan produk, bahan, dan keunikannya"
              error={errors.description?.message}
              {...form.register('description')}
            />

            {hashtags.length > 0 && (
              <div className="flex flex-wrap gap-1.5" aria-label="Hashtag">
                {hashtags.map((tag) => (
                  <span key={tag} className="content-enter inline-flex items-center gap-1 rounded-full border border-line bg-white py-0.5 pr-1 pl-2.5 text-xs font-medium">
                    {tag}
                    <button
                      type="button"
                      onClick={() => setHashtags((prev) => prev.filter((t) => t !== tag))}
                      aria-label={`Hapus ${tag}`}
                      className="grid size-5 place-items-center rounded-full text-muted hover:bg-black/[0.06] hover:text-ink"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={() => generatePreview(getCaptionInput())}
              pending={isImproving && !aiPreview}
              disabled={isImproving || !description.trim()}
            >
              {!(isImproving && !aiPreview) && <Wand2 className="size-4 text-brand" />}
              {isImproving && !aiPreview ? 'AI sedang menulis…' : 'Perbaiki deskripsi dengan AI'}
            </Button>

            {aiPreview && (
              <AICaptionPreview
                preview={aiPreview}
                isRegenerating={isImproving}
                disableRegenerate={!description.trim()}
                onApply={applyPreview}
                onRegenerate={() => regeneratePreview(getCaptionInput())}
                onCancel={cancelPreview}
              />
            )}
          </div>
        </section>

        <div className="space-y-3 border-t border-line pt-6">
          <FormError message={submitError} />
          <div className="flex md:justify-end">
            <Button type="submit" size="lg" pending={isSaving} className="w-full md:w-auto md:min-w-44">
              {isUploading ? 'Mengunggah foto…' : saveMutation.isPending ? 'Menyimpan…' : isEdit ? 'Simpan perubahan' : 'Terbitkan produk'}
            </Button>
          </div>
        </div>
      </form>

      {image.file && image.localUrl && (
        <AICreativeStudioModal
          key={image.localUrl}
          isOpen={aiStudioOpen}
          onClose={() => setAiStudioOpen(false)}
          file={image.file}
          previewUrl={image.localUrl}
          onApply={(result) =>
            // Hasil AI Studio sudah tersimpan di R2, jadi foto tidak perlu diunggah ulang.
            setImage((prev) => ({ ...prev, rawImageUrl: result.raw_image_url, studioImageUrl: result.studio_image_url }))
          }
        />
      )}
    </>
  );
}
