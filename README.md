<div align="center">

<img src="docs/readme/mark.svg" alt="UMKM-in" width="96" height="96">

# UMKM-in

### Etalase digital untuk produk UMKM lokal.

Penjual cukup memotret produk dengan ponsel. **AI Studio menghapus latar foto dan menggantinya dengan latar studio**, lalu **AI merapikan deskripsi singkat menjadi teks promosi lengkap dengan tagar**. Pembeli menemukan produk dari **toko terdekat** dan memesan langsung lewat **WhatsApp penjual**.

<br>

![Go](https://img.shields.io/badge/Go-Fiber%20v2-00ADD8?style=for-the-badge&logo=go&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-rembg-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-3.5%20Flash%20Lite-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)

<br>

### Coba sekarang

| | |
|---|---|
| **Aplikasi web** | **[umkmin.site](https://umkmin.site)** |
| **Video demo** | **[youtu.be/-VwyJUJ4EJ8](https://youtu.be/-VwyJUJ4EJ8)** |
| **Dokumentasi API (Swagger)** | **[api.umkmin.site/swagger](https://api.umkmin.site/swagger)** |
| **Halaman proyek** (latar belakang, analisis kompetitor, SDLC, ERD, wireframe) | **[zahira28.github.io/UMKM-in](https://zahira28.github.io/UMKM-in/)** |

**[Masalah](#masalah)** ·
**[Fitur](#fitur)** ·
**[Cara kerja](#cara-kerja)** ·
**[Teknologi](#teknologi-dan-alasannya)** ·
**[Menjalankan lokal](#menjalankan-lokal)** ·
**[Deploy](#deploy)** ·
**[Tim](#tim)**

Senior Project TI, Departemen Teknik Elektro dan Teknologi Informasi, Fakultas Teknik, Universitas Gadjah Mada.

<br>

<a href="https://umkmin.site"><img src="docs/readme/cover.webp" alt="Beranda UMKM-in di laptop" width="820"></a>

</div>

---

## Masalah

Banyak pelaku UMKM punya produk yang bagus, tetapi sulit tampil menarik di internet.

1. **Foto seadanya.** Foto diambil dengan ponsel di atas meja rumah dengan cahaya seadanya. Jasa foto produk umumnya Rp 30.000 sampai Rp 100.000 per foto, berat untuk usaha mikro.
2. **Deskripsi singkat.** Penjual merangkap produksi, pengemasan, dan pengiriman, jadi keterangan produk sering hanya satu kalimat.
3. **Tidak terlihat di sekitar.** Di marketplace besar, hasil pencarian didominasi toko beranggaran iklan. Pembeli di lingkungan yang sama tidak tahu toko itu ada, padahal jaraknya dekat.

Latar belakang lengkap dengan sumber data ada di [halaman proyek](https://zahira28.github.io/UMKM-in/).

---

## Fitur

<div align="center">
<img src="docs/readme/phone-beranda.webp" alt="Beranda" width="190"> <img src="docs/readme/phone-terdekat.webp" alt="Tab Terdekat" width="190"> <img src="docs/readme/phone-komentar.webp" alt="Komentar dan balasan penjual" width="190"> <img src="docs/readme/phone-profil.webp" alt="Profil toko" width="190">
</div>

<br>

| Fitur | Untuk siapa | Isinya |
|---|---|---|
| **Beranda** | Pembeli | Feed produk terbaru dari berbagai toko, dengan foto, harga, lokasi toko, dan tagar yang bisa diklik |
| **Terdekat** | Pembeli | Produk diurutkan dari toko yang paling dekat dengan lokasi pembeli (rumus Haversine di PostgreSQL) |
| **Jelajahi** | Pembeli | Cari lewat nama produk, kategori, atau tagar |
| **Suka dan komentar** | Pembeli dan penjual | Pembeli menyukai dan mengomentari produk, penjual membalas di utas yang sama |
| **Profil toko dan Ikuti** | Pembeli | Daftar produk toko, jumlah pengikut, dan tombol Ikuti |
| **Pesan lewat WhatsApp** | Pembeli | Membuka chat WhatsApp penjual dengan draf pesanan yang sudah terisi |
| **AI Studio** | Penjual | Latar foto dihapus otomatis lalu diganti latar studio pilihan, dengan bayangan |
| **Perbaiki dengan AI** | Penjual | Deskripsi singkat dirapikan menjadi teks promosi plus tagar, tanpa menambah fakta yang tidak ditulis penjual |
| **Akun** | Semua | Daftar dengan OTP lewat email atau masuk dengan Google. Setiap akun mendapat 10 kredit AI |

### Sebelum dan sesudah AI Studio

<div align="center">
<img src="docs/readme/before.webp" alt="Foto mie ayam asli dari ponsel" width="400"> <img src="docs/readme/after.webp" alt="Foto mie ayam setelah AI Studio" width="400">
</div>

| Sebelum | Sesudah, lewat Perbaiki dengan AI |
|---|---|
| Mie ayam bakso urat dengan pangsit goreng, kuah kaldu ayam kampung. | Nikmati kelezatan Mie Ayam Bakso yang disajikan lengkap dengan bakso urat, pangsit goreng yang renyah, serta kuah kaldu ayam kampung yang gurih. `#MieAyamBakso` `#BaksoUrat` `#PangsitGoreng` |

---

## Cara kerja

1. Penjual mengunggah foto produk dari ponsel. Foto dikirim ke **photo enhancer** (FastAPI + rembg, model ISNet) yang menghapus latar dan mengoreksi cahaya. Latar studio, posisi, dan bayangan disusun di browser.
2. Penjual menulis deskripsi singkat. Backend meminta **Gemini 3.5 Flash Lite** merapikannya dan menyarankan tagar. Setiap pemakaian AI mengurangi satu kredit.
3. Foto akhir disimpan di **Cloudflare R2** dan disajikan dari `media.umkmin.site`. Data produk masuk ke **PostgreSQL**.
4. Pembeli membuka Beranda atau Terdekat. Backend mengurutkan produk berdasarkan jarak toko dari lokasi pembeli.
5. Pembeli menekan Pesan, backend membuat link WhatsApp berisi draf pesanan ke nomor penjual.

### Arsitektur

```mermaid
flowchart LR
    U([Pembeli dan penjual]) --> C["<b>Caddy</b><br/>HTTPS otomatis"]

    subgraph VM["Satu VM AWS EC2, Docker Compose"]
        C --> FE["<b>Frontend</b><br/>Next.js 16, React 19"]
        C --> BE["<b>Backend</b><br/>Go Fiber, REST API"]
        BE --> DB[("<b>PostgreSQL 17</b><br/>toko, produk, komentar")]
        BE --> PE["<b>Photo enhancer</b><br/>FastAPI, rembg ISNet"]
    end

    BE -->|"deskripsi dan tagar"| GM["<b>Gemini API</b>"]
    BE -->|"simpan foto"| R2["<b>Cloudflare R2</b><br/>media.umkmin.site"]
    BE -->|"OTP email"| RS["<b>Resend</b>"]
    FE -.->|"tampilkan foto"| R2
```

<div align="center">
<img src="docs/readme/studio.webp" alt="AI Studio di laptop" width="720">
</div>

---

## Teknologi dan alasannya

| Bagian | Teknologi | Alasan |
|---|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript | Halaman dirender di server sehingga cepat dibuka, dan tiap halaman punya judul sendiri |
| Tampilan dan data | Tailwind CSS v4, TanStack Query, react-hook-form, zod | Tampilan konsisten lewat token desain, data API di-cache dan diperbarui otomatis, form divalidasi dari satu skema |
| Backend | Go, Fiber v2, GORM | Ringan dan cepat, satu biner kecil yang hemat memori di VM |
| Database | PostgreSQL 17 | Toko, produk, komentar, suka, dan pengikut saling berelasi. Jarak toko dihitung langsung di query |
| AI foto | FastAPI, rembg (ISNet), OpenCV | Model penghapus latar di-hosting sendiri dan jalan di CPU, tanpa biaya per foto |
| AI teks | Gemini 3.5 Flash Lite | Cepat dan masuk tier gratis, cukup untuk merapikan deskripsi tanpa menambah fakta |
| Penyimpanan foto | Cloudflare R2 | Tanpa biaya egress, foto tidak membebani disk VM |
| Email | Resend | Mengirim kode OTP dari domain `umkmin.site` |
| Infrastruktur | Docker Compose, Caddy, AWS EC2 | Lima layanan jalan sekaligus dengan satu perintah, HTTPS dari Caddy otomatis |

### Mengapa AWS, bukan Azure

UMKM-in meng-hosting model AI penghapus latar sendiri, dan model itu berjalan di VM yang sama dengan frontend, backend, database, dan Caddy. Saat memproses foto, photo enhancer saja memakai sekitar 2 GB RAM.

| | Azure for Students | AWS Free Plan |
|---|---|---|
| VM | `Standard_B2ls_v2` | EC2 `m7i-flex.large` |
| RAM | 4 GB | **8 GB** |
| Untuk UMKM-in | Mepet untuk lima layanan sekaligus, perlu swap | Cukup untuk model AI dan semua layanan berjalan bersamaan |

---

## Struktur repo

```text
UMKM-in/
├── frontend/              # Next.js, aplikasi web (lihat frontend/README.md)
├── backend/               # Go Fiber REST API dan Swagger (lihat backend/README.md)
├── ai/
│   ├── photo-enhancer/    # FastAPI + rembg, hapus latar foto (lihat ai/photo-enhancer/README.md)
│   └── caption/           # Prompt dan skrip uji "Perbaiki dengan AI" (lihat ai/caption/README.md)
├── deploy/                # Caddyfile, skrip setup VM, panduan deploy
├── docs/                  # Halaman proyek (GitHub Pages) dan kontrak API
├── docker-compose.yml     # Stack production, satu VM
└── .env.example           # Template variabel production
```

---

## Menjalankan lokal

Prasyarat: Go 1.22+, Node.js 20+, Python 3.11+, dan Docker (untuk PostgreSQL).

```bash
# 1. Database
cd backend
docker compose up -d            # PostgreSQL 17 di localhost:5432

# 2. Backend, http://localhost:8080 (Swagger di /swagger)
cp .env.example .env            # isi kredensial database dan secret
go mod tidy
go run ./cmd/api                # atau: air, untuk hot reload

# 3. Photo enhancer, http://localhost:8000/docs
cd ../ai/photo-enhancer
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000

# 4. Frontend, http://localhost:3000
cd ../../frontend
npm install
npm run dev
```

Detail tiap layanan ada di README masing-masing folder. Kontrak endpoint ada di [`docs/api-contract.md`](docs/api-contract.md) dan Swagger.

<details>
<summary><b>Ringkasan endpoint API</b> (prefix <code>/api/v1</code>)</summary>

| Grup | Endpoint |
|---|---|
| Auth | `POST /auth/register`, `/auth/verify-otp`, `/auth/resend-otp`, `/auth/login`, `/auth/google`, `GET/PUT /auth/me` |
| Kategori | `GET /categories` |
| Produk | `GET /products` (Terbaru atau Terdekat), `GET /products/:id`, `POST /products`, `PUT/DELETE /products/:id` |
| Interaksi | `GET/POST /products/:id/comments`, `PUT/DELETE /comments/:id`, `POST /products/:id/like` |
| Pesan | `GET /products/:id/whatsapp-order` |
| Pengguna | `GET /users/:username`, `/users/:username/followers`, `/users/:username/following`, `POST /users/:username/follow` |
| Media | `POST /upload` |
| AI | `POST /ai/studio-inpainting`, `POST /ai/generate-copywriting` |

</details>

---

## Deploy

Seluruh aplikasi berjalan di satu VM dengan satu perintah:

```bash
cp .env.example .env     # isi semua nilai yang kosong, jangan di-commit
docker compose up -d --build
```

Langkah lengkap, mulai dari membuat VM, DNS, sampai pemecahan masalah, ada di [`deploy/README.md`](deploy/README.md).

---

## Tim

**tim trio**

| Nama | NIM | Peran |
|---|---|---|
| Aulia Nur Fajri Tri Anggoro | 24/535054/TK/59327 | Ketua kelompok, backend |
| Josiah Hermes | 24/543958/TK/60463 | Frontend |
| Zahira Anindya Putri | 24/543202/TK/60347 | AI (photo enhancer dan caption) |

Aturan branch, commit, dan pull request ada di [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Kredit

* Narasi video demo dibuat dengan [ElevenLabs](https://elevenlabs.io).
* Penghapusan latar memakai [rembg](https://github.com/danielgatis/rembg) dengan model ISNet.
