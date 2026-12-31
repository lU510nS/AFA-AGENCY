-- Pemeriksaan baca-saja di SQL Editor setelah instalasi
select count(*) as jumlah_tabel, count(*) filter(where rowsecurity) as rls_aktif,
 (select count(*) from afa.peran) as jumlah_peran,
 (select count(*) from afa.akun where peran_id=1 and status='aktif') as admin_aktif,
 (select count(*) from afa.paket where status='aktif') as paket_aktif
from pg_tables where schemaname='afa';
