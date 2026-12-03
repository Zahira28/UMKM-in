# Panduan Deploy UMKM-in ke VM (IaaS)

Seluruh aplikasi berjalan di **satu VM Linux** dengan Docker Compose:

| Service | Fungsi | Akses publik |
|---|---|---|
| `caddy` | Reverse proxy + HTTPS otomatis (Let's Encrypt) | port 80 & 443 |
| `frontend` | Next.js (mode standalone) | `https://umkmin.site` |
| `backend` | Go Fiber REST API + Swagger | `https://api.umkmin.site` |
| `postgres` | Database PostgreSQL 17 | internal saja |
| `photo-enhancer` | AI hapus background (FastAPI + rembg) | internal saja |

Foto disimpan di **Cloudflare R2** (`https://media.umkmin.site`), dan caption AI memakai **Gemini API**, sehingga keduanya tidak membebani VM.

Perkiraan RAM (hasil uji lokal): sekitar 2,2 GB saat AI memproses foto (photo-enhancer ~2 GB, sisanya < 200 MB) + OS ~0,4 GB, dari total 4 GB. Swap 2 GB disiapkan sebagai cadangan.

---

## 1. Buat VM

### Azure DTETI (untuk presentasi)

Ikuti batasan dari asisten praktikum:

- **Nama VM:** `reguler-kelompok-<nomor>` atau `iup-kelompok-<nomor>`
- **Image:** Ubuntu Server 24.04 LTS
- **Size:** `Standard_B2ls_v2` (2 vCPU, 4 GiB RAM)
- **OS disk:** Standard SSD (LRS), **maksimal 32 GiB**, tanpa data disk tambahan
- **Networking:** 1 Public IP (Standard SKU) + NSG standar
- **Inbound ports (NSG):** `22` (SSH), `80` (HTTP), `443` (HTTPS)
- **Authentication:** SSH public key

> VM DTETI hanya boleh dinyalakan mulai H-1 presentasi. Latih seluruh langkah ini lebih dulu di Azure for Students dengan size yang sama.

### Latihan: Azure for Students

Klaim kredit di <https://azure.microsoft.com/free/students> dengan email `@365.ugm.ac.id`, lalu buat VM dengan spesifikasi yang sama seperti di atas.

## 2. Arahkan domain ke VM (Cloudflare)

Di dashboard Cloudflare, buka `umkmin.site` → **DNS → Records**, lalu tambahkan:

| Type | Name | Content | Proxy status |
|---|---|---|---|
| A | `@` | `<IP publik VM>` | DNS only (awan abu-abu) |
| A | `api` | `<IP publik VM>` | DNS only (awan abu-abu) |
| A | `www` | `<IP publik VM>` | DNS only (awan abu-abu) |

Gunakan **DNS only** agar Caddy bisa menerbitkan sertifikat HTTPS sendiri. Record `media` sudah dibuat otomatis oleh R2, jadi jangan diubah.

Setiap kali VM baru dibuat (misalnya pindah dari VM latihan ke VM DTETI), cukup ganti IP pada tiga record di atas.

## 3. Siapkan VM

SSH ke VM, lalu:

```bash
git clone https://github.com/Zahira28/UMKM-in.git
cd UMKM-in
sudo bash deploy/setup-vm.sh
exit   # logout, lalu SSH lagi agar grup docker aktif
```

Script ini memasang swap 2 GB, Docker Engine + Compose, dan batas ukuran log container.

## 4. Isi konfigurasi

```bash
cd UMKM-in
cp .env.example .env
nano .env
```

Isi semua nilai yang kosong. Untuk membuat password dan secret acak:

```bash
openssl rand -hex 24   # untuk POSTGRES_PASSWORD
openssl rand -hex 32   # untuk JWT_SECRET
```

## 5. Jalankan

```bash
docker compose up -d --build
```

Build pertama memakan waktu sekitar 5–10 menit. Model AI (~180 MB) diunduh otomatis saat photo-enhancer pertama kali berjalan.

Cek status:

```bash
docker compose ps
curl https://api.umkmin.site/api/health
```

Buka `https://umkmin.site` dan `https://api.umkmin.site/swagger` di browser.

## Operasional

| Kebutuhan | Perintah |
|---|---|
| Lihat log semua service | `docker compose logs -f` |
| Lihat log satu service | `docker compose logs -f backend` |
| Update ke versi terbaru `main` | `git pull && docker compose up -d --build` |
| Restart satu service | `docker compose restart backend` |
| Cek pemakaian RAM/CPU | `docker stats` |
| Matikan semua | `docker compose down` (data tetap tersimpan di volume) |
| Backup database | `docker compose exec postgres pg_dump -U umkmin umkmin_db > backup.sql` |

## Troubleshooting

- **HTTPS gagal / sertifikat tidak terbit:** pastikan record DNS sudah mengarah ke IP VM (`nslookup umkmin.site`), proxy Cloudflare dalam mode **DNS only**, dan port 80/443 terbuka di NSG. Lihat `docker compose logs caddy`.
- **Backend terus restart:** biasanya password database salah atau `.env` belum lengkap. Lihat `docker compose logs backend`.
- **AI terlalu lambat atau kehabisan RAM:** ganti `ENHANCER_MODEL=u2netp` di `.env`, lalu `docker compose up -d photo-enhancer`.
- **Upload gambar mengembalikan 503:** variabel `R2_*` di `.env` belum diisi.
