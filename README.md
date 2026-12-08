# NutriCheck UNTAD & Kota Palu (v2.0)

Pengembangan lanjutan dari proyek **NutriCheck** (Project Based 1) untuk memenuhi standar industri pada **Project Based 2** dengan latar **Universitas Tadulako (UNTAD) dan Kota Palu, Sulawesi Tengah**. Proyek ini mencakup **Backend API** (Node.js native HTTP + MongoDB Atlas + REST v1/v2 + GraphQL) dan **Frontend Web** (React + Vite + Tailwind CSS).

## Anggota Kelompok 3
- Muh. Zufar Fauzan (`F5512520074`)
- Nanda Chairunnisa (`F5512520041`)
- Juan Terrin K. Samatimbang (`F5512520051`)
- Mutiara Fajarianti (`F5512520043`)
- Muh. Rizky Jumadil M. (`F5512520045`)

## Struktur Proyek
```text
Project_Based_2/
├── Servernya/                  # Backend Node.js Native HTTP
│   ├── Config/
│   │   ├── db.js               # Koneksi MongoDB Atlas & seeding data awal
│   │   └── env.js              # Loader .env manual berbasis modul fs
│   ├── Controller/             # Handler auth, REST v1, dan REST v2
│   ├── GraphQL/
│   │   └── graphql-handler.js  # Schema, resolver, & handler POST /graphql
│   ├── Middleware/
│   │   └── middleware.js       # Validasi x-api-key, Bearer JWT, & RBAC
│   ├── Route/                  # Routing /login, /register, /v1/*, /v2/*
│   ├── Service/                # Business logic & integrasi Public API
│   ├── Utils/                  # Helper HTTP/CORS, hash scrypt, & JWT HMAC
│   ├── Validation/             # Validasi payload input request
│   └── server.js               # Entry point HTTP server
├── Frontendnya/                # Frontend React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── api/client.js       # Wrapper fetch + header Authorization/x-api-key
│   │   ├── components/         # Layout & ProtectedRoute (berbasis role)
│   │   ├── context/            # AuthContext (sesi login di localStorage)
│   │   └── pages/              # Halaman Dashboard, Lokasi, Makanan, Log, Admin, GraphQL Explorer, Profil
│   ├── .env.example
│   └── vite.config.js          # Proxy /api ke backend & injeksi x-api-key otomatis
├── .env.example                # Contoh konfigurasi environment backend
├── openapi.yaml                # Spesifikasi OpenAPI 3.0.3
└── package.json
```

## Arsitektur & Teknologi

### Backend (`Servernya/`)
- **Runtime:** Node.js murni dengan modul bawaan `http`, `fs`, `crypto`, `path`, dan `fetch` (tanpa Express/Fastify/dotenv/jsonwebtoken).
- **Package Eksternal:** `graphql` (`^16.15.0`) dan driver resmi `mongodb` (`^7.10.0`, tanpa ODM Mongoose).
- **Penyimpanan Data:** MongoDB Atlas (`namaDB` pada `.env`, default contoh `db_nutricheck`) dengan koleksi `Users`, `Locations`, `Foods`, dan `Food_Logs`.
- **Keamanan & Otorisasi:**
  - Validasi header `x-api-key` pada **seluruh request** (REST `/v1`, `/v2`, `/login`, `/register`, dan `/graphql`) menggunakan perbandingan waktu konstan (`crypto.timingSafeEqual`).
  - Hash password menggunakan `crypto.scryptSync` + salt acak 16-byte.
  - Signed JWT manual menggunakan HMAC-SHA256 (`crypto.createHmac`) dengan masa berlaku (`TOKEN_EXPIRES_IN`, default `3600` detik).
  - Otorisasi berbasis role (**RBAC**):
    - `admin`: akses penuh (kelola lokasi & katalog makanan, serta lihat/kelola catatan konsumsi).
    - `mahasiswa`: baca lokasi & katalog makanan serta CRUD catatan konsumsi milik sendiri.
  - Dukungan header CORS termasuk expose header `Location`, `Deprecation`, dan `Sunset`.
- **Integrasi 2 Public API (Backend-Only + Fault Tolerant):**
  1. **Open-Meteo API:** Cuaca real-time area Kampus UNTAD & Kota Palu (dengan in-memory cache 5 menit, timeout 4 detik, dan fallback aman) + rekomendasi hidrasi.
  2. **Open Food Facts API:** Pencarian katalog gizi produk makanan (timeout 5 detik, fallback ke array kosong) yang hasilnya otomatis disimpan sebagai cache ke koleksi lokal `Foods` di MongoDB.
- **API Versioning (`/v1` & `/v2`):**
  - `/v1/*`: mempertahankan format datar Project Based 1 dan menyertakan header `Sunset` & `Deprecation`.
  - `/v2/*`: menerapkan *breaking change* (`portionGram`, objek bersarang `nutrition`, relasi `locationId`/`foodId`, dan operasi `PUT`).
- **GraphQL:** Endpoint `POST /graphql` pada server HTTP yang sama, memakai service, middleware `x-api-key`, JWT, dan aturan RBAC yang sama dengan REST.
- **Dokumentasi API:** Spesifikasi OpenAPI 3.0.3 tersedia di [openapi.yaml](openapi.yaml).

### Frontend (`Frontendnya/`)
- **Stack:** React 19, Vite 8, Tailwind CSS v4, React Router DOM v7, dan Lucide React.
- **Fitur Halaman:**
  - **Autentikasi (`/login`, `/register`):** Login dengan Bearer token dan registrasi akun mahasiswa baru.
  - **Dashboard Nutrisi (`/dashboard`):** Ringkasan total kalori & makronutrien harian beserta informasi cuaca real-time Kampus UNTAD & tips hidrasi.
  - **Lokasi Kantin & Kuliner (`/locations`, `/locations/:id`):** Daftar lokasi area UNTAD & Kota Palu dengan filter kategori (`kantin_kampus`, `kuliner_kota`, `kafe_belajar`), cuaca real-time per lokasi, serta daftar menu terkait.
  - **Katalog & Pencarian Makanan (`/foods`):** Filter katalog lokal maupun pencarian hybrid (lokal + Open Food Facts) dengan tombol pintas untuk langsung mencatat konsumsi.
  - **Riwayat Konsumsi (`/food-logs`):** CRUD lengkap catatan makan harian (`sarapan`, `makan_siang`, `makan_malam`, `camilan`) dengan filter tanggal, lokasi, dan opsi `allUsers` khusus admin.
  - **Admin Panel (`/admin/locations`, `/admin/foods`):** Halaman khusus role `admin` untuk tambah, ubah, dan hapus data lokasi serta katalog makanan.
  - **GraphQL Explorer (`/graphql-playground`):** Playground interaktif untuk menjalankan query dan mutation GraphQL lengkap dengan preset siap pakai.
  - **Profil & Akun (`/profile`):** Informasi pengguna aktif, role, masa berlaku token, dan logout.

## Cara Menjalankan

### 1. Konfigurasi Backend & Database
1. **Instalasi dependensi backend (di direktori root):**
   ```bash
   npm install
   ```
2. **Konfigurasi `.env`:**
   Salin `.env.example` menjadi `.env` (jika belum ada), lalu lengkapi variabel berikut:
   ```bash
   cp .env.example .env
   ```
   Variabel pada `.env`:
   - `PORT`: Port server HTTP (default `3000`)
   - `API_KEY`: Kunci API untuk validasi header `x-api-key`
   - `SECRET_KEY`: Secret key untuk penandatanganan JWT HMAC-SHA256
   - `TOKEN_EXPIRES_IN`: Masa berlaku token dalam detik (default `3600`)
   - `SUNSET_DATE`: Nilai header `Sunset` untuk endpoint `/v1/*` (default `Wed, 30 Jun 2027 23:59:59 GMT`)
   - `usernameDB`, `passwordDB`, `namaDB`: Kredensial dan nama database MongoDB Atlas
   - `CORS_ORIGIN` *(opsional)*: Origin CORS yang diizinkan (default mengikuti origin request atau `*`)

3. **Menjalankan Backend Server:**
   ```bash
   npm start
   ```
   atau menggunakan flag native Node.js untuk membaca `.env`:
   ```bash
   npm run start:env
   ```
   Saat pertama kali berjalan, server otomatis melakukan *seeding* akun demo, 5 lokasi kantin/kuliner UNTAD & Palu, 5 menu lokal, dan 2 catatan konsumsi awal jika koleksi masih kosong.

### 2. Menjalankan Frontend Web (`Frontendnya/`)
1. **Instalasi dependensi frontend:**
   ```bash
   cd Frontendnya
   npm install
   ```
2. **Konfigurasi environment frontend (opsional saat development):**
   Saat dijalankan dengan `npm run dev` atau `npm run preview`, `Frontendnya/vite.config.js` otomatis mem-proxy `/api` ke backend (`http://localhost:<PORT>`) dan menyisipkan header `x-api-key` dari `.env` di root proyek.
   Jika ingin mengarahkan frontend langsung ke URL backend lain (misalnya untuk production build), salin `Frontendnya/.env.example` menjadi `Frontendnya/.env` dan isi `VITE_API_URL` serta `VITE_API_KEY`:
   ```bash
   cp .env.example .env
   ```
3. **Menjalankan development server frontend:**
   ```bash
   npm run dev
   ```
   Perintah lain di `Frontendnya/`:
   - `npm run build` — build produksi ke folder `Frontendnya/dist`
   - `npm run preview` — preview hasil build produksi
   - `npm run lint` — pemeriksaan kode dengan ESLint

## Akun Demo Bawaan
| Username | Password | Role | Hak Akses |
| :--- | :--- | :--- | :--- |
| `admin` | `AdminUntad2026!` | `admin` | Akses penuh semua endpoint, CRUD lokasi/katalog, & lihat semua catatan |
| `mahasiswa` | `Mahasiswa2026!` | `mahasiswa` | Baca lokasi & katalog serta CRUD catatan konsumsi pribadi |

## Ringkasan Endpoint Utama
Semua request wajib menyertakan header `x-api-key`.

- **Auth:**
  - `POST /register` — Registrasi akun baru (role default `mahasiswa`, username min. 3 karakter, password min. 8 karakter)
  - `POST /login` — Login untuk mendapatkan Bearer JWT token
- **REST v2:**
  - **Locations:** `GET /v2/locations` (`?category=`), `GET /v2/locations/:id`, `POST /v2/locations` *(admin)*, `PUT /v2/locations/:id` *(admin)*, `DELETE /v2/locations/:id` *(admin)*
  - **Foods:** `GET /v2/foods` (`?locationId=&category=&search=`), `GET /v2/foods/search?q=...` *(hybrid lokal + Open Food Facts)*, `GET /v2/foods/:id`, `POST /v2/foods` *(admin)*, `PUT /v2/foods/:id` *(admin)*, `DELETE /v2/foods/:id` *(admin)*
  - **Food Logs *(Auth)*:** `GET /v2/food-logs` (`?date=&locationId=&allUsers=true`), `POST /v2/food-logs`, `DELETE /v2/food-logs` *(hapus semua log milik pengguna)*, `GET /v2/food-logs/:id`, `PUT /v2/food-logs/:id`, `DELETE /v2/food-logs/:id`
  - **Nutrition Summary *(Auth)*:** `GET /v2/nutrition-summary` (`?date=YYYY-MM-DD`)
- **REST v1 (Deprecated + Header `Sunset` & `Deprecation`):**
  - `POST /v1/auth/register`, `POST /v1/auth/login`
  - `GET /v1/menu/search?q=...` *(Auth)*, `GET /v1/menu/history` (`?date=&all=true`, *Auth*), `GET /v1/menu/summary` (`?date=`, *Auth*)
- **GraphQL:**
  - `POST /graphql`
    - **Query:** `locations`, `location`, `foods`, `food`, `foodLogs` *(Auth)*, `nutritionSummary` *(Auth)*
    - **Mutation:** `createFoodLog` *(Auth)*, `updateFoodLog` *(Auth)*, `deleteFoodLog` *(Auth)*, `createFood` *(admin)*, `deleteFood` *(admin)*
