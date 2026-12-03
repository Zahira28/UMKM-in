'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Upload, Sparkles, Wand2, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import AICreativeStudioModal from '@/src/components/ai/AICreativeStudioModal';
import AICaptionPreview from '@/src/components/ai/AICaptionPreview';
import { useImproveCaptionPreview } from '@/src/hooks/useImproveCaptionPreview';
import { FieldShell, FormError, TextAreaField, TextField } from '@/src/components/shared/FormField';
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
      <form onSubmit={onSubmit} noValidate className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm space-y-6">
        {/* Gambar produk */}
        <div className="space-y-3">
          <p className="text-sm font-bold text-gray-900">Foto produk</p>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImagePick}
            accept={IMAGE_TYPES.join(',')}
            className="hidden"
            aria-label="Pilih foto produk"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`w-full bg-[#f6f8f5] border-2 border-dashed rounded-2xl p-4 text-center transition-colors group relative overflow-hidden min-h-[220px] flex flex-col items-center justify-center ${
              imageError ? 'border-red-300' : 'border-gray-200 hover:border-[#0d6e42]'
            }`}
          >
            {previewUrl ? (
              <div className="relative w-full aspect-square max-h-80 rounded-xl overflow-hidden">
                <img src={previewUrl} alt="Pratinjau foto produk" className="w-full h-full object-contain bg-white" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">
                  Klik untuk mengganti foto
                </div>
              </div>
            ) : (
              <span className="space-y-2">
                <span className="w-12 h-12 rounded-full bg-[#e6f4ea] text-[#0d6e42] flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                  <Upload className="w-6 h-6" />
                </span>
                <span className="block text-sm font-bold text-gray-900">Unggah foto</span>
                <span className="block text-xs text-gray-400">JPG, PNG, atau WebP, maksimal 5 MB</span>
              </span>
            )}
          </button>
          {imageError && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {imageError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setAiStudioOpen(true)}
              disabled={!image.file || !image.localUrl}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 hover:border-[#0d6e42] text-gray-800 rounded-xl text-xs font-bold transition-all hover:bg-gray-50 shadow-2xs disabled:opacity-50 disabled:hover:border-gray-200 disabled:hover:bg-white"
            >
              <Sparkles className="w-4 h-4 text-[#0d6e42]" />
              {image.studioImageUrl && image.file ? 'Ubah latar studio' : 'Jadikan foto studio dengan AI'}
            </button>
            {!image.file && (
              <span className="text-[11px] text-gray-400">
                {isEdit ? 'Pilih foto baru untuk memakai AI Studio' : 'Pilih foto dulu untuk memakai AI Studio'}
              </span>
            )}
          </div>
        </div>

        {/* Informasi produk */}
        <div className="space-y-5 pt-2 border-t border-gray-100">
          <h3 className="text-sm font-bold text-gray-900 pt-4">Informasi produk</h3>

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
                  className={`w-full bg-white border rounded-2xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-1 transition-all ${
                    errors.categoryId ? 'border-red-400 focus:ring-red-500' : 'border-gray-200 focus:border-[#0d6e42] focus:ring-[#0d6e42]'
                  }`}
                >
                  <option value="">{categoriesQuery.isPending ? 'Memuat kategori…' : 'Pilih kategori'}</option>
                  {categoriesQuery.data?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {categoriesQuery.isError && (
                  <button type="button" onClick={() => categoriesQuery.refetch()} className="text-xs font-semibold text-[#0d6e42] hover:underline">
                    Kategori gagal dimuat, coba lagi
                  </button>
                )}
              </FieldShell>
            )}
          />

          <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr] gap-4">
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
                className={`w-full bg-white border rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-1 transition-all ${
                  errors.unit ? 'border-red-400 focus:ring-red-500' : 'border-gray-200 focus:border-[#0d6e42] focus:ring-[#0d6e42]'
                }`}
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
                  <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-[#e6f4ea] pl-2.5 pr-1 py-0.5 text-xs font-semibold text-[#0d6e42]">
                    {tag}
                    <button
                      type="button"
                      onClick={() => setHashtags((prev) => prev.filter((t) => t !== tag))}
                      aria-label={`Hapus ${tag}`}
                      className="rounded-full p-0.5 hover:bg-[#0d6e42]/10"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => generatePreview(getCaptionInput())}
              disabled={isImproving || !description.trim()}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 hover:border-[#0d6e42] text-gray-800 rounded-xl text-xs font-bold transition-all hover:bg-gray-50 shadow-2xs disabled:opacity-50 disabled:hover:border-gray-200 disabled:hover:bg-white"
            >
              {isImproving ? <Loader2 className="w-4 h-4 animate-spin text-[#0d6e42]" /> : <Wand2 className="w-4 h-4 text-[#0d6e42]" />}
              {isImproving ? 'AI sedang menulis…' : 'Perbaiki deskripsi dengan AI'}
            </button>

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
        </div>

        <div className="pt-2 space-y-3">
          <FormError message={submitError} />
          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-4 bg-[#0d6e42] hover:bg-[#095432] text-white rounded-2xl font-bold transition-colors shadow-xs text-sm inline-flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            {isUploading ? 'Mengunggah foto…' : saveMutation.isPending ? 'Menyimpan…' : isEdit ? 'Simpan perubahan' : 'Terbitkan produk'}
          </button>
        </div>
      </form>

      {image.file && image.localUrl && (
        <AICreativeStudioModal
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
