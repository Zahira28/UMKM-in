import { z } from 'zod';

/**
 * Backend belum punya kolom hashtag, jadi hashtag disimpan sebagai baris terakhir deskripsi
 * ("...deskripsi\n\n#a #b"). Dua helper ini memisah dan menggabungkannya kembali.
 */
export function splitHashtags(description: string): { caption: string; hashtags: string[] } {
  const isTag = (t: string) => /^#[\p{L}\p{N}_]+$/u.test(t);
  const lines = description.trimEnd().split('\n');
  const hashtags: string[] = [];
  // Baris terakhir yang seluruhnya hashtag.
  while (lines.length > 0) {
    const tokens = lines[lines.length - 1].trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0 || !tokens.every(isTag)) break;
    hashtags.unshift(...tokens);
    lines.pop();
  }
  // Hashtag yang menempel di akhir kalimat terakhir ("...pengawet. #kue #jogja").
  if (lines.length > 0) {
    const tokens = lines[lines.length - 1].trimEnd().split(/(\s+)/);
    const trailing: string[] = [];
    while (tokens.length > 0 && (isTag(tokens[tokens.length - 1]) || /^\s*$/.test(tokens[tokens.length - 1]))) {
      const t = tokens.pop() as string;
      if (isTag(t)) trailing.unshift(t);
    }
    if (trailing.length > 0 && tokens.join('').trim()) {
      lines[lines.length - 1] = tokens.join('');
      hashtags.unshift(...trailing);
    }
  }
  return { caption: lines.join('\n').trim(), hashtags: Array.from(new Set(hashtags)) };
}

export function joinHashtags(caption: string, hashtags: string[]): string {
  const tags = hashtags.map((t) => t.trim()).filter(Boolean);
  const text = caption.trim();
  return tags.length > 0 ? `${text}\n\n${tags.join(' ')}` : text;
}

export const categorySchema = z.object({
  id: z.number(),
  name: z.string(),
  slug: z.string(),
});
export type Category = z.infer<typeof categorySchema>;

const sellerSchema = z.object({
  id: z.string(),
  username: z.string(),
  full_name: z.string(),
  avatar_url: z.string(),
  city: z.string(),
  phone_number: z.string(),
});

export const productSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    price: z.number(),
    unit: z.string(),
    raw_image_url: z.string(),
    studio_image_url: z.string(),
    is_available: z.boolean(),
    created_at: z.string(),
    likes_count: z.number(),
    comments_count: z.number(),
    is_liked: z.boolean(),
    distance_km: z.number().optional(),
    category: categorySchema.nullable(),
    seller: sellerSchema.nullable(),
  })
  .transform((p) => {
    const { caption, hashtags } = splitHashtags(p.description);
    return {
      id: p.id,
      title: p.name,
      description: p.description,
      caption,
      hashtags,
      price: p.price,
      unit: p.unit,
      imageUrl: p.studio_image_url || p.raw_image_url,
      rawImageUrl: p.raw_image_url,
      studioImageUrl: p.studio_image_url,
      isAvailable: p.is_available,
      createdAt: p.created_at,
      likesCount: p.likes_count,
      commentsCount: p.comments_count,
      isLiked: p.is_liked,
      distanceKm: p.distance_km ?? null,
      categoryId: p.category?.id ?? null,
      categorySlug: p.category?.slug ?? null,
      category: p.category?.name ?? null,
      userId: p.seller?.id ?? '',
      username: p.seller?.username ?? '',
      sellerName: p.seller?.full_name ?? '',
      userAvatar: p.seller?.avatar_url || null,
      userLocation: p.seller?.city || null,
      sellerPhone: p.seller?.phone_number || null,
    };
  });
export type Product = z.output<typeof productSchema>;

export const productCreatedSchema = z.object({ id: z.string() });

export const toggleLikeSchema = z.object({
  is_liked: z.boolean(),
  likes_count: z.number(),
});

const commentUserSchema = z
  .object({
    id: z.string(),
    username: z.string(),
    full_name: z.string(),
    avatar_url: z.string(),
  })
  .nullable();

const commentReplySchema = z.object({
  id: z.number(),
  parent_id: z.number().nullable(),
  content: z.string(),
  created_at: z.string(),
  user: commentUserSchema,
});

export const commentSchema = z.object({
  id: z.number(),
  content: z.string(),
  created_at: z.string(),
  user: commentUserSchema,
  replies: z.array(commentReplySchema).nullable(),
});
export type Comment = z.infer<typeof commentSchema>;
export type CommentReply = z.infer<typeof commentReplySchema>;

export const whatsAppOrderSchema = z.object({
  whatsapp_url: z.string(),
  draft_message: z.string(),
});

export const uploadSchema = z.object({ url: z.string() });

export type ProductFilters = {
  search?: string;
  category?: string;
  sort?: 'latest' | 'cheapest' | 'priciest' | 'nearest';
  userId?: string;
  latitude?: number;
  longitude?: number;
  limit?: number;
};

export type ProductInput = {
  categoryId: number;
  name: string;
  description: string;
  price: number;
  unit: string;
  rawImageUrl: string;
  studioImageUrl: string;
};

/** Form produk (create & edit). Gambar ditangani terpisah karena berupa File/URL. */
export const productFormSchema = z.object({
  name: z.string().trim().min(3, 'Nama produk minimal 3 karakter').max(150, 'Nama produk maksimal 150 karakter'),
  categoryId: z.number({ error: 'Pilih kategori produk' }).nullable().refine((v) => v !== null, 'Pilih kategori produk'),
  price: z
    .number({ error: 'Harga wajib diisi' })
    .nullable()
    .refine((v) => v !== null, 'Harga wajib diisi')
    .refine((v) => v === null || v > 0, 'Harga harus lebih dari 0'),
  unit: z.string().min(1, 'Pilih satuan produk'),
  description: z.string().trim().min(10, 'Ceritakan produkmu minimal 10 karakter'),
});

export const PRODUCT_UNITS = ['pcs', 'porsi', 'box', 'pack', 'botol', 'cup', 'toples', 'kg', 'gram', 'lusin', 'set', 'lembar'];
export type ProductFormValues = z.input<typeof productFormSchema>;
