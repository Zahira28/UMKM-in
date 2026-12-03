import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/src/lib/env';

const MAX_BYTES = 15 * 1024 * 1024;

// Proxy ini hanya mengambil gambar dari penyimpanan foto kita sendiri, agar tidak bisa dipakai
// untuk mengakses alamat lain (termasuk layanan internal di VM). Host media diturunkan dari URL API:
// api.umkmin.site menjadi media.umkmin.site. Domain *.r2.dev untuk bucket R2 saat pengembangan.
const MEDIA_HOST = new URL(env.NEXT_PUBLIC_API_URL).hostname.replace(/^api\./, 'media.');

function isAllowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === MEDIA_HOST || host.endsWith('.r2.dev');
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get('url');
  if (!rawUrl) {
    return NextResponse.json({ error: 'Parameter url wajib diisi' }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: 'URL tidak valid' }, { status: 400 });
  }

  if (parsed.protocol !== 'https:' || !isAllowedHost(parsed.hostname)) {
    return NextResponse.json({ error: 'URL tidak diizinkan' }, { status: 400 });
  }

  try {
    const upstream = await fetch(parsed.toString(), { redirect: 'error' });
    if (!upstream.ok) {
      return NextResponse.json({ error: 'Gagal mengambil gambar' }, { status: upstream.status });
    }

    const contentType = upstream.headers.get('content-type') ?? '';
    if (!contentType.startsWith('image/')) {
      return NextResponse.json({ error: 'Respons bukan berkas gambar' }, { status: 415 });
    }

    const buffer = await upstream.arrayBuffer();
    if (buffer.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: 'Ukuran gambar terlalu besar' }, { status: 413 });
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Gagal mengunduh gambar' }, { status: 502 });
  }
}
