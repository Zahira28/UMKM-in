# UMKM-IN AI Photo Enhancer

Microservice FastAPI: mengubah foto produk biasa menjadi bahan foto studio.
Hapus background (rembg / ISNet) → koreksi cahaya → hitung layout awal. Editing (rotasi, bayangan, tema, dsb.) dilakukan FE di browser.

| Dokumen | Untuk |
|---|---|
| [`API_CONTRACT.md`](API_CONTRACT.md) | **BE**: endpoint, response, error, alur integrasi |
| [`FE_FEATURES.md`](FE_FEATURES.md) | **FE**: daftar fitur editor, rumus render, kode referensi |

## Jalankan lokal

```bash
cd ai/photo-enhancer
python -m venv .venv
# Windows: .venv\Scripts\activate     Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

Dokumentasi interaktif: http://localhost:8000/docs.
Model (~180 MB) diunduh otomatis saat start pertama, jadi butuh internet.

## Docker

```bash
docker build -t umkm-photo-enhancer ai/photo-enhancer
docker run --rm -p 127.0.0.1:8000:8000 -v umkm-models:/models -v umkm-assets:/service/storage umkm-photo-enhancer
```

Atau dari root repo: `docker compose up --build photo-enhancer` (lihat `docker-compose.yml`).

## Konfigurasi (environment variable)

| Variabel | Default | Keterangan |
|---|---|---|
| `MODEL` | `isnet-general-use` | model rembg. Alternatif lebih ringan: `u2netp` (lebih cepat, lebih kasar) |
| `STORAGE_DIR` | `storage` | tempat hasil sementara per job |
| `JOB_TTL_MINUTES` | `60` | folder job lebih tua dari ini dihapus otomatis (`0` = nonaktif) |
| `OMP_NUM_THREADS` | `2` | thread CPU untuk inferensi |

`.env.example` hanya referensi, tidak dimuat otomatis.

## Tes

```bash
pip install -r requirements-dev.txt
python -m pytest                                  # cepat, model diganti stub
```

## Catatan produksi

- **Service internal saja.** `/assets` tidak punya autentikasi. Jangan buka port ini ke internet; hanya BE yang boleh memanggilnya (lihat `docker-compose.yml`).
- **Satu worker, satu inferensi sekaligus.** Request yang datang saat sibuk mendapat `503`; BE perlu retry atau antrean.
- Tambahkan di reverse proxy / BE: rate limiting per user dan batas ukuran body.
- Rentang versi di `requirements.txt` belum dikunci. Setelah lulus tes, simpan `pip freeze` sebagai lock file.
- Model dan hasil job ada di volume Docker (`/models`, `/service/storage`) agar tidak hilang saat container dibuat ulang.
