// Satu-satunya tempat yang membaca process.env. Nilai yang hilang menghentikan aplikasi saat start,
// bukan diam-diam memakai tebakan.
import { z } from 'zod';

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z.url(),
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: z.string().optional(),
});

// Setiap variabel ditulis literal agar Next.js bisa menyisipkan nilai NEXT_PUBLIC_* ke bundle klien.
export const env = envSchema.parse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || undefined,
});
