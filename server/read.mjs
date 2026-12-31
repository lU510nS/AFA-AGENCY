import { local } from "./db.mjs";
import { decrypt, mac } from "./crypto.mjs";
export function check(
  condition,
  status,
  message = "Permintaan tidak diizinkan.",
) {
  if (!condition) throw Object.assign(new Error(message), { status });
}
export const wa = process.env.AFA_WA || "6281219233193";
export const available = `select j.id,j.berangkat,j.pulang,j.kuota,p.nama,p.kode,p.kategori,p.harga::text as harga,p.deskripsi,
 (select count(*)::int from pendaftaran r where r.jadwal_id=j.id and r.status<>'batal') as terisi
 from jadwal j join paket p on p.id=j.paket_id
 where j.status='buka' and p.status='aktif' and j.berangkat>=current_date`;
export async function catalog(h, user, token) {
  return {
    user: user || null,
    csrf: mac(h.key, "csrf:" + token),
    wa,
    demo: local,
    items: await h.q(available + " order by j.berangkat,j.id"),
  };
}
export async function dashboard({ q }, a) {
  const { role } = a,
    mine = role === "jamaah",
    admin = role === "admin",
    staff = role === "staf";
  const result = {
    pendaftaran: await q(
      `select r.id,r.nomor,r.status,r.dibuat_pada,m.nama,p.nama as paket,j.berangkat,j.pulang,r.jadwal_id,r.jamaah_id
 ${staff ? "" : ",r.nilai"} ${mine ? ",m.kontak" : ""}
 from pendaftaran r join jamaah m on m.id=r.jamaah_id join jadwal j on j.id=r.jadwal_id join paket p on p.id=j.paket_id
 ${mine ? "where m.akun_id=$1 and m.dihapus_pada is null" : ""} order by r.id desc`,
      mine ? [a.id] : [],
    ),
  };
  const scoped = (t, cols) =>
    q(
      "select " +
        cols +
        " from " +
        t +
        (mine
          ? " where pendaftaran_id in (select r.id from pendaftaran r join jamaah m on m.id=r.jamaah_id where m.akun_id=$1 and m.dihapus_pada is null)"
          : "") +
        " order by id desc",
      mine ? [a.id] : [],
    );
  if (admin || staff) {
    result.jamaah = await q(
      "select id,nomor,nama,kontak,akun_id from jamaah where dihapus_pada is null order by id desc",
    );
    result.paket = await q("select * from paket order by id");
    result.jadwal = await q(
      "select j.*,(select count(*)::int from pendaftaran r where r.jadwal_id=j.id and r.status<>'batal') as terisi from jadwal j order by berangkat",
    );
  }
  if (role !== "pimpinan") {
    result.kesiapan = await scoped("kesiapan", "*");
    result.pemeriksaan = await scoped(
      "pemeriksaan",
      "id,pendaftaran_id,tanggal,hasil",
    );
  }
  if (mine || admin) {
    result.dokumen = await scoped(
      "dokumen",
      "id,pendaftaran_id,jenis,versi,dibuat_pada",
    );
    result.verifikasi = await q(
      "select v.* from verifikasi v" +
        (mine
          ? " join dokumen d on d.id=v.dokumen_id join pendaftaran r on r.id=d.pendaftaran_id join jamaah m on m.id=r.jamaah_id where m.akun_id=$1 and m.dihapus_pada is null"
          : "") +
        " order by v.id desc",
      mine ? [a.id] : [],
    );
  }
  if (!staff)
    result.pembayaran = await scoped(
      "pembayaran",
      "id,pendaftaran_id,nomor,jenis,nominal,status,alasan,dibuat_pada,diputus_pada",
    );
  if (admin) {
    for (const t of ["pegawai", "vendor", "paket_vendor", "peran"])
      result[t] = await q("select * from " + t + " order by id");
    result.akun = await q(
      "select id,username,email,peran_id,status from akun order by id",
    );
    result.audit = await q("select * from audit order by id desc limit 12");
  }
  return result;
}
export async function getFile({ one, key }, a, t, id) {
  check(
    ["dokumen", "pembayaran"].includes(t) &&
      ["admin", "jamaah"].includes(a.role),
    403,
  );
  const row = await one(
    "select b.berkas,b.mime,m.akun_id,m.dihapus_pada from " +
      t +
      " b join pendaftaran r on b.pendaftaran_id=r.id join jamaah m on m.id=r.jamaah_id where b.id=$1",
    [id],
  );
  check(row, 404);
  check(a.role === "admin" || (row.akun_id === a.id && !row.dihapus_pada), 403);
  return new Response(new Uint8Array(decrypt(key, row.berkas)), {
    headers: {
      "Content-Type": row.mime,
      "Content-Disposition": "inline",
      "Cache-Control": "private,no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'",
    },
  });
}
