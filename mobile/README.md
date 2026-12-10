# Senandika Sunyi Mobile

Aplikasi Expo ini menampilkan direktori wisata terkurasi dari API Senandika Sunyi. Antarmuka berbahasa Inggris mengikuti sasaran pengguna pada makalah DDD. Konten pada API demo menggunakan data simulasi.

## Menjalankan aplikasi

Masuk ke folder `mobile`. Instal dependensi dengan `npm ci`, lalu jalankan `npm start`. Buka proyek melalui Expo Go yang kompatibel dengan SDK 58, simulator, atau opsi web yang tersedia di Expo. Untuk menjalankan pratinjau web secara langsung, gunakan `npm run web`.

Aplikasi memakai API HTTPS Senandika Sunyi secara default. Untuk mengganti URL API, buat `.env` dari `.env.example` dan isi `EXPO_PUBLIC_API_URL` dengan URL dasar API. Variabel Expo public hanya dipakai untuk URL.

## Akun demo

Gunakan akun pengunjung `pwam-demo`. Kata sandi disampaikan terpisah oleh anggota kelompok. Daftar dan detail destinasi dapat dilihat tanpa masuk. Favorit, suka, rating, dan laporan perubahan memakai akun pengunjung.

## Pendaftaran dan pemulihan akun

Pada tab Account, pengguna bisa mendaftarkan akun visitor lewat Create
account. Kata sandi minimal 12 karakter. Aplikasi menampilkan kode pemulihan
sekali setelah pendaftaran. Pengguna menyimpannya secara privat, lalu masuk
dengan username dan kata sandinya.

Forgot password meminta username, kode pemulihan, dan kata sandi baru. Setelah
berhasil, aplikasi menampilkan kode pengganti dan server membatalkan JWT lama.
Pengguna yang masih bisa masuk, termasuk pemilik akun demo lama, dapat membuat
kode pemulihan melalui Account dan Replace recovery code dengan memasukkan
kata sandi saat ini. Jika kata sandi dan kode hilang, pemulihan perlu dilakukan
oleh admin setelah identitas pengguna diperiksa.

Favorit, rating, dan laporan disimpan di SQLite berdasarkan ID akun.
Reset kata sandi mempertahankan ID serta data pengguna. Pendaftaran dari
aplikasi hanya membuat akun visitor.

## Alur aplikasi

- **Explore** mencari dan menyaring destinasi terbit berdasarkan kategori. Detail menampilkan ulasan, biaya, akses, etika, tanggal pemeriksaan, penanda pada peta eksternal, dan ringkasan rating terverifikasi.
- **Saved** menampilkan favorit milik akun. Di detail destinasi, pengguna dapat menambah atau menghapus favorit dan tanda suka.
- **Account** menampilkan status pengajuan rating dan tindakan keluar.
- **Rate your visit** meminta rating 1–5 dan bukti kunjungan JPEG atau PNG. **Report a change** meminta deskripsi dan tanggal pengamatan, dengan lampiran opsional.

## Persiapan kunjungan budaya

Pada detail **Ubud (demo)**, bagian **Plan a cultural visit** menampilkan jadwal dari NusaJejak. Bagian **Family learning trail** menampilkan tiga aktivitas di lokasi berdasarkan narasi dan etika destinasi, dengan rentang tahap dari katalog LangkahBelajar. Kartu belajar juga tersedia pada destinasi sejarah, seni, dan tradisi yang sudah dipetakan ketika entri tersebut terbit di API.

Atur `EXPO_PUBLIC_VISIT_API_URL` dengan URL layanan integrasi hingga bagian `/api`. Untuk pratinjau web di komputer yang menjalankan layanan, gunakan `http://127.0.0.1:8787/api`. Gunakan alamat yang dapat dijangkau perangkat untuk tes di ponsel dan URL HTTPS untuk rilis. Langkah menjalankan layanan, menyiapkan data demo, dan menguji API tercantum di [README integrasi](../integration/README.txt).
