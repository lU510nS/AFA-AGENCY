# AFA Tour — Perbaikan koneksi SSL Supabase

## Apa yang diperbaiki
- `server/db.mjs` menggunakan sertifikat root CA proyek Supabase.
- Root CA Supabase digabungkan dengan trusted roots Node.js (termasuk Windows Store jika `NODE_USE_SYSTEM_CA=1`).
- Verifikasi sertifikat tetap aktif (`rejectUnauthorized: true`). Tidak ada `NODE_TLS_REJECT_UNAUTHORIZED=0` dan tidak ada SSL yang dinonaktifkan.
- `installer.mjs`, `read.mjs`, `write.mjs`, `crypto.mjs`, dan `setup.mjs` dipertahankan dari file yang diberikan.

## Langkah pemasangan
1. Cadangkan folder `server` proyek Anda.
2. Salin keenam file dari folder `server` di paket ini ke `D:\donlot\AFA-Tour-Supabase-Setup\server\`, lalu replace.
3. Buka Supabase Dashboard proyek > Database Settings > SSL Configuration > Download Certificate.
4. Simpan sertifikat resmi yang diunduh dalam format PEM ke:
   `D:\donlot\AFA-Tour-Supabase-Setup\supabase\prod-supabase.crt`
   Jika file diunduh dengan nama lain, rename menjadi `prod-supabase.crt`. Jangan membuat file sertifikat sendiri.
5. Pastikan PowerShell baru memuat system CA:
   `$env:NODE_USE_SYSTEM_CA = '1'`
6. Jalankan `npm run dev`.

Alternatif nama/path sertifikat dapat diatur di `.env` atau `.env.local` dengan:
`SUPABASE_CA_FILE=./supabase/prod-supabase.crt`

## Keamanan
- Jangan gunakan `NODE_TLS_REJECT_UNAUTHORIZED=0`.
- Jangan mengirim password database/admin, `.env.local`, atau screenshot yang memperlihatkan rahasia.
- Karena password sebelumnya tertulis di percakapan, reset password database Supabase dan buat password admin baru sebelum mencoba lagi.
- Jangan menghapus `.env.local`, `.afa-local/key`, atau database lokal jika sudah ada data/kunci yang perlu dipertahankan.

## Jika masih SELF_SIGNED_CERT_IN_CHAIN
Jika sertifikat CA resmi Supabase sudah dipasang tetapi error tetap sama, kemungkinan koneksi TLS diubah oleh antivirus, VPN, proxy, atau jaringan. Uji dengan jaringan lain yang tepercaya (misalnya hotspot ponsel) untuk membedakan masalah jaringan dari konfigurasi Node.js. Jangan mengimpor sertifikat yang tidak dikenal ke Windows Trusted Root.
