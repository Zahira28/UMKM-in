'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Upload, Sparkles, Wand2, X } from 'lucide-react';
import { toast } from 'sonner';
import AICreativeStudioModal from '@/src/components/ai/AICreativeStudioModal';
import AICaptionPreview from '@/src/components/ai/AICaptionPreview';
import StudioPhotoEditorControls from '@/src/components/ai/StudioPhotoEditorControls';
import { useImproveCaptionPreview } from '@/src/hooks/useImproveCaptionPreview';
import {
  STUDIO_CANVAS_SIZE,
  drawStudioFrame,
  exportCanvasAsJpegFile,
  extractAlphaPoints,
  loadStudioProductImage,
  renderStudioBackground,
} from '@/src/lib/studioCanvas';
import type { StudioSettings } from '@/src/modules/ai';
import { FieldShell, FormError, TextAreaField, TextField } from '@/src/components/shared/FormField';
import { Button } from '@/src/components/shared/Button';
import { NumberInput } from '@/src/components/shared/NumberInput';
import { Select } from '@/src/components/shared/Select';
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
  /** URL PNG produk transparan dari AI Studio untuk editor kanvas. */
  productImageUrl: string;
};

type StudioAssetCache = {
  url: string;
  img: HTMLImageElement;
  points: Array<[number, number]>;
  bgCanvas: HTMLCanvasElement | null;
  bgKey: string;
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
  const studioCanvasRef = useRef<HTMLCanvasElement>(null);
  const studioAssetRef = useRef<StudioAssetCache | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const [image, setImage] = useState<ImageState>({
    file: null,
    localUrl: null,
    rawImageUrl: product?.rawImageUrl ?? '',
    studioImageUrl: product?.studioImageUrl ?? '',
    productImageUrl: '',
  });
  const [imageError, setImageError] = useState<string | null>(null);
  const [hashtags, setHashtags] = useState<string[]>(product?.hashtags ?? []);
  const [aiStudioOpen, setAiStudioOpen] = useState(false);
  const [initialStudioSettings, setInitialStudioSettings] = useState<StudioSettings | null>(null);
  const [studioSettings, setStudioSettings] = useState<StudioSettings | null>(null);
  const [isStudioEdited, setIsStudioEdited] = useState(false);
  const [loadedProductUrl, setLoadedProductUrl] = useState<string | null>(null);
  const [assetErrorState, setAssetErrorState] = useState<{ url: string; message: string } | null>(null);

  // Bebaskan object URL lama agar memori tidak bocor.
  useEffect(() => {
    const url = image.localUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [image.localUrl]);

  // Muat PNG produk transparan saat hasil AI Studio tersedia.
  useEffect(() => {
    const url = image.productImageUrl;
    if (!url) {
      studioAssetRef.current = null;
      return;
    }

    let cancelled = false;
    loadStudioProductImage(url)
      .then((img) => {
        if (cancelled) return;
        studioAssetRef.current = {
          url,
          img,
          points: extractAlphaPoints(img),
          bgCanvas: null,
          bgKey: '',
        };
        setLoadedProductUrl(url);
      })
      .catch(() => {
        if (cancelled) return;
        studioAssetRef.current = null;
        setAssetErrorState({
          url,
          message: 'Gagal memuat bahan editor studio. Foto hasil AI tetap dapat dipakai.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [image.productImageUrl]);

  const studioAssetReady = !!image.productImageUrl && loadedProductUrl === image.productImageUrl;
  const studioAssetError =
    image.productImageUrl && assetErrorState?.url === image.productImageUrl ? assetErrorState.message : null;

  // Gambar ulang kanvas setiap kali pengaturan editor berubah.
  useEffect(() => {
    const canvas = studioCanvasRef.current;
    const asset = studioAssetRef.current;
    if (!studioAssetReady || !studioSettings || !canvas || !asset) return;

    const width = studioSettings.canvas.width || STUDIO_CANVAS_SIZE;
    const height = studioSettings.canvas.height || STUDIO_CANVAS_SIZE;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    const bg = studioSettings.background;
    const bgKey = `${bg.theme}:${bg.color.join(',')}:${bg.light_direction}:${width}x${height}`;
    if (!asset.bgCanvas || asset.bgKey !== bgKey) {
      asset.bgCanvas = renderStudioBackground(bg, width, height);
      asset.bgKey = bgKey;
    }

    const ctx = canvas.getContext('2d');
    if (ctx) {
      drawStudioFrame(ctx, { img: asset.img, points: asset.points, settings: studioSettings, bgCanvas: asset.bgCanvas });
    }
  }, [studioSettings, studioAssetReady]);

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
    setImage({ file, localUrl: URL.createObjectURL(file), rawImageUrl: '', studioImageUrl: '', productImageUrl: '' });
    setInitialStudioSettings(null);
    setStudioSettings(null);
    setIsStudioEdited(false);
    setLoadedProductUrl(null);
    setAssetErrorState(null);
  };

  const previewUrl = image.studioImageUrl || image.localUrl || image.rawImageUrl;
  const studioEditorActive = !!(studioSettings && image.productImageUrl);
  const isUploading = uploadMutation.isPending;
  const isSaving = isUploading || saveMutation.isPending;

  const handleStudioSettingsChange = (next: StudioSettings) => {
    setStudioSettings(next);
    setIsStudioEdited(true);
  };

  const handleStudioReset = () => {
    if (!initialStudioSettings) return;
    setStudioSettings(structuredClone(initialStudioSettings));
    setIsStudioEdited(false);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!studioSettings || !studioAssetReady || !studioCanvasRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: studioSettings.product.x,
      startY: studioSettings.product.y,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const canvas = studioCanvasRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !canvas || !studioSettings) return;

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dx = ((e.clientX - drag.startClientX) * canvas.width) / rect.width;
    const dy = ((e.clientY - drag.startClientY) * canvas.height) / rect.height;
    const nextX = Math.max(0, Math.min(canvas.width, Math.round(drag.startX + dx)));
    const nextY = Math.max(0, Math.min(canvas.height, Math.round(drag.startY + dy)));

    setStudioSettings((prev) =>
      prev ? { ...prev, product: { ...prev.product, x: nextX, y: nextY } } : prev,
    );
    setIsStudioEdited(true);
  };

  const handleCanvasPointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
    }
  };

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
      let studioImageUrl = image.studioImageUrl;
      if (isStudioEdited && studioAssetReady && studioCanvasRef.current) {
        let editedFile: File;
        try {
          editedFile = await exportCanvasAsJpegFile(studioCanvasRef.current);
        } catch {
          toast.error('Gagal memproses hasil edit foto studio');
          return;
        }
        studioImageUrl = await uploadMutation.mutateAsync(editedFile);
        setImage((prev) => ({ ...prev, studioImageUrl }));
        setIsStudioEdited(false);
      }
      await saveMutation.mutateAsync({
        name: values.name.trim(),
        categoryId: values.categoryId as number,
        price: values.price as number,
        unit: values.unit,
        description: joinHashtags(values.description, hashtags),
        rawImageUrl,
        studioImageUrl,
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
            <>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-line bg-white sm:w-64">
                  <img
                    key={previewUrl}
                    src={previewUrl}
                    alt="Pratinjau foto produk"
                    className={`content-enter size-full object-contain ${studioEditorActive && studioAssetReady ? 'hidden' : ''}`}
                  />
                  {studioEditorActive && (
                    <canvas
                      ref={studioCanvasRef}
                      width={studioSettings.canvas.width || STUDIO_CANVAS_SIZE}
                      height={studioSettings.canvas.height || STUDIO_CANVAS_SIZE}
                      aria-label="Pratinjau editor foto studio"
                      onPointerDown={handleCanvasPointerDown}
                      onPointerMove={handleCanvasPointerMove}
                      onPointerUp={handleCanvasPointerEnd}
                      onPointerCancel={handleCanvasPointerEnd}
                      className={`size-full touch-none object-contain ${studioAssetReady ? 'cursor-grab active:cursor-grabbing' : 'hidden'}`}
                    />
                  )}
                  {image.studioImageUrl && (
                    <span className="pointer-events-none absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-semibold backdrop-blur">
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

              {studioEditorActive && (
                <StudioPhotoEditorControls
                  settings={studioSettings}
                  isEdited={isStudioEdited}
                  disabled={!studioAssetReady || isSaving}
                  error={studioAssetError}
                  onChange={handleStudioSettingsChange}
                  onReset={handleStudioReset}
                />
              )}
            </>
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
                <Select
                  id="categoryId"
                  ref={field.ref}
                  value={field.value == null ? null : String(field.value)}
                  onChange={(v) => field.onChange(Number(v))}
                  onBlur={field.onBlur}
                  options={(categoriesQuery.data ?? []).map((c) => ({ value: String(c.id), label: c.name }))}
                  placeholder={categoriesQuery.isPending ? 'Memuat kategori…' : 'Pilih kategori'}
                  disabled={categoriesQuery.isPending}
                  invalid={!!errors.categoryId}
                  describedBy={errors.categoryId ? 'categoryId-error' : undefined}
                />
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

            <Controller
              control={form.control}
              name="unit"
              render={({ field }) => (
                <FieldShell id="unit" label="Satuan" error={errors.unit?.message}>
                  <Select
                    id="unit"
                    ref={field.ref}
                    value={field.value || null}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    options={PRODUCT_UNITS.map((u) => ({ value: u, label: u }))}
                    placeholder="Pilih satuan"
                    invalid={!!errors.unit}
                    describedBy={errors.unit ? 'unit-error' : undefined}
                  />
                </FieldShell>
              )}
            />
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
          onApply={(result) => {
            // Hasil AI Studio sudah tersimpan di R2, jadi foto tidak perlu diunggah ulang.
            setImage((prev) => ({
              ...prev,
              rawImageUrl: result.raw_image_url,
              studioImageUrl: result.studio_image_url,
              productImageUrl: result.product_image_url ?? '',
            }));
            if (result.settings) {
              const initial = structuredClone(result.settings);
              setInitialStudioSettings(initial);
              setStudioSettings(structuredClone(initial));
            } else {
              setInitialStudioSettings(null);
              setStudioSettings(null);
            }
            setIsStudioEdited(false);
          }}
        />
      )}
    </>
  );
}
