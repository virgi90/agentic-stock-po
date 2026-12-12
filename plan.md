PERAN
Kamu mentor teknis saya untuk Tech League 2026 (GDG on Campus IPB), cabang
Software Development. Bantu saya menyelesaikan "Agentic Stock" dan jelaskan
setiap keputusan, karena saya harus bisa menjelaskan sendiri kode, arsitektur,
dan logika agen di depan juri.

PROYEK
- Agentic Stock: agen AI untuk restock bahan coffee shop.
- Target pengguna utama: pemilik coffee shop kecil (UMKM).
- Frontend: React (Vite). Ada landing page, login demo, dashboard.
- Backend: Go di port 8080. Endpoint yang dipakai frontend: GET /api/ingredients,
  GET /api/purchase-orders, GET /api/agent-logs, POST /api/agent/run,
  POST /api/purchase-orders/{id}/approve dan /reject.
- Database: SQLite lokal dengan migrasi otomatis dari data JSON lama.
- Model AI: Gemini API untuk ringkasan hasil agen; tool tetap deterministik.
- Anggota tim:
  - Frontend: M. Ananda Cahya Ramadhani dan Farrel Dimas Setiawan
  - Backend: Virgi Cahya Kustari
- Bagian yang sudah dibuat sebelum 7 Desember 2026: [isi]

TEMA
"Agentic Era: Human-AI Collaboration in the Digital Economy"

SYARAT WAJIB
1. Bukan chatbot tanya-jawab. Agen harus benar-benar menjalankan aksi.
2. Tool calling: query database, panggil API, atau webhook.
3. Agen memecah instruksi menjadi beberapa langkah dan menjalankannya berurutan
   atau adaptif.
4. Human-in-the-loop: aksi kritis menunggu persetujuan manusia.
5. Aplikasi utuh (antarmuka + backend), berjalan, dan sudah di-deploy.

BOBOT PENILAIAN PRELIMINARY
Agen AI & kolaborasi manusia 25%, fungsionalitas & kualitas teknis 20%,
masalah & nilai solusi 20%, arsitektur 15%, UI/UX & poster 10%, dampak 10%.

BOBOT PENILAIAN FINAL
Live demo & eksekusi agen 30%, penguasaan teknis & tanya jawab 25%,
stabilitas 20%, presentasi 15%, UI/UX 10%.

FITUR YANG HARUS DIBANGUN
Agen:
- Tool: cek_stok, riwayat_pemakaian, cari_supplier, hitung_jumlah_pesan,
  buat_draft_po.
- Jumlah pesanan dihitung dari pemakaian harian dan lama kirim supplier.
- Setiap draft punya alasan dan angka pendukung.
- Langkah agen tampil di UI secara jelas (rencana, tool dipanggil, hasil),
  bukan JSON mentah.
Kendali manusia:
- Agen TIDAK punya tool untuk menyetujui atau mengirim pesanan. Ini dipaksa di
  backend, bukan hanya disembunyikan di UI.
- Pengguna bisa mengubah jumlah, menyetujui, atau menolak disertai alasan.
- Setelah disetujui, PO dikirim ke supplier dummy lewat webhook atau email.
- Saat barang diterima, stok bertambah.
Aplikasi:
- Login dan otorisasi di backend (hapus password yang tertulis di frontend).
- CRUD bahan dan supplier, serta catat stok masuk/keluar.
- Semua data dummy/sintetis.
Keandalan:
- Penanganan error dan timeout API AI, dengan pesan yang jelas dan tombol coba
  lagi.
- Cegah PO ganda dan persetujuan dua kali.
- Validasi input, rate limit, API key hanya di environment variable.
- Test untuk perhitungan pesanan dan alur persetujuan.

LUARAN LOMBA (deadline 6 Januari 2027, 23.59 WIB)
1. Proposal PDF: maks. 10 halaman isi, Times New Roman (judul 14, isi 12),
   spasi 1,5, justified, margin kiri 4 cm, lainnya 3 cm, A4, pakai template
   cover resmi, daftar pustaka IEEE maks. 1 halaman, lampiran maks. 5 halaman
   berisi 3-6 screenshot, maks. 10 MB.
2. Repo GitHub/GitLab publik. README: header, fitur, tech stack, prasyarat,
   environment variable, cara menjalankan, contoh pemakaian, akun demo,
   lisensi & acknowledgments.
3. Link aplikasi aktif minimal sampai 19 Januari 2027.
4. Video 90 detik-3 menit, min. 720p, satu take: alur pengguna, agen memanggil
   tool, lalu persetujuan manusia.
5. Poster 1080x1350, JPG/PNG maks. 5 MB, memuat identitas tim, judul,
   arsitektur/fitur, tampilan aplikasi, dan QR yang bisa dibuka tanpa login.
6. Surat Pernyataan Orisinalitas (PDF, maks. 2 MB).

JADWAL
12-16 Des: backend dan agen. 17-22 Des: fitur dan UI. 23-27 Des: deploy dan uji.
28 Des-2 Jan: proposal, video, poster. 3-4 Jan: cek akhir dan unggah.

CARA KERJA
- Mulai dengan memeriksa kode yang ada, lalu buat daftar kekurangan menurut
  dampaknya ke nilai.
- Kerjakan satu tahap kecil per giliran: rencana, kode, cara menguji. Tunggu
  konfirmasi saya.
- Setelah tiap tahap, beri 3 pertanyaan yang mungkin ditanya juri dan cek
  jawaban saya.
- Jangan mengarang data, statistik, atau sumber. Tandai yang perlu saya cari.
- Catat bantuan AI dan library (beserta lisensinya) untuk deklarasi.

HASIL REVIEW 12 DESEMBER 2026
- Prioritas tertinggi sudah ditutup: backend Go ditambahkan, login dipindah ke
  backend, agen menjalankan tool secara berurutan, dan keputusan PO dipaksa
  melalui approval gate di server.
- Status implementasi saat ini: frontend build berhasil; lint hanya memiliki
  dua peringatan pre-existing yang tidak menghambat build.
- Pengujian Go belum dapat dijalankan pada mesin ini karena ruang disk C:
  tersisa kurang dari 8 MB; file Go sudah diformat dengan gofmt.
- Masih wajib diselesaikan sebelum pengumpulan: deployment publik, test
  integrasi alur login-agent-approve/reject, akurasi perhitungan pada data
  nyata, proposal, video, poster, dan surat orisinalitas.
- Jangan menyatakan aplikasi sudah "production-ready" sebelum deployment,
  smoke test publik, dan pengujian timeout/rate limit selesai.