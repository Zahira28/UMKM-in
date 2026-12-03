import type { Metadata } from 'next';
import { env } from '@/src/lib/env';

type Props = { params: Promise<{ username: string }> };

// Judul tab memakai nama toko ("Dapur Bu Lastri (@dapurbulastri)"). Kalau API gagal, cukup @username.
// Judul ditulis lengkap (absolute) karena app/profile/layout.tsx memutus template dari root layout.
const withSuffix = (title: string) => ({ absolute: `${title} | UMKM-in` });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const username = decodeURIComponent((await params).username);
  try {
    const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/users/${encodeURIComponent(username)}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return { title: withSuffix(`@${username}`) };
    const { data } = (await res.json()) as { data?: { full_name?: string; bio?: string } };
    return {
      title: withSuffix(data?.full_name ? `${data.full_name} (@${username})` : `@${username}`),
      description: data?.bio || undefined,
    };
  } catch {
    return { title: withSuffix(`@${username}`) };
  }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
