import { z } from "zod";
import { hash, encrypt, mac, random, sha } from "./crypto.mjs";
import { check, available } from "./read.mjs";

const int = z.coerce.number().int().positive().max(2147483647);
const amount = z.coerce.number().int().positive().max(9999999999999);
const text = (n) => z.string().trim().min(1).max(n);
const optional = (n) => z.string().trim().max(n).nullish();
const code = text(30).regex(/^[A-Za-z0-9_-]+$/);
const status = z.enum(["aktif", "nonaktif"]);
const name = text(120),
  contact = text(64);
const date = z.iso.date();
const dateOrNull = z.preprocess((v) => v || null, date.nullable());
const password = z.string().min(12).max(128);
const account = {
  username: text(64)
    .min(3)
    .regex(/^[A-Za-z0-9_.-]+$/),
  email: z.email().max(190).toLowerCase(),
};
const schemas = {
  akun: {
    ...account,
    status: z.enum(["baru", "aktif", "nonaktif"]),
    peran_id: int,
    password: z.string().optional(),
  },
  pegawai: {
    nama: name,
    nomor: code,
    jabatan: text(80),
    kontak: contact,
    status,
  },
  vendor: {
    nama: name,
    kode: code,
    layanan: text(100),
    kontak: contact,
    status,
  },
  paket: {
    nama: name,
    kode: code,
    harga: amount,
    kategori: z.enum(["haji", "umrah"]),
    deskripsi: optional(4000),
    status,
  },
  paket_vendor: { paket_id: int, vendor_id: int, layanan: text(90) },
  jadwal: {
    paket_id: int,
    berangkat: date,
    pulang: date,
    kuota: int.max(99999),
    status: z.enum(["buka", "tutup", "batal"]),
  },
  jamaah: {
    nama: text(140),
    kontak: text(40),
    nik: optional(16),
    alamat: optional(500),
    akun_id: z.preprocess((v) => v || null, int.nullable()),
  },
  pendaftaran: { jadwal_id: int, jamaah_id: int },
  dokumen: {
    pendaftaran_id: int,
    jenis: z.enum(["ktp", "kk", "paspor", "vaksin", "perjalanan"]),
  },
  verifikasi: {
    dokumen_id: int,
    hasil: z.enum(["sesuai", "revisi"]),
    catatan: optional(255),
  },
  pembayaran: {
    pendaftaran_id: int,
    jenis: z.enum(["dp", "cicilan", "lunas"]),
    nominal: amount,
  },
  kesiapan: {
    pendaftaran_id: int,
    berkas_pada: dateOrNull,
    manasik_pada: dateOrNull,
    perlengkapan_pada: dateOrNull,
    info_pada: dateOrNull,
  },
  pemeriksaan: {
    pendaftaran_id: int,
    tanggal: date,
    hasil: z.enum(["layak", "evaluasi", "tidak_layak"]),
  },
};
const access = {
  admin: Object.keys(schemas),
  staf: ["pendaftaran", "kesiapan"],
  jamaah: ["dokumen", "pembayaran"],
};
function parse(schema, data) {
  const r = z.object(schema).safeParse(data);
  if (!r.success) {
    const k = r.error.issues[0].path[0];
    check(
      false,
      422,
      k === "password"
        ? "Gunakan 12 sampai 128 karakter untuk kata sandi."
        : "Periksa isian " + String(k).replaceAll("_", " ") + ".",
    );
  }
  return r.data;
}
export async function register(h, d) {
  const v = parse({ ...account, password }, d);
  check(
    v.password === d.password_confirmation,
    422,
    "Konfirmasi kata sandi tidak cocok.",
  );
  await h.save("akun", {
    username: v.username,
    email: v.email,
    password_hash: await hash(v.password),
    peran_id: 2,
    status: "aktif",
  });
  return { ok: true };
}
async function proof(file, key) {
  check(
    file?.size &&
      file.size <= 4194304 &&
      typeof file.arrayBuffer === "function",
    422,
    "Pilih berkas maksimal 4 MB.",
  );
  const raw = Buffer.from(await file.arrayBuffer()),
    prefix = raw.subarray(0, 8).toString("hex");
  const mime = prefix.startsWith("255044462d")
    ? "application/pdf"
    : prefix.startsWith("ffd8ff")
      ? "image/jpeg"
      : prefix === "89504e470d0a1a0a"
        ? "image/png"
        : null;
  check(
    mime && mime === file.type,
    422,
    "Gunakan PDF, JPG atau PNG yang valid.",
  );
  return { mime, berkas: encrypt(key, raw) };
}
export async function write(h, a, t, id, d) {
  const { one, q, save, key } = h;
  check(access[a.role]?.includes(t), 403);
  if (a.role === "staf" && t === "pendaftaran") check(id, 403);
  if (id)
    check(
      a.role !== "jamaah" &&
        !["dokumen", "verifikasi", "pemeriksaan"].includes(t),
      403,
    );
  const old = id
    ? await one("select * from " + t + " where id=$1 for update", [id])
    : null;
  check(!id || old, 404);
  const archive = t === "jamaah" && id && d.hapus === true;
  const rule = archive
    ? {}
    : id && t === "pendaftaran"
      ? {
          status: z.enum([
            "menunggu",
            "revisi",
            "disetujui",
            "batal",
            "selesai",
          ]),
        }
      : id && t === "pembayaran"
        ? { status: z.enum(["sah", "ditolak"]), alasan: optional(255) }
        : schemas[t];
  const v = parse(rule, d);
  const audit = (objek, objek_id, aksi) =>
    save("audit", { aktor_id: a.id, objek, objek_id, aksi });
  const number = random(6).toUpperCase();
  if (t === "akun") {
    check(
      id !== a.id || (v.status === "aktif" && v.peran_id === 1),
      422,
      "Peran dan status akun sendiri harus tetap aktif.",
    );
    if (!id || v.password) {
      check(
        password.safeParse(v.password).success,
        422,
        "Gunakan 12 sampai 128 karakter untuk kata sandi.",
      );
      v.password_hash = await hash(v.password);
    }
    delete v.password;
    if (id) await q("delete from sesi where akun_id=$1", [id]);
  }
  if (t === "jamaah") {
    if (archive) {
      check(
        !(await one(
          "select 1 from pendaftaran where jamaah_id=$1 and status not in ('selesai','batal')",
          [id],
        )),
        409,
        "Masih ada pendaftaran aktif.",
      );
      v.dihapus_pada = new Date().toISOString();
    } else {
      if (v.akun_id)
        check(
          await one("select 1 from akun where id=$1 and peran_id=2", [
            v.akun_id,
          ]),
          422,
          "Pilih akun jamaah.",
        );
      if (!id) v.nomor = "J-" + number;
      if (!id || v.nik) {
        check(/^\d{16}$/.test(v.nik || ""), 422, "NIK harus 16 digit.");
        v.nik_enc = encrypt(key, v.nik);
        v.nik_indeks = mac(key, "nik:" + v.nik);
      }
      if (v.alamat) v.alamat_enc = encrypt(key, v.alamat);
      delete v.nik;
      delete v.alamat;
    }
  }
  if (t === "jadwal") {
    check(
      v.berangkat <= v.pulang,
      422,
      "Tanggal pulang mendahului keberangkatan.",
    );
    if (id) {
      const { n } = await one(
        "select count(*)::int n from pendaftaran where jadwal_id=$1 and status<>'batal'",
        [id],
      );
      check(
        !n ||
          (n <= v.kuota &&
            v.status !== "batal" &&
            ["berangkat", "pulang", "paket_id"].every((k) => old[k] === v[k])),
        409,
        "Sudah ada jamaah aktif. Periksa kapasitas, paket, dan tanggal.",
      );
    }
  }
  if (t === "pendaftaran") {
    if (!id) {
      await q("select id from jadwal where id=$1 for update", [v.jadwal_id]);
      const j = await one(available + " and j.id=$1", [v.jadwal_id]);
      check(j && j.terisi < j.kuota, 409, "Jadwal penuh atau tidak tersedia.");
      check(
        await one(
          "select 1 from jamaah where id=$1 and dihapus_pada is null for update",
          [v.jamaah_id],
        ),
        422,
        "Jamaah tidak aktif.",
      );
      Object.assign(v, {
        nomor: "R-" + number,
        nilai: j.harga,
        status: "menunggu",
      });
    } else {
      check(
        !["batal", "selesai"].includes(old.status),
        409,
        "Status sudah final.",
      );
      if (a.role === "staf")
        check(
          [old.status, v.status].every((s) =>
            ["menunggu", "revisi"].includes(s),
          ),
          403,
        );
      if (["disetujui", "selesai"].includes(v.status)) {
        const items = await q(
          "select distinct on (d.jenis) d.jenis,v.hasil from dokumen d left join verifikasi v on v.dokumen_id=d.id where d.pendaftaran_id=$1 order by d.jenis,d.versi desc",
          [id],
        );
        check(
          items.length && items.every((x) => x.hasil === "sesuai"),
          409,
          "Verifikasi semua berkas terbaru terlebih dahulu.",
        );
      }
      const { paid, n } = await one(
        "select coalesce(sum(nominal) filter(where status='sah'),0) as paid,count(*)::int n from pembayaran where pendaftaran_id=$1 and status<>'ditolak'",
        [id],
      );
      check(
        v.status !== "batal" || !n,
        409,
        "Transaksi harus ditangani lebih dahulu.",
      );
      check(
        v.status !== "selesai" || Number(paid) >= Number(old.nilai),
        409,
        "Pembayaran belum lunas.",
      );
    }
  }
  if (
    ["dokumen", "verifikasi", "kesiapan", "pemeriksaan", "pembayaran"].includes(
      t,
    )
  ) {
    const doc =
      t === "verifikasi"
        ? await one("select pendaftaran_id from dokumen where id=$1", [
            v.dokumen_id,
          ])
        : null;
    const rid = v.pendaftaran_id || old?.pendaftaran_id || doc?.pendaftaran_id;
    const r = await one(
      "select r.*,m.akun_id,m.dihapus_pada from pendaftaran r join jamaah m on r.jamaah_id=m.id where r.id=$1 for update of r",
      [rid],
    );
    check(r, 404);
    check(a.role !== "jamaah" || (r.akun_id === a.id && !r.dihapus_pada), 403);
    check(
      !["selesai", "batal"].includes(r.status),
      409,
      "Pendaftaran ditutup.",
    );
    if (t === "kesiapan" && id)
      check(old.pendaftaran_id === rid, 409, "Jamaah tidak boleh diganti.");
    if (t === "pemeriksaan") {
      check(
        await one("select 1 where $1::date<=current_date", [v.tanggal]),
        422,
        "Tanggal pemeriksaan belum tiba.",
      );
      v.admin_id = a.id;
    }
    if (t === "dokumen") {
      check(
        r.status !== "disetujui",
        409,
        "Hubungi admin untuk membuka revisi.",
      );
      const last = await one(
        "select d.versi,v.hasil from dokumen d left join verifikasi v on v.dokumen_id=d.id where d.pendaftaran_id=$1 and d.jenis=$2 order by d.versi desc limit 1",
        [rid, v.jenis],
      );
      check(!last || last.hasil === "revisi", 409, "Berkas ini sudah dikirim.");
      if (a.role === "jamaah" && d.kontak !== undefined) {
        const data = parse({ kontak: text(40), alamat: optional(500) }, d);
        await save(
          "jamaah",
          {
            kontak: data.kontak,
            ...(data.alamat ? { alamat_enc: encrypt(key, data.alamat) } : {}),
          },
          r.jamaah_id,
        );
        await audit("jamaah", r.jamaah_id, "ubah");
      }
      Object.assign(v, await proof(d.file, key), {
        versi: 1 + (last?.versi || 0),
        checksum: sha(Buffer.from(await d.file.arrayBuffer())),
      });
    }
    if (t === "verifikasi") {
      check(v.hasil !== "revisi" || v.catatan, 422, "Tulis alasan revisi.");
      v.admin_id = a.id;
    }
    if (t === "pembayaran") {
      check(r.status === "disetujui", 409, "Pendaftaran harus disetujui.");
      if (id) {
        check(old.status === "menunggu", 409, "Transaksi sudah diproses.");
        check(
          v.status !== "ditolak" || v.alasan,
          422,
          "Tulis alasan penolakan.",
        );
        Object.assign(v, {
          admin_id: a.id,
          diputus_pada: (await one("select localtimestamp as waktu")).waktu,
        });
      } else {
        const { total } = await one(
          "select coalesce(sum(nominal),0) as total from pembayaran where pendaftaran_id=$1 and status<>'ditolak'",
          [rid],
        );
        const due = Number(r.nilai) - Number(total);
        check(
          v.nominal <= due && (v.jenis !== "lunas" || v.nominal === due),
          409,
          "Nominal tidak sesuai sisa tagihan.",
        );
        Object.assign(v, await proof(d.file, key), {
          nomor: "T-" + number,
          status: "menunggu",
        });
      }
    }
  }
  const result = await save(t, v, id);
  await audit(t, result, archive ? "hapus" : id ? "ubah" : "tambah");
  return { id: result };
}
