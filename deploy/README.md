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

## Sebelum mulai: yang perlu disiapkan

Kalau yang deploy bukan pemegang akun, minta hal ini lebih dulu ke Ancung:

| Kebutuhan | Dari mana | Catatan |
|---|---|---|
| Akses SSH ke VM DTETI | Asisten praktikum | Kunci SSH publik yang didaftarkan saat VM dibuat |
| Isi `.env` (R2, Resend, Gemini, Google Client ID) | Ancung | Kirim lewat chat pribadi atau password manager, **jangan** di grup atau di repo |
| Akses DNS `umkmin.site` | Ancung (akun Cloudflare) | Atau kirim IP publik VM ke Ancung, nanti dia yang mengisi record DNS |
| Domain terdaftar di Google Console | Ancung | Tambahkan `https://umkmin.site` di **Authorized JavaScript origins** agar tombol Masuk dengan Google muncul |

`POSTGRES_PASSWORD` dan `JWT_SECRET` dibuat sendiri di VM (lihat langkah 4), tidak perlu diminta.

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

### Latihan atau cadangan: AWS Free Plan

Daftar di <https://aws.amazon.com/free> (perlu kartu debit/kredit untuk verifikasi; akun Free Plan otomatis nonaktif saat kredit $200 habis, jadi tidak ada tagihan). Lalu buka **EC2 → Launch instance**:

| Setelan | Isi |
|---|---|
| Region (pojok kanan atas) | Region yang terkunci di *project* akun (lihat AWS Settings), mis. Sydney `ap-southeast-2`. Kalau bebas memilih: Singapore `ap-southeast-1` (Jakarta perlu diaktifkan dulu karena region *opt-in*) |
| Name | `umkmin` |
| AMI | Ubuntu Server 24.04 LTS |
| Instance type | `m7i-flex.large` (2 vCPU, 8 GB, berlabel *Free tier eligible*). Cadangan: `c7i-flex.large` (4 GB) |
| Key pair | **Create new key pair**, tipe RSA, format `.pem`; simpan filenya |
| Network settings | Centang **Allow SSH**, **Allow HTTPS**, **Allow HTTP** from the internet |
| Storage | 30 GiB gp3 |

> Jangan pilih `t3.micro`/`t3.small`: RAM 1–2 GB tidak cukup untuk AI Studio.

Setelah instance *Running*:

1. **Elastic IP:** EC2 → Elastic IPs → **Allocate**, lalu **Associate** ke instance `umkmin`. IP ini yang dipakai di langkah 2, dan tidak berubah walau instance di-stop.
2. **SSH dari Windows (PowerShell):**

   ```powershell
   icacls .\umkmin.pem /inheritance:r /grant:r "$(whoami):R"
   ssh -i .\umkmin.pem ubuntu@<Elastic IP>
   ```

   User default AMI Ubuntu adalah `ubuntu`.
3. Lanjutkan ke langkah 2 di bawah.

Selesai latihan: **Stop** instance (bisa dinyalakan lagi) atau **Terminate** + **Release** Elastic IP (hapus permanen) supaya kredit tidak terpakai.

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


## 6. Cek setelah jalan

Lakukan berurutan di `https://umkmin.site`, sebaiknya juga dari HP:

1. `docker compose ps` menunjukkan kelima service `running` (atau `healthy`).
2. `https://api.umkmin.site/api/health` menjawab OK, dan halaman Beranda terbuka dengan gembok HTTPS.
3. Daftar akun baru: kode OTP masuk ke email (cek folder spam).
4. Lengkapi profil toko, lalu unggah produk dengan foto asli.
5. Jadikan foto studio (AI Studio) dan perbaiki deskripsi dengan AI. Foto pertama bisa lebih lama karena model AI baru diunduh.
6. Dari akun kedua: suka, komentar, ikuti toko, dan tombol Pesan membuka WhatsApp.

Database baru masih kosong. Isi beberapa produk contoh dengan foto asli sebelum presentasi supaya feed tidak kosong.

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

- **HTTPS gagal / sertifikat tidak terbit:** pastikan record DNS sudah mengarah ke IP VM (`nslookup umkmin.site`), proxy Cloudflare dalam mode **DNS only**, dan port 80/443 terbuka di NSG (Azure) atau security group (AWS). Lihat `docker compose logs caddy`.
- **Backend terus restart:** biasanya password database salah atau `.env` belum lengkap. Lihat `docker compose logs backend`.
- **AI terlalu lambat atau kehabisan RAM:** ganti `ENHANCER_MODEL=u2netp` di `.env`, lalu `docker compose up -d photo-enhancer`.
- **Upload gambar mengembalikan 503:** variabel `R2_*` di `.env` belum diisi.
