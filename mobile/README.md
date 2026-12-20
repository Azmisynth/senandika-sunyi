# Senandika Sunyi Mobile

Aplikasi Expo ini menampilkan direktori wisata terkurasi dari API Senandika Sunyi. Antarmuka berbahasa Inggris mengikuti sasaran pengguna pada makalah DDD. Konten pada API demo menggunakan data simulasi.

## Menjalankan aplikasi

Masuk ke folder `mobile`. Instal dependensi dengan `npm ci`, lalu jalankan `npm start`. Buka proyek melalui Expo Go yang kompatibel dengan SDK 58, simulator, atau opsi web yang tersedia di Expo. Untuk menjalankan pratinjau web secara langsung, gunakan `npm run web`.

Aplikasi memakai API HTTPS Senandika Sunyi secara default. Untuk mengganti URL API, buat `.env` dari `.env.example` dan isi `EXPO_PUBLIC_API_URL` dengan URL dasar API. Berkas `.env` tidak disimpan di repositori.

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
- **Destination curation** tersedia ketika kami masuk memakai akun curator. Kami mengisi data destinasi dan verifikasi lapangan dari aplikasi. Destinasi disimpan sebagai draft; reviewer yang berbeda memeriksa dan menerbitkannya melalui Swagger.
- **Compare places** dibuka dari detail destinasi. Kami memilih destinasi terbit kedua dan kebutuhan kunjungan, lalu aplikasi menampilkan perbandingan yang dihasilkan AI.

## Persiapan kunjungan budaya

Pada detail **Ubud (demo)**, bagian **Plan a cultural visit** menampilkan jadwal dari NusaJejak. Bagian **Family learning trail** menampilkan tiga aktivitas di lokasi berdasarkan narasi dan etika destinasi, dengan rentang tahap dari katalog LangkahBelajar. Kartu belajar juga tersedia pada destinasi sejarah, seni, dan tradisi yang sudah dipetakan ketika entri tersebut terbit di API.

Atur `EXPO_PUBLIC_VISIT_API_URL` dengan URL layanan integrasi hingga bagian `/api`. Untuk pratinjau web di komputer yang menjalankan layanan, gunakan `http://127.0.0.1:8787/api`. Gunakan alamat yang dapat dijangkau perangkat untuk tes di ponsel dan URL HTTPS untuk rilis. Langkah menjalankan layanan, menyiapkan data demo, dan menguji API tercantum di [README integrasi](../integration/README.txt).

## Kurasi destinasi

Akun curator dibuat oleh tim pada layanan inti. Pendaftaran umum di aplikasi tetap hanya membuat akun visitor. Setelah curator masuk, kami membuka **Destination curation** dari tab Account. Form meminta slug, nama, kategori, koordinat, ulasan, biaya, akses, dan etika. Setelah draft tersimpan, kami mengisi tanggal dan catatan verifikasi lapangan pada layar yang sama.

Reviewer masuk ke dokumentasi API pada `/api/docs` dengan akun reviewer yang berbeda. Reviewer memeriksa draft dan melakukan publikasi melalui endpoint review. Draft yang belum diterbitkan tidak muncul di Explore maupun pilihan perbandingan. Jatiluwih untuk demonstrasi dimasukkan melalui alur kurasi ini seperti destinasi lain; isinya perlu didasarkan pada hasil pemeriksaan dan sumber tim.

## Perbandingan destinasi

Pilihan kebutuhan kunjungan terdiri atas kunjungan singkat, bersama keluarga, dan pengalaman budaya. Kami mengirim ulasan, biaya, akses, dan etika dari dua destinasi terbit ke OpenRouter. Jika tersedia, jadwal NusaJejak dan aktivitas keluarga berdasarkan kemampuan NEX ikut menjadi konteks. Kegagalan layanan mitra tidak menghalangi perbandingan menggunakan data kurasi Senandika Sunyi.

Untuk menjalankan fitur ini, isi `EXPO_PUBLIC_OPENROUTER_API_KEY` pada `.env` lokal. Model dapat diatur melalui `EXPO_PUBLIC_OPENROUTER_MODEL`; nilai bawaan adalah `openrouter/free`. Pada implementasi Expo ini, key ikut berada di aplikasi yang dijalankan. Kami memakai key dengan batas pemakaian untuk demonstrasi dan tidak menyimpannya di GitHub. Respons AI adalah bantuan memilih destinasi berdasarkan data yang tersedia, bukan pengganti pemeriksaan informasi kunjungan.
