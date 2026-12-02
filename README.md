# Benahin

Aplikasi untuk melaporkan, melacak, dan memverifikasi perbaikan kerusakan fasilitas kampus secara real-time.

## Teknologi
- Frontend: React (Vite)
- Backend: Express.js + Server-Sent Events (SSE)
- Penyimpanan: JSON store (`server/data/db.json`)
- Container: Docker

## Fitur Utama
- **Pelaporan Fasilitas Terstruktur**: Pemetaan Fakultas, Gedung, Lantai/Area, dan Ruangan (Fakultas MIPA: Gedung E, Gedung D, dan Gedung A) beserta deteksi tingkat urgensi otomatis.
- **Real-Time Notification & Tracking**: Notifikasi instan saat status berubah (laporan diterima, teknisi mulai memperbaiki, perbaikan selesai, permintaan perbaikan ulang) melalui SSE serta timeline perkembangan di setiap laporan.
- **Before-After Repair Verification**: Admin/teknisi wajib mengunggah foto sesudah perbaikan sebelum menandai laporan selesai, dan pelapor pemilik laporan dapat membandingkan foto sebelum-sesudah untuk mengonfirmasi penyelesaian atau meminta perbaikan ulang.
- **Denah Kerusakan**: Visualisasi titik lokasi laporan berdasarkan gedung, lantai/area, dan tingkat urgensi.

## Menjalankan Secara Lokal
1. Install dependensi:
   ```bash
   npm install
   ```
2. Mode development (frontend Vite + backend Express berjalan bersamaan):
   ```bash
   npm run dev:all
   ```
3. Mode produksi:
   ```bash
   npm run build
   npm start
   ```

## Docker
Bangun image lokal atau jalankan container:
```bash
docker build -t benahin .
docker run -p 8080:80 benahin
```

## Design Pattern

Proyek Benahin mengimplementasikan pola desain (*design pattern*) berbasis React:

### 1. Hooks Pattern
Mengelola state dan siklus hidup komponen menggunakan React Hooks bawaan:
- **`useState`**: Mengelola state lokal pada antarmuka (contoh: data form di `src/components/ReportForm.jsx`, filter dan modal di `src/pages/Admin.jsx`, serta konfirmasi logout di `src/App.jsx`).
- **`useEffect`**: Menangani efek samping seperti sinkronisasi data autentikasi ke `localStorage` (`src/context/AuthProvider.jsx`), langganan SSE real-time (`src/context/ReportsProvider.jsx`), dan event listener resize responsif (`src/App.jsx`).

### 2. Custom Hooks & Provider Pattern
Memisahkan logika bisnis dan data bersama dari komponen antarmuka agar dapat digunakan ulang (*reusable*):
- **`useReports()`** (`src/context/ReportsContext.js`): Menyediakan akses terpusat untuk data laporan, notifikasi real-time, pembaruan status, serta verifikasi *before-after*.
- **`useAuth()`** (`src/context/AuthContext.js`): Mengelola sesi pengguna, login/logout, serta pemisahan hak akses antara peran Pelapor dan Admin.

## Anggota Tim
- Inayah Kamila Nurman (2408107010060)
- Ifititah Putri Syahna (2408107010065)
- Brigita Hafidzah (2408107010066)
