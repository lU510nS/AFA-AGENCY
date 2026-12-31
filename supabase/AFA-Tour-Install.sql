-- AFA Tour | Opsi manual untuk Supabase SQL Editor, khusus proyek baru.
-- Lewati file ini jika menggunakan wizard npm run dev.
-- Admin dibuat oleh wizard aplikasi. Jangan taruh kata sandi di SQL Editor.
begin;
select pg_advisory_xact_lock(78269147);
do $guard$
begin
 if exists(select 1 from pg_namespace where nspname = 'afa') then
   raise exception 'Schema afa sudah ada. Instalasi manual dibatalkan. Periksa dengan supabase/verify.sql.';
 end if;
end $guard$;
-- Dijalankan otomatis oleh server dalam transaksi. Khusus schema privat AFA.
create schema if not exists afa;
revoke all on schema afa from public;
set local search_path = afa, pg_catalog;
create table if not exists konfigurasi(kunci text primary key, nilai text not null);
create table if not exists peran(id integer primary key, kode text unique not null, nama text not null);
insert into peran values(1,'admin','Admin'),(2,'jamaah','Jamaah'),(3,'staf','Staf Operasional'),(4,'pimpinan','Pimpinan') on conflict do nothing;
create table if not exists akun(
 id serial primary key, username text not null unique, email text unique, whatsapp text unique, peran_id int not null references peran,
 password_hash text not null, status text not null check(status in ('aktif','nonaktif','baru')), dibuat_pada timestamp default current_timestamp);
create unique index if not exists akun_user_lower on akun(lower(username));
create table if not exists sesi(token text primary key,akun_id int not null references akun,akhir timestamptz not null);
create table if not exists audit(id serial primary key,aktor_id int references akun,objek text not null,objek_id int not null,aksi text not null,dibuat_pada timestamp default current_timestamp);
create table if not exists paket(id serial primary key,kode text unique not null,nama text not null,kategori text not null check(kategori in ('haji','umrah')),harga bigint not null check(harga>0),deskripsi text,status text not null check(status in ('aktif','nonaktif')),dibuat_pada timestamp default current_timestamp);
create table if not exists jadwal(id serial primary key,paket_id int references paket not null,berangkat date not null,pulang date not null check(pulang>=berangkat),kuota int not null check(kuota>0),status text not null check(status in ('buka','tutup','batal')),dibuat_pada timestamp default current_timestamp);
create table if not exists jamaah(id serial primary key,akun_id int unique references akun,nomor text unique not null,nama text not null,kontak text not null,nik_enc text not null,nik_indeks text unique not null,alamat_enc text,dihapus_pada timestamp,dibuat_pada timestamp default current_timestamp);
create table if not exists pendaftaran(id serial primary key,nomor text unique not null,jamaah_id int not null references jamaah,jadwal_id int not null references jadwal,nilai bigint not null check(nilai>0),status text not null check(status in ('menunggu','revisi','disetujui','selesai','batal')),dibuat_pada timestamp default current_timestamp);
create unique index if not exists satu_pendaftaran on pendaftaran(jamaah_id,jadwal_id) where status<>'batal';
create index if not exists peserta on pendaftaran(jadwal_id,status);
create table if not exists dokumen(id serial primary key,pendaftaran_id int references pendaftaran not null,jenis text not null,versi int not null,berkas text not null,mime text not null,checksum text not null,dibuat_pada timestamp default current_timestamp,unique(pendaftaran_id,jenis,versi));
create table if not exists verifikasi(id serial primary key,dokumen_id int unique references dokumen not null,admin_id int references akun not null,hasil text not null check(hasil in ('sesuai','revisi')),catatan text,dibuat_pada timestamp default current_timestamp);
create table if not exists pembayaran(id serial primary key,pendaftaran_id int not null references pendaftaran,nomor text unique not null,jenis text not null,nominal bigint not null check(nominal>0),berkas text not null,mime text not null,status text not null check(status in ('menunggu','sah','ditolak')),alasan text,admin_id int references akun,diputus_pada timestamp,dibuat_pada timestamp default current_timestamp);
create table if not exists kesiapan(id serial primary key,pendaftaran_id int unique not null references pendaftaran,berkas_pada date,manasik_pada date,perlengkapan_pada date,info_pada date,dibuat_pada timestamp default current_timestamp);
create table if not exists pemeriksaan(id serial primary key,pendaftaran_id int not null references pendaftaran,admin_id int references akun not null,tanggal date not null,hasil text not null check(hasil in ('layak','evaluasi','tidak_layak')),dibuat_pada timestamp default current_timestamp);
create table if not exists pegawai(id serial primary key,akun_id int unique references akun,nomor text unique not null,nama text not null,jabatan text not null,kontak text not null,status text not null,dibuat_pada timestamp default current_timestamp);
create table if not exists vendor(id serial primary key,kode text unique not null,nama text not null,layanan text not null,kontak text not null,status text not null,dibuat_pada timestamp default current_timestamp);
create table if not exists paket_vendor(id serial primary key,paket_id int not null references paket,vendor_id int not null references vendor,layanan text not null,unique(paket_id,vendor_id,layanan));
revoke all on all tables in schema afa from public;
revoke all on all sequences in schema afa from public;
do $$
declare tab text;
begin
 for tab in select tablename from pg_tables where schemaname='afa' loop
   execute format('alter table afa.%I enable row level security',tab);
 end loop;
end $$;

commit;
-- Hasil sebelum wizard: 17 tabel, 17 RLS aktif, 4 peran, 0 admin.
-- Pemeriksaan baca-saja di SQL Editor setelah instalasi
select count(*) as jumlah_tabel, count(*) filter(where rowsecurity) as rls_aktif,
 (select count(*) from afa.peran) as jumlah_peran,
 (select count(*) from afa.akun where peran_id=1 and status='aktif') as admin_aktif,
 (select count(*) from afa.paket where status='aktif') as paket_aktif
from pg_tables where schemaname='afa';
