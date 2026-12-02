# Fitur Editor Studio (untuk FE)

AI service hanya menghasilkan **foto produk tanpa background (PNG transparan)** dan **pengaturan awal** (`settings`).
Semua pengeditan setelah itu dilakukan **di browser** pada canvas 1024×1024, tanpa memanggil API lagi.
Dokumen ini menjelaskan fitur apa saja yang harus ada di editor dan cara merendernya.

## 1. Alur

```
Upload foto ──> BE ──> AI service
                          │
        product.png + settings (rotasi, skala, posisi, bayangan awal)
                          │
FE render di canvas ──> user geser slider / drag produk (lokal, instan)
                          │
        Download JPG (canvas.toBlob)  +  simpan settings ke BE
```

## 2. Fitur WAJIB

Semua nilai berasal dari `settings` di response API (default = hasil AI). Slider mengubah nilai itu lalu canvas digambar ulang.

| Fitur | Kontrol UI | Field `settings` | Rentang (step) | Default AI |
|---|---|---|---|---|
| **Rotasi** | slider | `product.rotation` | -180 … 180 (1), derajat searah jarum jam | hasil auto-align (maks ±15) |
| **Skala** | slider | `product.scale` | 0.1 … 2 (0.01) | dihitung agar muat di canvas |
| **Posisi X / Y** | slider **dan** drag langsung di canvas | `product.x`, `product.y` | 0 … 1024 (1) | produk di tengah, berdiri di garis dasar |
| **Brightness** | slider | `product.brightness` | 0.3 … 2 (0.01) | 1 |
| **Contrast** | slider | `product.contrast` | 0.3 … 2 (0.01) | 1 |
| **Saturation** | slider | `product.saturation` | 0 … 2 (0.01) | 1 |
| **Bayangan on/off** | checkbox | `shadow.enabled` | true / false | true |
| **Opacity bayangan** | slider | `shadow.opacity` | 0 … 1 (0.01) | 0.55 |
| **Blur bayangan** | slider | `shadow.blur` | 0 … 80 (1), px | 20 |
| **Offset bayangan X / Y** | slider | `shadow.offset_x`, `shadow.offset_y` | -150 … 150 (1), px | 12 / 8 |
| **Lebar bayangan** | slider | `shadow.scale_x` | 0.1 … 2 (0.01) | 0.95 |
| **Tinggi bayangan** | slider | `shadow.scale_y` | 0.01 … 0.6 (0.01) | 0.12 |
| **Tema latar** | dropdown / swatch | `background.theme` + `background.color` | `white` `beige` `dark` `pastel` `sage` `warm` | pilihan user saat upload |
| **Arah cahaya** | dropdown / toggle | `background.light_direction` | `left` `center` `right` | `left` |
| **Reset ke hasil AI** | tombol | semua field | salin ulang `settings` awal | – |
| **Download JPG** | tombol | – | `canvas.toBlob(cb, 'image/jpeg', 0.95)` | – |
| **Simpan ke produk** | tombol | – | kirim JPG + `settings` terakhir ke BE | – |

Warna tema (RGB): white `250,250,250` · beige `231,218,199` · dark `35,38,45` · pastel `221,231,242` · sage `191,207,188` · warm `218,190,163`.
Saat tema diganti, set **keduanya**: `background.theme` dan `background.color`.

## 3. Fitur disarankan (opsional)

- **Before / after:** tombol tahan untuk membandingkan dengan `original_url`.
- **Undo / redo** untuk perubahan slider dan drag.
- **Download settings JSON** (berguna untuk debugging dan demo).
- **Warna bayangan** (`shadow.color`, hex) dan **kunci rasio** posisi saat drag.
- **Tombol cepat:** "Pusatkan", "Rata dasar", "Reset rotasi".
- **Ulangi AI** dengan tema lain (ini memanggil API lagi, jadi beri indikator loading).

## 4. Status UI yang harus ada

| Kondisi | Tampilan |
|---|---|
| Menunggu AI | loading + tombol dinonaktifkan |
| `503` AI sibuk | "AI sedang sibuk, coba lagi sebentar" + tombol coba lagi |
| `422` produk tidak terdeteksi / gambar rusak | "Produk tidak terdeteksi, coba foto dengan latar lebih polos" |
| `413` terlalu besar | "Maksimal 10 MB dan 25 megapiksel" |
| `415` format salah | "Gunakan JPG, PNG, atau WEBP" |
| Sebelum ada hasil AI | semua slider nonaktif |

Validasi di sisi FE sebelum upload (ukuran dan tipe file) supaya user tidak menunggu untuk error yang bisa dicegah.

## 5. Spesifikasi render

Canvas **1024×1024**, titik (0,0) di kiri atas. Urutan gambar: **latar → bayangan → produk**.

**Transformasi produk.** `x`/`y` adalah titik **tengah** PNG di canvas. Urutannya: `translate(x, y)` → `rotate(rotation)` (searah jarum jam, dalam derajat) → `filter` (brightness, contrast, saturate) → `drawImage` terpusat dengan ukuran `width*scale` × `height*scale`.

**Latar.** Warna tema dikalikan faktor cahaya per piksel (nx = x/1024, ny = y/1024, lx = 0.25 / 0.5 / 0.75 untuk left / center / right):

```
f = 0.86 + 0.20 * exp(-((nx-lx)^2/0.22 + (ny-0.25)^2/0.35)) + 0.07 / (1 + exp(-(ny-0.65)*18))
piksel = clamp(f * warna_tema)
```

**Bayangan.** Dua ellipse blur yang mengikuti titik terbawah produk **setelah** rotasi dan skala (alpha > 140):

1. Ellipse lebar: pusat `(cx + offset_x, bottom + offset_y)`, `rx = lebar_produk * scale_x / 2`, `ry = tinggi_produk * scale_y / 2`, opacity `opacity * 0.55`, blur `blur`.
2. Ellipse kontak: pusat `(cx, bottom)`, `rx = lebar pita dasar / 2`, `ry = ry_1 * 0.22`, opacity `opacity * 0.8`, blur `max(1, blur * 0.2)`.

`cx` = titik tengah pita 5% terbawah produk. Kode referensi lengkap ada di bawah.

### Kode referensi (JavaScript, sudah dicek sintaksnya)

Ini hanya contoh; port ke framework yang dipakai (React / Vue / dll). Cache hasil `renderBackground` dan `alphaPoints` agar slider tetap lancar.

```js
const W = 1024, H = 1024;
const LIGHT_X = { left: 0.25, center: 0.5, right: 0.75 };

// 1) Latar: hitung sekali per kombinasi (warna, arah cahaya), simpan di canvas offscreen.
export function renderBackground(bg) {
  const off = document.createElement('canvas');
  off.width = W; off.height = H;
  const g = off.getContext('2d');
  const data = g.createImageData(W, H);
  const lx = LIGHT_X[bg.light_direction];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const nx = x / W, ny = y / H;
      const f = 0.86
        + 0.20 * Math.exp(-(((nx - lx) ** 2) / 0.22 + ((ny - 0.25) ** 2) / 0.35))
        + 0.07 / (1 + Math.exp(-(ny - 0.65) * 18));
      const i = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) data.data[i + c] = Math.min(255, f * bg.color[c]);
      data.data[i + 3] = 255;
    }
  }
  g.putImageData(data, 0, 0);
  return off;
}

// 2) Titik tepi produk (alpha > 140), relatif terhadap tengah gambar. Hitung sekali per gambar.
export function alphaPoints(img) {
  const t = document.createElement('canvas');
  t.width = img.width; t.height = img.height;
  const g = t.getContext('2d');
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, t.width, t.height).data;
  const step = Math.max(1, Math.floor(Math.max(t.width, t.height) / 250));
  const pts = [];
  for (let y = 0; y < t.height; y += step)
    for (let x = 0; x < t.width; x += step)
      if (d[(y * t.width + x) * 4 + 3] > 140) pts.push([x - t.width / 2, y - t.height / 2]);
  return pts;
}

function ellipse(ctx, color, x, y, rx, ry, opacity, blur) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.filter = `blur(${blur}px)`;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 3) Gambar satu frame: latar -> bayangan -> produk. Dipanggil ulang setiap slider berubah.
export function draw(ctx, { img, points, settings: s, bgCanvas }) {
  const p = s.product, sh = s.shadow;
  ctx.drawImage(bgCanvas, 0, 0);

  const a = (p.rotation * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);

  if (sh.enabled && sh.opacity > 0 && points.length) {
    const xy = points.map(([x, y]) => [
      (x * co - y * si) * p.scale + p.x,
      (x * si + y * co) * p.scale + p.y,
    ]);
    let bottom = -Infinity, top = Infinity, left = Infinity, right = -Infinity;
    for (const [x, y] of xy) {
      bottom = Math.max(bottom, y); top = Math.min(top, y);
      left = Math.min(left, x); right = Math.max(right, x);
    }
    let bl = Infinity, br = -Infinity;
    for (const [x, y] of xy)
      if (y >= bottom - Math.max(4, (bottom - top) * 0.05)) { bl = Math.min(bl, x); br = Math.max(br, x); }
    const cx = (bl + br) / 2;
    const ry = Math.max(2, ((bottom - top) * sh.scale_y) / 2);
    // bayangan lebar & lembut
    ellipse(ctx, sh.color, cx + sh.offset_x, bottom + sh.offset_y,
      Math.max(2, ((right - left) * sh.scale_x) / 2), ry, sh.opacity * 0.55, sh.blur);
    // bayangan kontak: tipis & tajam tepat di bawah produk
    ellipse(ctx, sh.color, cx, bottom,
      Math.max(3, (br - bl) / 2), Math.max(2, ry * 0.22), sh.opacity * 0.8, Math.max(1, sh.blur * 0.2));
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(a);
  ctx.filter = `brightness(${p.brightness}) contrast(${p.contrast}) saturate(${p.saturation})`;
  const w = p.width * p.scale, h = p.height * p.scale;
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}
```

Pemakaian:

```js
const img = new Image();
img.crossOrigin = 'anonymous';           // wajib bila beda origin
img.src = productUrl;                    // URL dari BE
await img.decode();
const state = {
  img,
  points: alphaPoints(img),
  settings: structuredClone(apiSettings), // salin juga ke `initial` untuk tombol Reset
  bgCanvas: renderBackground(apiSettings.background),
};
draw(canvas.getContext('2d'), state);
// slider berubah -> ubah state.settings -> draw(...) lagi
// tema / arah cahaya berubah -> state.bgCanvas = renderBackground(state.settings.background)
```

## 6. Catatan teknis

- **Same-origin / CORS.** Gambar produk harus berasal dari origin yang sama dengan halaman (lewat proxy BE) atau punya header CORS. Jika tidak, canvas "tainted" dan `toBlob` gagal.
- **`ctx.filter` belum konsisten di semua browser**, terutama Safari/iOS. Uji di perangkat target; fallback-nya menerapkan brightness/contrast/saturation secara manual lewat `ImageData`.
- **Preview Python dan browser bisa sedikit berbeda.** Anggap hasil di browser sebagai acuan; `preview_url` dari API hanya untuk debugging.
- **Simpan `settings` terakhir** bersama JPG di BE agar foto bisa dirender ulang tanpa memanggil AI lagi.
- **Performa.** Menghitung latar adalah ~1 juta piksel; cukup dilakukan saat tema atau arah cahaya berubah, bukan di setiap frame slider.
