# AFA Tour — Instalasi Supabase

## Pertama kali di Windows atau macOS

1. Buka [Supabase Dashboard](https://supabase.com/dashboard). Buat proyek baru untuk AFA Tour atau pilih proyek yang belum memiliki schema afa. Simpan kata sandi database di pengelola kata sandi.
2. Setelah proyek siap, klik **Connect**, pilih **Session pooler**, format **URI**, dan salin URI dengan port **5432**. Pertahankan placeholder [YOUR-PASSWORD]. Kata sandi dimasukkan terpisah. URI yang diterima berbentuk `postgresql://postgres.PROJECT_REF:[YOUR-PASSWORD]@HOST.pooler.supabase.com:5432/postgres`. Jangan salin contoh ini. Gunakan host asli dari Connect.
3. Gunakan Node.js 22.12+ atau 24 dan npm. Ekstrak ZIP ke folder baru, buka folder berisi package.json di VS Code. Jalankan dua perintah berikut di terminal interaktif. Di Windows gunakan Command Prompt bila PowerShell memblokir npm.ps1.

```bash
npm install
npm run dev
```

4. Pilih **1** lalu Enter. Tempel URI lalu Enter. Pastikan kode proyek di terminal sesuai. Masukkan kata sandi database Supabase, buat kata sandi admin AFA Tour 12–128 karakter yang berbeda, lalu ulangi. Semua input sengaja disembunyikan saat diketik atau ditempel. Tekan Enter tiap selesai mengisi. Gunakan Ctrl+C untuk membatalkan sebelum isian terakhir.
5. Tunggu konfirmasi 17 tabel dan empat peran, lalu buka [AFA Tour](http://127.0.0.1:3000/#login) atau alamat Local dari terminal. Masuk dengan username **admin** dan kata sandi admin yang baru dibuat.
6. Di dashboard admin, masukkan **Paket Perjalanan** berstatus aktif lalu **Jadwal dan Kuota** berstatus buka dengan tanggal mendatang. Katalog awal kosong karena paket demo hanya tersedia dalam mode lokal.

## Hal yang dibuat otomatis

- Wizard memeriksa koneksi, membuat schema privat **afa** dan 17 tabel, mengaktifkan RLS, memasukkan peran admin, jamaah, staf, pimpinan serta admin pertama. Instalasi database dilakukan dalam transaksi. Login aplikasi ada di afa.akun. Supabase Authentication tidak dipakai. Semua akses browser melalui API Next.js. Berkas terenkripsi disimpan di PostgreSQL, maksimum 4 MB per berkas. Jangan mengekspos schema afa ke Data API.
- File **.env.local** di folder utama berisi URL database privat, kunci enkripsi permanen dan nomor WhatsApp. Kata sandi admin yang dimasukkan melalui wizard tidak ditulis dalam file. Simpan salinan privat di luar folder proyek. Jangan bagikan, unggah ke Git atau taruh di folder public. Enkripsi memerlukan AFA_DATA_KEY yang sama setiap kali aplikasi dijalankan.
- Tidak perlu menempel SQL secara manual. Jika diminta mempersiapkan tabel lewat SQL Editor, gunakan **supabase/AFA-Tour-Install.sql** sekali pada proyek kosong. Lanjutkan wizard untuk membuat admin dan kunci. Skrip manual berhenti bila schema afa sudah ada.
- Verifikasi melalui **SQL Editor** dengan menyalin isi **supabase/verify.sql**. Setelah wizard selesai hasil normal adalah 17 tabel, 17 RLS aktif, 4 peran, 1 admin aktif. Di Table Editor pilih schema **afa**. Schema public tidak berisi tabel ini.
- Saat menjalankan kembali cukup gunakan `npm run dev`. Tidak ada penyalinan otomatis data MySQL atau demo ke Supabase. Untuk proyek yang sudah diinisialisasi dari komputer lain, salin .env.local asli secara privat sebelum menjalankan aplikasi. Jangan membuat kunci pengganti.

## Bantuan

- Pilihan **2** menjalankan demo lokal dengan PGlite. Akun dan sandi acak tersimpan di .afa-local/akun-demo.txt. Untuk beralih dari demo, hentikan server dengan Ctrl+C, jalankan `npm run setup:supabase` lalu `npm run dev`. Wizard tidak menimpa .env.local yang sudah ada.
- Jika Anda memakai ZIP lama, ekstrak versi baru di folder berbeda. Pertahankan .env.local asli bila koneksi cloud pernah dibuat. Bila .env.local hanya contoh kosong, simpan salinannya di luar folder dahulu agar wizard dapat berjalan. Gunakan terminal VS Code interaktif. Terminal noninteraktif tanpa URI memakai demo lokal.
- Kesalahan login database biasanya perlu diperiksa melalui URI dan kata sandi database proyek. Untuk host salah atau koneksi IPv6 bermasalah, salin ulang Session pooler port 5432. Jangan menggunakan REST Project URL, anon key atau service role key.
- Verifikasi TLS aktif. Bila server membutuhkan CA khusus, gunakan CA dari proyek yang benar, isi SUPABASE_CA di file .env dengan isi sertifikat PEM memakai pemisah baris `\n`. Jangan matikan verifikasi. Konfigurasi manual tanpa wizard tersedia di .env.example. Gunakan kunci acak 64 karakter heksadesimal yang dibuat secara privat dan hapus AFA_ADMIN_PASSWORD dari lingkungan setelah penggunaan awal.
- Untuk penerapan produksi gunakan hosting Node.js, koneksi server privat dengan hak minimum, dan HTTPS. Wizard ditujukan untuk penyiapan awal. Perlakukan URI pemilik database sebagai rahasia penting dan gunakan akun server khusus untuk lingkungan operasional dengan izin serta kebijakan yang telah diuji.
- Rujukan [koneksi PostgreSQL Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres).

## Alur uji pengguna

- Publik mencari paket, memeriksa tanggal, harga dan kuota, mengisi nama serta jumlah jamaah, lalu meninjau template. Buka WhatsApp hanya menyiapkan pesan. Nomor admin asli juga dipakai di demo. Jangan mengirim simulasi. Kuota tidak berubah ketika chat dibuka.
- Setelah konsultasi, admin mencatat Data Jamaah dan menautkan akun jamaah yang telah diverifikasi secara terpisah. Gunakan NIK fiktif 16 digit saat uji. Buat satu Pendaftaran per jamaah dan jadwal. Pendaftaran aktif menggunakan satu kursi.
- Jamaah masuk melalui jendela privat terpisah, memilih Lengkapi pendaftaran, melengkapi kontak dan berkas lalu meninjau dan mengirim. Untuk berkas tambahan gunakan Dokumen Saya. Klik muat ulang setelah perubahan oleh peran lain.
- Admin membuka Verifikasi Dokumen dan memberi keputusan. Revisi memerlukan alasan dan berkas baru. Setelah seluruh berkas terkini sesuai, admin dapat menyetujui pendaftaran. Kebutuhan berkas tiap paket perlu dikonfirmasi secara manual.
- Setelah persetujuan, jamaah dapat mencetak kartu dan mengirim bukti pembayaran manual. Admin memvalidasi. Kwitansi dapat dicetak setelah status sah. Midtrans belum diaktifkan.
- Staf menangani status administrasi terbatas dan kesiapan. Pimpinan memantau laporan tanpa mengubah transaksi. Cetak A4 dan simpan PDF melalui dialog browser.

## Struktur teknis

| Bagian | Lokasi |
|---|---|
| Next.js App Router | app/layout.jsx dan app/page.jsx |
| API dan sesi | app/api/v1/[...path]/route.js |
| PostgreSQL dan bootstrap otomatis | server/db.mjs, server/setup.mjs, supabase/schema.sql |
| Validasi, peran, transaksi dan enkripsi | server/read.mjs, server/write.mjs, server/crypto.mjs |
| React, alur pengguna dan dashboard | src/main.jsx, Portal.jsx, Editor.jsx, Complete.jsx, modules.js |
| Gambar sementara, logo dan tema | src/Art.jsx, ui.jsx, style.css, portal.css |
| Template chat | src/whatsapp.js |

GET /api/v1/catalog memuat katalog dan token CSRF. POST /api/v1/booking mengecek ulang paket tanpa menyimpan reservasi. POST /api/v1/register, login dan logout menggunakan sesi HttpOnly. GET /api/v1/dashboard disaring per peran. POST /api/v1/data/{tabel}/{id opsional} memvalidasi data dan mencatat audit. GET /api/v1/file/{dokumen atau pembayaran}/{id} memeriksa pemilik atau admin.

## Batas pengujian

Pengujian lokal mencakup npm test, login, hak akses, booking, dokumen, revisi, verifikasi, pembayaran manual, pengelolaan data dan tampilan Chromium pada 320, 390, 768, 1280, 1440 px. Koneksi pg diuji dengan server PostgreSQL lokal, belum dengan proyek Supabase cloud Anda. Uji tambahan tests/workflow.py adalah skrip QA opsional dengan Python requests, khusus data demo kosong di port 8081 dan argumen .afa-local/akun-demo.txt. Skrip menulis data simulasi.

Untuk produksi gunakan hosting Node.js dengan HTTPS dan konfigurasi cloud, npm run build dan npm start. Mode lokal dibatasi untuk dev. Belum ada audit keamanan independen, verifikasi email/OTP, pemindaian malware, pengujian beban, pengiriman WhatsApp otomatis, atau evaluasi WCAG dan SUS dengan responden. Pembatasan permintaan masih per proses. Periksa konfigurasi proxy, hak akses database, backup, retensi dan persyaratan data sensitif sebelum menggunakan data jamaah sebenarnya.
