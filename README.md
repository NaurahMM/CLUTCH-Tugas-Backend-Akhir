# CLUTCH — Catatan List Ujian & Tugas Kuliah Harian

**Final Project Study Club Backend Basic — KSM Veterantech UPNVJ 2026**
**Nama:** Naurah Mecca Mairi

**CLUTCH** adalah aplikasi web dan backend berbasis **REST API** untuk membantu mahasiswa mencatat dan mengelola **tugas** serta **jadwal ujian** perkuliahan. Aplikasi menyediakan pengelolaan data (CRUD), pemantauan deadline, pengaturan prioritas, filter & sorting, ringkasan akademik, serta tampilan web interaktif lengkap dengan kalender bulanan.

Aplikasi ini dikembangkan dari project CLI *Sistem Manajemen Tugas Kuliah* (data disimpan di `tasks.json`), lalu diubah menjadi REST API dengan **Express.js** dan **MongoDB**, dengan arsitektur modular **Route → Controller → Service → Model**.

## Fitur Utama

| Fitur | Keterangan |
|---|---|
| Create Activity | Menambahkan tugas atau ujian baru |
| Read Activities | Melihat seluruh kegiatan |
| Activity Detail | Melihat detail kegiatan berdasarkan ID |
| Update Activity | Memperbarui informasi kegiatan (`PUT` / `PATCH`) |
| Delete Activity | Menghapus kegiatan dengan modal konfirmasi kustom |
| Filter & Sort | Filter jenis, mata kuliah, status (termasuk `Terlambat`), prioritas, rentang deadline; urut berdasarkan deadline/prioritas/judul |
| Pemantauan Deadline | Setiap kegiatan otomatis punya `sisaHari` dan `statusDeadline` (Aman / Segera / Hari ini / Terlambat / Selesai) |
| Academic Summary | Ringkasan jumlah tugas & ujian, status, terlambat, kegiatan 7 hari ke depan, serta ujian terdekat |
| Kalender & Agenda Tanggal | Modal kalender bulanan dengan indikator warna (kuning untuk Tugas, merah untuk Ujian) dan daftar kegiatan per tanggal |
| Frontend Web | Antarmuka web (HTML/CSS/JS) yang disajikan langsung oleh Express di `http://localhost:5000` |

Semua data disimpan dalam satu collection MongoDB: `academicActivities`.

## Teknologi dan Dependencies

- Node.js (disarankan v18 atau lebih baru) dengan ES Modules
- Express.js — framework REST API
- MongoDB — database
- Mongoose — ODM untuk MongoDB
- dotenv — membaca konfigurasi dari file `.env`
- nodemon *(dev)* — restart server otomatis saat development
- Postman — pengujian API
- MongoDB Atlas / MongoDB Compass — manajemen & monitoring database
- Frontend: HTML, CSS, dan JavaScript murni (tanpa library tambahan)

## Struktur Folder

```text
CLUTCH/
├── controllers/
│   └── activityController.js   # Menangani request & response (HTTP layer)
├── services/
│   └── activityService.js      # Logika bisnis, validasi, query database
├── routes/
│   └── activityRoutes.js       # Definisi endpoint
├── models/
│   └── AcademicActivity.js     # Schema Mongoose (collection academicActivities)
├── config/
│   └── database.js             # Koneksi MongoDB
├── public/                     # Frontend (disajikan Express)
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── logo.png
├── index.js                    # Entry point server
├── seed.js                     # (opsional) mengisi data contoh
├── .env                        # Konfigurasi lokal (tidak di-commit)
├── .env.example                # Contoh konfigurasi
├── .gitignore
├── package.json
├── CLUTCH.postman_collection.json
└── README.md
```

## Instalasi dan Menjalankan Server

1. Pastikan **Node.js** sudah terpasang dan kamu memiliki cluster aktif di **MongoDB Atlas** (pastikan IP address perangkat sudah terdaftar di menu *Network Access* Atlas). Alternatif: gunakan MongoDB Community Server lokal.
2. Clone repository lalu masuk ke foldernya:
   ```bash
   git clone <url-repository-kamu>
   cd CLUTCH
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Salin `.env.example` menjadi `.env`, lalu sesuaikan:
   ```env
   PORT=5000
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/clutch?appName=Cluster0
   TIMEZONE=Asia/Jakarta
   ```
   *(Catatan: Jika jaringan/ISP memblokir DNS SRV `mongodb+srv://`, gunakan Standard Connection String `mongodb://...` dari MongoDB Atlas).*
5. *(Opsional)* Isi database dengan data contoh (**menghapus** isi collection `academicActivities`):
   ```bash
   npm run seed
   ```
6. Jalankan server:
   ```bash
   npm start        # mode biasa
   npm run dev      # mode development (nodemon)
   ```
7. Buka `http://localhost:5000` untuk tampilan web. Untuk melihat isi database, buka **Data Explorer** di MongoDB Atlas (atau connect melalui MongoDB Compass) lalu buka database `clutch` → collection `academicActivities`.

## Format Data Kegiatan

```json
{
  "_id": "6b0934f0f3cc0e5f587c448b",
  "judul": "UTS Basis Data",
  "jenis": "Ujian",
  "mataKuliah": "Basis Data",
  "deadline": "2026-12-03T00:00:00.000Z",
  "prioritas": "Tinggi",
  "status": "Belum selesai",
  "catatan": "Materi: ERD, normalisasi, SQL dasar",
  "sisaHari": 6,
  "statusDeadline": "Aman"
}
```

| Field | Wajib | Nilai |
|---|---|---|
| `judul` | Ya | teks |
| `jenis` | Ya | `Tugas` atau `Ujian` |
| `mataKuliah` | Ya | teks |
| `deadline` | Ya | `YYYY-MM-DD` (untuk Ujian = tanggal ujian) |
| `prioritas` | Tidak | `Tinggi`, `Sedang` (default), `Rendah` |
| `status` | Tidak | `Belum selesai` (default), `Sedang dikerjakan`, `Selesai` |
| `catatan` | Tidak | teks |

`sisaHari` dan `statusDeadline` dihitung otomatis oleh server (tidak disimpan di database).

## Daftar Endpoint API

| Method | Endpoint | Fungsi | Status sukses |
|---|---|---|---|
| GET | `/` | Halaman frontend CLUTCH | 200 |
| GET | `/api` | Pesan selamat datang API | 200 |
| POST | `/activities` | Menambahkan tugas/ujian baru | 201 |
| GET | `/activities` | Menampilkan semua kegiatan (mendukung filter, search, sort) | 200 |
| GET | `/activities/summary` | Ringkasan akademik | 200 |
| GET | `/activities/:id` | Detail kegiatan berdasarkan ID (Path Parameter) | 200 |
| PUT | `/activities/:id` | Memperbarui kegiatan (hanya field yang dikirim) | 200 |
| PATCH | `/activities/:id` | Memperbarui sebagian data, mis. status | 200 |
| DELETE | `/activities/:id` | Menghapus kegiatan | 200 |

### Query Parameter untuk `GET /activities`

| Parameter | Contoh | Fungsi |
|---|---|---|
| `jenis` | `?jenis=Ujian` | Filter jenis kegiatan |
| `mataKuliah` | `?mataKuliah=basis` | Filter mata kuliah (sebagian kata, tidak peka huruf besar/kecil) |
| `status` | `?status=Selesai` | Filter status |
| `prioritas` | `?prioritas=Tinggi` | Filter prioritas |
| `search` | `?search=oop` | Cari di judul atau mata kuliah |
| `dariTanggal`, `sampaiTanggal` | `?dariTanggal=2026-12-01&sampaiTanggal=2026-12-31` | Filter rentang deadline |
| `terlambat` | `?terlambat=true` | Hanya yang lewat deadline dan belum selesai |
| `sortBy` | `?sortBy=prioritas` | `deadline` (default), `prioritas`, `judul`, `mataKuliah`, `createdAt` |
| `order` | `?order=desc` | `asc` (default) atau `desc` |

Parameter dapat dikombinasikan, contoh: `GET /activities?jenis=Tugas&status=Belum selesai&sortBy=deadline&order=asc`

### Contoh Request dan Response

`POST /activities`
```json
{
  "judul": "Makalah Jaringan Komputer",
  "jenis": "Tugas",
  "mataKuliah": "Jaringan Komputer",
  "deadline": "2026-12-10",
  "prioritas": "Tinggi"
}
```
Response `201 Created`:
```json
{
  "status": "success",
  "message": "Kegiatan berhasil ditambahkan",
  "data": { "_id": "...", "judul": "Makalah Jaringan Komputer", "jenis": "Tugas", "...": "..." }
}
```

`GET /activities/summary`
```json
{
  "status": "success",
  "data": {
    "total": 5,
    "perJenis": { "Tugas": 3, "Ujian": 2 },
    "perStatus": { "Belum selesai": 3, "Sedang dikerjakan": 1, "Selesai": 1 },
    "selesai": 1,
    "belumSelesai": 4,
    "terlambat": 1,
    "deadline7HariKedepan": 2,
    "prioritasTinggiBelumSelesai": 3,
    "adaPrioritasTinggiBelumSelesai": true,
    "semuaSelesai": false,
    "ujianTerdekat": { "judul": "UTS Basis Data", "sisaHari": 6, "...": "..." }
  }
}
```

### HTTP Status Code

| Kode | Arti |
|---|---|
| 200 | Request berhasil |
| 201 | Data berhasil dibuat |
| 400 | Data tidak lengkap/tidak valid, ID salah format, query tidak valid, atau body bukan JSON valid |
| 404 | Kegiatan atau endpoint tidak ditemukan |
| 500 | Kesalahan server |

Format error: `{ "status": "error", "message": "..." }`

## Pengujian dengan Postman

1. Import file `CLUTCH.postman_collection.json` ke Postman.
2. Pastikan server berjalan, lalu jalankan request secara berurutan (variabel `baseUrl` = `http://localhost:5000`).
3. Request **Create Activity (Tugas)** otomatis menyimpan `_id` ke variabel `activityId` yang dipakai request Detail, Update, dan Delete.
4. Collection berisi 4 grup: **CRUD**, **Query Parameter**, **Academic Summary**, dan **Error Handling** dengan total 26 test assertions (`Passed: 26, Failed: 0`).
5. Bukti hasil pengujian lengkap dapat dilihat pada folder **docs/**.

## Git dan GitHub

```bash
git init
git add .
git commit -m "feat: CLUTCH REST API"
git branch -M main
git remote add origin <url-repository-kamu>
git push -u origin main
```