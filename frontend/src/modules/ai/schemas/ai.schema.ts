import { z } from 'zod';

export const copywritingSchema = z.object({
  description: z.string(),
  hashtags: z.array(z.string()),
  remaining_ai_credits: z.number(),
});
export type CopywritingResult = z.infer<typeof copywritingSchema>;

export const studioPhotoSchema = z.object({
  raw_image_url: z.string(),
  studio_image_url: z.string(),
  theme: z.string(),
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
