import { z } from 'zod';

export const copywritingSchema = z.object({
  description: z.string(),
  hashtags: z.array(z.string()),
  remaining_ai_credits: z.number(),
});
export type CopywritingResult = z.infer<typeof copywritingSchema>;

export const studioSettingsSchema = z.object({
  schema_version: z.string().optional(),
  canvas: z.object({
    width: z.number(),
    height: z.number(),
  }),
  product: z.object({
    width: z.number(),
    height: z.number(),
    rotation: z.number(),
    scale: z.number(),
    x: z.number(),
    y: z.number(),
    brightness: z.number(),
    contrast: z.number(),
    saturation: z.number(),
  }),
  background: z.object({
    theme: z.string(),
    color: z.array(z.number()).length(3),
    light_direction: z.enum(['left', 'center', 'right']),
  }),
  shadow: z.object({
    enabled: z.boolean(),
    opacity: z.number(),
    blur: z.number(),
    offset_x: z.number(),
    offset_y: z.number(),
    scale_x: z.number(),
    scale_y: z.number(),
    color: z.string(),
  }),
});
export type StudioSettings = z.infer<typeof studioSettingsSchema>;

export const studioPhotoSchema = z.object({
  raw_image_url: z.string(),
  product_image_url: z.string().optional().default(''),
  studio_image_url: z.string(),
  theme: z.string(),
  settings: studioSettingsSchema.optional(),
  processing_time_s: z.number(),
  remaining_ai_credits: z.number(),
});
export type StudioPhotoResult = z.infer<typeof studioPhotoSchema>;

/** Tema latar yang didukung photo-enhancer. */
export const STUDIO_THEMES = [
  { id: 'white', label: 'Studio putih', desc: 'Latar putih bersih ala katalog marketplace' },
  { id: 'beige', label: 'Krem hangat', desc: 'Nuansa krem lembut, cocok untuk kue dan kerajinan' },
  { id: 'warm', label: 'Hangat', desc: 'Cahaya hangat untuk makanan dan minuman' },
  { id: 'sage', label: 'Hijau sage', desc: 'Kesan alami dan segar untuk produk organik' },
  { id: 'pastel', label: 'Pastel', desc: 'Warna lembut yang ceria untuk camilan dan aksesori' },
  { id: 'dark', label: 'Gelap elegan', desc: 'Latar gelap yang menonjolkan produk premium' },
] as const;
export type StudioTheme = (typeof STUDIO_THEMES)[number]['id'];
