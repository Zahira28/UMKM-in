import type { StudioSettings } from '@/src/modules/ai';

export const STUDIO_CANVAS_SIZE = 1024;

const LIGHT_X: Record<StudioSettings['background']['light_direction'], number> = {
  left: 0.25,
  center: 0.5,
  right: 0.75,
};

/**
 * Render latar studio dengan gradien pencahayaan sesuai spesifikasi photo-enhancer.
 * Cukup dipanggil sekali per kombinasi warna + arah cahaya lalu di-cache.
 */
export function renderStudioBackground(
  bg: StudioSettings['background'],
  width = STUDIO_CANVAS_SIZE,
  height = STUDIO_CANVAS_SIZE,
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const g = off.getContext('2d');
  if (!g) return off;

  const data = g.createImageData(width, height);
  const lx = LIGHT_X[bg.light_direction] ?? 0.25;
  const [r, gr, b] = bg.color;

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    const nyTerm = ((ny - 0.25) ** 2) / 0.35;
    const floorTerm = 0.07 / (1 + Math.exp(-(ny - 0.65) * 18));
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const f = 0.86 + 0.2 * Math.exp(-(((nx - lx) ** 2) / 0.22 + nyTerm)) + floorTerm;
      const i = (y * width + x) * 4;
      data.data[i] = Math.min(255, f * r);
      data.data[i + 1] = Math.min(255, f * gr);
      data.data[i + 2] = Math.min(255, f * b);
      data.data[i + 3] = 255;
    }
  }
  g.putImageData(data, 0, 0);
  return off;
}

/**
 * Ekstrak titik tepi produk (alpha > 140) relatif terhadap tengah gambar.
 * Dihitung sekali per PNG produk untuk kalkulasi posisi bayangan yang akurat.
 */
export function extractAlphaPoints(img: HTMLImageElement): Array<[number, number]> {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return [];

  const t = document.createElement('canvas');
  t.width = w;
  t.height = h;
  const g = t.getContext('2d');
  if (!g) return [];

  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h).data;
  const step = Math.max(1, Math.floor(Math.max(w, h) / 250));
  const pts: Array<[number, number]> = [];
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      if (d[(y * w + x) * 4 + 3] > 140) {
        pts.push([x - w / 2, y - h / 2]);
      }
    }
  }
  return pts;
}

function drawShadowEllipse(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  rx: number,
  ry: number,
  opacity: number,
  blur: number,
  supportsFilter: boolean,
) {
  ctx.save();
  ctx.globalAlpha = opacity;
  if (supportsFilter) {
    ctx.filter = blur > 0 ? `blur(${blur}px)` : 'none';
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, Math.max(0, rx - blur), 0, 0, rx + blur);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx + blur, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFilteredProductFallback(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  brightness: number,
  contrast: number,
  saturation: number,
) {
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(w));
  off.height = Math.max(1, Math.round(h));
  const og = off.getContext('2d');
  if (!og) {
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    return;
  }
  og.drawImage(img, 0, 0, off.width, off.height);
  if (brightness !== 1 || contrast !== 1 || saturation !== 1) {
    const imgData = og.getImageData(0, 0, off.width, off.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      let r = d[i] * brightness;
      let g = d[i + 1] * brightness;
      let b = d[i + 2] * brightness;
      r = (r - 128) * contrast + 128;
      g = (g - 128) * contrast + 128;
      b = (b - 128) * contrast + 128;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = lum + (r - lum) * saturation;
      g = lum + (g - lum) * saturation;
      b = lum + (b - lum) * saturation;
      d[i] = Math.max(0, Math.min(255, r));
      d[i + 1] = Math.max(0, Math.min(255, g));
      d[i + 2] = Math.max(0, Math.min(255, b));
    }
    og.putImageData(imgData, 0, 0);
  }
  ctx.drawImage(off, -w / 2, -h / 2, w, h);
}

/**
 * Gambar satu frame studio lengkap: latar -> bayangan -> produk.
 */
export function drawStudioFrame(
  ctx: CanvasRenderingContext2D,
  {
    img,
    points,
    settings,
    bgCanvas,
  }: {
    img: HTMLImageElement;
    points: Array<[number, number]>;
    settings: StudioSettings;
    bgCanvas: HTMLCanvasElement;
  },
) {
  const { product: p, shadow: sh } = settings;
  const supportsFilter = typeof ctx.filter === 'string';

  ctx.drawImage(bgCanvas, 0, 0);

  const a = (p.rotation * Math.PI) / 180;
  const co = Math.cos(a);
  const si = Math.sin(a);

  if (sh.enabled && sh.opacity > 0 && points.length > 0) {
    let bottom = -Infinity;
    let top = Infinity;
    let left = Infinity;
    let right = -Infinity;
    const xy = new Array<[number, number]>(points.length);

    for (let i = 0; i < points.length; i++) {
      const [px, py] = points[i];
      const tx = (px * co - py * si) * p.scale + p.x;
      const ty = (px * si + py * co) * p.scale + p.y;
      xy[i] = [tx, ty];
      if (ty > bottom) bottom = ty;
      if (ty < top) top = ty;
      if (tx < left) left = tx;
      if (tx > right) right = tx;
    }

    let bl = Infinity;
    let br = -Infinity;
    const bandThreshold = bottom - Math.max(4, (bottom - top) * 0.05);
    for (let i = 0; i < xy.length; i++) {
      const [tx, ty] = xy[i];
      if (ty >= bandThreshold) {
        if (tx < bl) bl = tx;
        if (tx > br) br = tx;
      }
    }

    const cx = (bl + br) / 2;
    const ry = Math.max(2, ((bottom - top) * sh.scale_y) / 2);

    // Bayangan lebar & lembut
    drawShadowEllipse(
      ctx,
      sh.color,
      cx + sh.offset_x,
      bottom + sh.offset_y,
      Math.max(2, ((right - left) * sh.scale_x) / 2),
      ry,
      sh.opacity * 0.55,
      sh.blur,
      supportsFilter,
    );
    // Bayangan kontak tepat di dasar produk
    drawShadowEllipse(
      ctx,
      sh.color,
      cx,
      bottom,
      Math.max(3, (br - bl) / 2),
      Math.max(2, ry * 0.22),
      sh.opacity * 0.8,
      Math.max(1, sh.blur * 0.2),
      supportsFilter,
    );
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(a);
  const w = (p.width || img.naturalWidth) * p.scale;
  const h = (p.height || img.naturalHeight) * p.scale;

  if (supportsFilter) {
    ctx.filter = `brightness(${p.brightness}) contrast(${p.contrast}) saturate(${p.saturation})`;
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
  } else {
    drawFilteredProductFallback(ctx, img, w, h, p.brightness, p.contrast, p.saturation);
  }
  ctx.restore();
}

function loadImageElement(src: string, crossOrigin?: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = crossOrigin;
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar'));
    img.src = src;
  });
}

/**
 * Muat PNG produk transparan agar aman dipakai untuk canvas.toBlob (tanpa tainted canvas).
 * Coba langsung dengan CORS terlebih dahulu, lalu fallback ke proxy same-origin bila ditolak.
 */
export async function loadStudioProductImage(url: string): Promise<HTMLImageElement> {
  try {
    return await loadImageElement(url, 'anonymous');
  } catch {
    return loadImageElement(`/api/studio-image?url=${encodeURIComponent(url)}`);
  }
}

export function exportCanvasAsJpegFile(canvas: HTMLCanvasElement, filename = 'studio.jpg'): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Gagal mengekspor foto studio'));
          return;
        }
        resolve(new File([blob], filename, { type: 'image/jpeg' }));
      },
      'image/jpeg',
      0.95,
    );
  });
}
