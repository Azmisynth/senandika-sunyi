SENANDIKA SUNYI
Tugas 3 - Plan a Cultural Visit

Rafi Azmi Zafarani (18224082)
Muhammad Syauqi Azizi (18224046)
Kelas K02

Tujuan

Kami menambahkan persiapan kunjungan budaya pada layar detail destinasi.
Ulasan, biaya, akses, dan etika berasal dari Senandika Sunyi. NusaJejak
memberikan jadwal. Di bagian Family learning trail, kami menyajikan tiga
aktivitas di lokasi untuk orang tua dan anak. Isi kartu memadukan narasi dan
etika destinasi dengan kode kemampuan dan tahap maksimum dari LangkahBelajar.

Arsitektur dan kontrak

Aplikasi Expo membaca detail destinasi langsung dari API Senandika Sunyi.
Bagian kegiatan budaya membaca GET /api/visits/{slug} dari layanan integrasi
yang dijalankan di komputer atau server terpisah. Respons berisi status
available, empty, atau unavailable. Slug tanpa pemetaan menghasilkan 404.
Bagian belajar keluarga membaca GET /api/learning-skills secara terpisah.
Responsnya berisi skills ketika tersedia, atau status unavailable ketika
key belum dipasang atau katalog tidak dapat dimuat.

- Senandika Sunyi: GET https://senandika-sunyi.stei.site/api/destinations/{slug}.
  Respons JSON memberi slug, ulasan, biaya, akses, dan etika.
- NusaJejak: GET https://nusajejak.stei.site/api/destinations/ubud.
  Objek JSON memuat destination id dan events. Kami membaca judul, jadwal,
  status publikasi, dan status pendaftaran. Endpoint ini terbuka untuk baca.
- NEX / LangkahBelajar: GET https://nex.stei.site/api/partner/skills.
  Respons JSON berisi skills dengan code dan maxLevel. Akses memakai header
  X-API-Key dengan scope skills:read. Kami hanya memakai metadata kemampuan.

Integrasi membaca kegiatan PUBLISHED yang belum berakhir dan memilih yang
dimulai paling awal. Pemetaan acara demo menghubungkan demo-ubud dengan ubud.
Data contoh ditandai di aplikasi. Pendaftaran kegiatan dikelola oleh NusaJejak.

Pemetaan aktivitas keluarga berlaku untuk destinasi yang tersedia di API
Senandika Sunyi. Seni dan kriya (Ubud, Kotagede, Tenganan) memakai
INSTRUCTIONS, ENGAGEMENT, dan COUNTING. Situs sejarah (Museum KAA, Pulau
Penyengat, Gunung Padang) memakai READING, WRITING, dan COUNTING. Kampung adat
dan tradisi (Wae Rebo, Kampung Naga, Penglipuran, Baduy, Trunyan) memakai
ROUTINE, INSTRUCTIONS, dan ENGAGEMENT. Tiap kartu menampilkan rentang
tahap 1–maxLevel dan tautan ke dokumentasi LangkahBelajar. Pemetaan ini
tidak menerbitkan destinasi baru.

Setiap request mitra dibatasi 3 detik. Jadwal NusaJejak memakai cache per
proses selama 5 menit dan respons terakhir dapat dipakai hingga 1 jam saat
mitra gagal. Jadwal cadangan diberi tanda tanpa ketersediaan tempat.
Tahapan NEX diperiksa saat detail dibuka. Jika katalog NEX gagal dimuat atau
tidak memiliki tiga kemampuan yang diperlukan, hanya bagian belajar keluarga
yang menampilkan pesan tidak tersedia. Permintaan ke NEX hanya membaca
katalog dengan key server, tanpa identitas, profil, atau diagnosis anak.

Kesepakatan mitra

NusaJejak - Muhammad Reyna Athallah Agoes dan Geodipa Afatha Ryu.
NEX - Ibrahim Ferizarizqi Permana dan Adham Sachadeva Purwadi.
Pemetaan demo-ubud, tautan papan kegiatan NusaJejak, batas pemanggilan API,
dan pencatatan kontrak pada README mitra perlu dikonfirmasi bersama kedua tim.
Kredensial partner dimasukkan langsung ke konfigurasi server.

Menjalankan demo

1. Siapkan Node.js 22 atau lebih baru di komputer yang menjalankan integrasi.
   Di folder integration, salin .env.example ke .env. Isi NEX_API_KEY dengan
   key yang diterbitkan NEX. Isi NUSA_VISIT_URL setelah mendapat tautan resmi
   dari NusaJejak. Jalankan node --env-file=.env server.mjs.
2. Pada mesin layanan inti, dari folder root proyek dan setelah kontainer core
   hidup, jalankan docker compose exec -T core python - < integration/seed_demo.py
   sekali untuk membuat entri sintetis Ubud (demo). Entri ini bukan hasil
   pemeriksaan lapangan. Menjalankan perintah lagi tidak mengubah entri yang ada.
3. Pada folder mobile, salin .env.example ke .env, instal dependensi dengan
   npm ci, lalu jalankan npm run web. Untuk Android atau iOS, isi
   EXPO_PUBLIC_VISIT_API_URL dengan alamat server integrasi yang dapat
   dijangkau dari perangkat. Untuk rilis, gunakan URL HTTPS.
4. Buka Explore, pilih Ubud (demo), dan gulir ke Plan a cultural visit
   dan Family learning trail. Contoh request lokal adalah
   GET http://127.0.0.1:8787/api/visits/demo-ubud dan
   GET http://127.0.0.1:8787/api/learning-skills.
   Pengujian layanan dapat dijalankan dengan node --test *.test.mjs
   dari folder integration.

Hasil pemeriksaan lokal

Tiga belas pengujian lulus, termasuk pemetaan tiga jenis destinasi, tahap
yang mengikuti respons NEX, pemisahan kegagalan kedua mitra, kegiatan
kedaluwarsa, dan cache jadwal. Pengisian data demo pada SQLite lokal diuji
dua kali dan hanya menghasilkan satu entri. Pada pratinjau Expo, tiga kartu
tampil untuk Ubud (demo). Setelah respons NEX diganti dengan simulasi HTTP
503, pesan tidak tersedia muncul dan jadwal NusaJejak tetap tampil.
Pengujian kondisi gagal menggunakan respons simulasi. Pengujian terpisah
dengan key partner berhasil mengambil katalog keterampilan NEX. Ketersediaan
layanan mitra diperiksa kembali saat demo.

Bukti demo

Rekam satu alur dari Explore ke detail Ubud (demo). Tunjukkan ulasan inti,
jadwal NusaJejak, dan tiga kartu belajar keluarga pada layar yang sama.
Tunjukkan juga hasil uji ketika satu mitra gagal. Bukti integrasi langsung
dengan NEX memerlukan key aktif sebelum rekaman. Jelaskan rancangan kedua
mitra dan tanggapan kami, serta tampilkan kedua anggota dalam video.
