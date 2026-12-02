# API contract v1 (untuk BE)

Base URL internal: `http://photo-enhancer:8000` (di docker compose) atau `http://127.0.0.1:8000` (lokal).
Service ini **tidak** punya autentikasi: BE yang memeriksa user, lalu memanggil service ini.

## `POST /api/photo-enhancer/process`

`multipart/form-data`

| Field | Tipe | Default | Keterangan |
|---|---|---|---|
| `file` | file | – | JPEG / PNG / WEBP, maks 10 MiB dan 25 megapiksel |
| `theme` | string | `beige` | `white` `beige` `dark` `pastel` `sage` `warm` |
| `auto_align` | bool | `true` | luruskan produk otomatis (maks ±15°) |
| `include_preview` | bool | `false` | hasilkan `preview.jpg` (render Python; hanya untuk debugging) |

Contoh:

```bash
curl -X POST http://127.0.0.1:8000/api/photo-enhancer/process \
  -F "file=@foto.jpg" -F "theme=beige" -F "auto_align=true"
```

Response `200`:

```json
{
  "success": true,
  "job_id": "540a4cd3f754417a8cd84d8b1beb8a8a",
  "assets": {
    "original_url": "/assets/540a.../original.jpg",
    "product_url": "/assets/540a.../product.png",
    "mask_url": "/assets/540a.../mask.png",
    "preview_url": null
  },
  "settings": { "...": "lihat examples/settings.json" },
  "total_time_s": 4.1
}
```

- URL **relatif terhadap AI service**. BE tidak boleh meneruskannya mentah ke FE (lihat alur di bawah).
- `product.png` = produk tanpa background (RGBA, sudah di-crop). `settings` = pengaturan awal untuk editor FE (skema di `examples/settings.json`; arti tiap field di `FE_FEATURES.md`).
- `settings.product.x/y` adalah titik tengah PNG di canvas 1024×1024, `rotation` searah jarum jam (derajat), `scale` = faktor dari ukuran asli PNG.

| Status | Arti | Saran penanganan BE |
|---|---|---|
| 413 | file > 10 MiB atau > 25 MP | tolak lebih awal di BE |
| 415 | bukan JPEG/PNG/WEBP | tolak lebih awal di BE |
| 422 | gambar rusak / produk tidak terdeteksi | tampilkan pesan ke user |
| 503 | AI sedang memproses request lain | retry beberapa detik lagi / antre |
| 500 | kegagalan tak terduga | log, minta user coba lagi |

## `DELETE /api/photo-enhancer/jobs/{job_id}`

Hapus folder job. `200` berhasil, `404` tidak ada, `422` `job_id` tidak valid (harus 32 karakter hex).
Folder job juga dihapus otomatis setelah `JOB_TTL_MINUTES` (default 60 menit).

## `GET /health` · `GET /assets/{job_id}/{filename}`

`/health` → `{"status":"ok","model":"..."}`. `/assets/...` melayani `original.jpg`, `product.png`, `mask.png`, `preview.jpg`, `settings.json` tanpa autentikasi (hanya untuk BE).

## Alur integrasi yang disarankan

1. FE upload foto ke BE (BE validasi user, ukuran, tipe).
2. BE memanggil `POST /process` dan menunggu (3–8 detik; set timeout ±30 detik).
3. BE mengunduh `product.png` dan `original.jpg` (dan `mask.png` bila perlu), **menyimpannya ke storage miliknya** (mis. object storage privat), lalu memanggil `DELETE /jobs/{job_id}`.
4. BE membalas FE dengan URL **milik BE** (same-origin atau CORS) + `settings`. Ini wajib agar canvas FE bisa diekspor (lihat `FE_FEATURES.md`).
5. FE mengedit di browser, lalu mengirim **JPG hasil export + `settings` terakhir** ke BE.
6. BE menyimpan keduanya pada produk (settings berguna untuk render ulang / edit lagi tanpa AI).

Endpoint BE di langkah 1 dan 5 belum ada di repo ini; sesuaikan dengan struktur `backend/` yang sudah ada.
