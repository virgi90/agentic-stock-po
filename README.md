# Agentic Stock

Agent AI untuk membantu pemilik coffee shop kecil menyiapkan restock bahan baku.
Agen membaca stok, pemakaian harian, lead time supplier, lalu membuat draft Purchase
Order. Draft hanya dapat disetujui atau ditolak oleh manusia.

## Fitur utama

- Agen menjalankan tool `cek_stok`, `riwayat_pemakaian`, `cari_supplier`,
  `hitung_jumlah_pesan`, dan `buat_draft_po` secara berurutan.
- Gemini API digunakan untuk merangkum hasil eksekusi; tool dan approval gate
  tetap dijalankan deterministik oleh backend Go.
- Perhitungan jumlah pesanan memakai pemakaian harian dan lama kirim supplier.
- Setiap draft menyimpan alasan, angka pendukung, dan status keputusan.
- Human-in-the-loop: jumlah dapat diubah; penolakan wajib disertai alasan.
- Backend memaksa approval gate dan mencegah persetujuan dua kali.
- Login backend dengan token, serta CORS dan validasi input.
- Dashboard stok, pesanan, laporan pengeluaran, dan catatan tool agent.

## Tech stack

- Frontend: React 19, Vite 8
- Backend: Go 1.26, HTTP standard library
- Penyimpanan: SQLite lokal dengan migrasi otomatis dari `backend/data.json`
- Data: sintetis/dummy

## Prasyarat

- Node.js 20 atau lebih baru
- npm
- Go 1.26 atau lebih baru

## Environment variable

| Variable | Default | Keterangan |
| --- | --- | --- |
| `PORT` | `8080` | Port backend |
| `AGENTIC_STOCK_DB` | `backend/data.sqlite` | Lokasi database SQLite |
| `DEMO_USERNAME` | `admin` | Username demo |
| `DEMO_PASSWORD` | `admin123` | Password demo |
| `DEMO_AUTH_TOKEN` | `agentic-stock-demo-token` | Token sesi demo |
| `GEMINI_API_KEY` | kosong | API key Gemini, hanya di environment |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Model Gemini untuk ringkasan |
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | URL API frontend |

Untuk deployment, set semua credential dan token melalui environment variable.
Jangan memakai nilai default pada lingkungan publik.

## Menjalankan lokal

```powershell
npm install
npm run dev
```

Pada terminal lain:

```powershell
go run ./backend
```

Buka URL Vite yang ditampilkan terminal. Akun demo:

- Username: `admin`
- Password: `admin123`

## Contoh pemakaian

1. Masuk dengan akun demo.
2. Pilih `Cek stok yang menipis`.
3. Jalankan agent dan lihat rencana, tool, serta hasil setiap langkah.
4. Buka `Pesanan Supplier`.
5. Ubah jumlah lalu setujui, atau tolak disertai alasan.

## Pengujian

```powershell
npm run build
npm run lint
go test ./backend
```

## Lisensi dan acknowledgments

Kode proyek dikembangkan untuk Tech League 2026. React, Vite, dan Go menggunakan
lisensi masing-masing. Semua data dan gambar demo adalah aset sintetis atau
disediakan dalam proyek.
