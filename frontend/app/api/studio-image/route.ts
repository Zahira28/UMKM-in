import { NextRequest, NextResponse } from 'next/server';

const MAX_BYTES = 15 * 1024 * 1024;

function isDisallowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  if (/^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host)) {
    return true;
  }
  const m172 = /^172\.(\d+)\./.exec(host);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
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

  if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || isDisallowedHost(parsed.hostname)) {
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
