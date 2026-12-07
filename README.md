# NutriCheck UNTAD & Kota Palu (v2.0)

Pengembangan lanjutan dari proyek **NutriCheck** (Project Based 1) untuk memenuhi standar industri pada **Project Based 2** dengan latar **Universitas Tadulako (UNTAD) dan Kota Palu, Sulawesi Tengah**.

## Anggota Kelompok 3
- Muh. Zufar Fauzan (`F5512520074`)
- Nanda Chairunnisa (`F5512520041`)
- Juan Terrin K. Samatimbang (`F5512520051`)
- Mutiara Fajarianti (`F5512520043`)
- Muh. Rizky Jumadil M. (`F5512520045`)

## Arsitektur & Teknologi
- **Runtime:** Node.js murni dengan modul bawaan `http`, `fs`, `crypto`, `path`, dan `fetch` (tanpa Express/Fastify/dotenv/jsonwebtoken).
- **Package Eksternal:** `graphql` dan driver resmi `mongodb` (tanpa ODM Mongoose).
- **Penyimpanan Data:** MongoDB Atlas (`db_nutricheck`) menggunakan koleksi `Users`, `Locations`, `Foods`, dan `Food_Logs`.
- **Keamanan:**
  - Validasi `x-api-key` pada **seluruh request** (REST `/v1`, `/v2`, `/login`, `/register`, dan `/graphql`).
  - Hash password menggunakan `crypto.scryptSync` + salt acak dan `crypto.timingSafeEqual`.
  - Signed JWT manual menggunakan HMAC-SHA256 (`crypto.createHmac`) dengan masa berlaku (`exp`).
  - Otorisasi berbasis role (**RBAC**): `admin` (akses penuh) dan `mahasiswa` (akses baca katalog & CRUD catatan makan milik sendiri).
- **Integrasi 2 Public API (Backend-Only + Fault Tolerant):**
  1. **Open-Meteo API:** Cuaca real-time area Kampus UNTAD & Kota Palu + rekomendasi hidrasi.
  2. **Open Food Facts API:** Pencarian katalog gizi makanan dengan fallback ke katalog lokal di MongoDB.
- **API Versioning (`/v1` & `/v2`):**
  - `/v1/*` tetap melayani format datar Project Based 1 dan menyertakan header `Sunset` & `Deprecation`.
  - `/v2/*` menerapkan *breaking change* (`portionGram`, objek bersarang `nutrition`, relasi `locationId`/`foodId`, dan operasi `PUT`).
- **GraphQL:** Endpoint `POST /graphql` pada server HTTP yang sama, memakai service dan aturan validasi yang sama dengan REST.
- **Dokumentasi:** Spesifikasi OpenAPI 3.0 tersedia di `openapi.yaml`.

## Cara Menjalankan

1. **Instalasi dependensi:**
   ```bash
   npm install
   ```
2. **Konfigurasi `.env`:**
   Salin `.env.example` menjadi `.env` (jika belum ada) dan lengkapi `API_KEY`, `SECRET_KEY`, `usernameDB`, `passwordDB`, dan `namaDB`:
   ```bash
   cp .env.example .env
   ```
3. **Menjalankan Server:**
   ```bash
   npm start
   ```
   atau menggunakan flag native Node.js:
   ```bash
   npm run start:env
   ```
4. **Menjalankan Client Console:**
   Di terminal terpisah:
   ```bash
   npm run client
   ```

## Akun Demo Bawaan
| Username | Password | Role | Hak Akses |
| :--- | :--- | :--- | :--- |
| `admin` | `AdminUntad2026!` | `admin` | Akses penuh semua endpoint & katalog |
| `mahasiswa` | `Mahasiswa2026!` | `mahasiswa` | Baca katalog & CRUD catatan konsumsi pribadi |

## Ringkasan Endpoint Utama
- **Auth:** `POST /register`, `POST /login`
- **REST v2:**
  - `GET / POST /v2/locations`, `GET / PUT / DELETE /v2/locations/:id`
  - `GET / POST /v2/foods`, `GET /v2/foods/search?q=...`, `GET / PUT / DELETE /v2/foods/:id`
  - `GET / POST / DELETE /v2/food-logs`, `GET / PUT / DELETE /v2/food-logs/:id`
  - `GET /v2/nutrition-summary`
- **REST v1 (Deprecated + Header `Sunset`):**
  - `POST /v1/auth/login`
  - `GET /v1/menu/search?q=...`, `GET /v1/menu/history`, `GET /v1/menu/summary`
- **GraphQL:** `POST /graphql`
