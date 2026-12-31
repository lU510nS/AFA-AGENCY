import { X509Certificate } from "node:crypto";

import {
  readFileSync,
  existsSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";

import path from "node:path";
import tls from "node:tls";
import pg from "pg";
import { PGlite } from "@electric-sql/pglite";
import { hash, random, mac } from "./crypto.mjs";

export const local = !process.env.SUPABASE_DB_URL;

const root = path.join(process.cwd(), ".afa-local");
const dataFile = path.join(root, "key");

export const logins = path.join(root, "akun-demo.txt");

// =====================================================
// ENCRYPTION KEY
// =====================================================

function setupKey() {
  let value = process.env.AFA_DATA_KEY;

  if (local) {
    if (process.env.NODE_ENV === "production") {
      throw Error(
        "Produksi memerlukan SUPABASE_DB_URL dan AFA_DATA_KEY."
      );
    }

    mkdirSync(root, {
      recursive: true,
      mode: 0o700,
    });

    if (!existsSync(dataFile)) {
      writeFileSync(dataFile, random(), {
        flag: "wx",
        mode: 0o600,
      });
    }

    value = readFileSync(dataFile, "utf8").trim();
  }

  if (!/^[a-f0-9]{64}$/i.test(value || "")) {
    throw Error(
      "AFA_DATA_KEY harus 64 karakter heksadesimal."
    );
  }

  return Buffer.from(value, "hex");
}

// =====================================================
// SUPABASE SSL CERTIFICATE
// =====================================================

function getSSL(uri) {
  const loopback = ["127.0.0.1", "localhost"].includes(uri.hostname);
  if (loopback) return false;

  // Supabase recommends its project root CA for certificate verification.
  // The project CA is added to Node's trusted roots; verification stays ON.
  const encoded = process.env.SUPABASE_CA_BASE64?.trim();
  let certificate;
  if (encoded) {
    certificate = Buffer.from(encoded, "base64").toString("utf8").trim();
  } else {
    const configuredPath = process.env.SUPABASE_CA_FILE?.trim() ||
      path.join("supabase", "prod-supabase.crt");
    const certPath = path.resolve(process.cwd(), configuredPath);
    if (!existsSync(certPath)) {
      throw Object.assign(new Error("CA Supabase belum tersedia."), {
        code: "AFA_CA_MISSING"
      });
    }
    certificate = readFileSync(certPath, "utf8").trim();
  }
  try {
    if (!certificate.startsWith("-----BEGIN CERTIFICATE-----") ||
        !certificate.endsWith("-----END CERTIFICATE-----") ||
        !new X509Certificate(certificate).ca) throw Error();
  } catch {
    throw Object.assign(new Error("Sertifikat CA Supabase tidak valid."), {
      code: "AFA_CA_INVALID"
    });
  }

  // getCACertificates('default') includes bundled roots and, when
  // NODE_USE_SYSTEM_CA=1 is active, Windows trusted system roots.
  const trustedRoots = tls.getCACertificates("default");

  return {
    ca: [...trustedRoots, certificate],
    rejectUnauthorized: true,
    minVersion: "TLSv1.2",
  };
}

// =====================================================
// POSTGRESQL CONNECTION
// =====================================================

function pool() {
  const uri = new URL(process.env.SUPABASE_DB_URL);

  if (
    !["postgres:", "postgresql:"].includes(uri.protocol)
  ) {
    throw Error(
      "Gunakan URL PostgreSQL Supabase."
    );
  }

  return new pg.Pool({
    host: uri.hostname,

    port: Number(uri.port || 5432),

    user: decodeURIComponent(uri.username),

    password: decodeURIComponent(uri.password),

    database: decodeURIComponent(
      uri.pathname.slice(1)
    ),

    ssl: getSSL(uri),

    max: 4,

    connectionTimeoutMillis: 12000,

    idleTimeoutMillis: 30000,

    types: {
      getTypeParser: (oid, fmt) =>
        [1082, 1114].includes(oid)
          ? (v) => v
          : pg.types.getTypeParser(oid, fmt),
    },
  });
}

// =====================================================
// DATABASE HELPERS
// =====================================================

function helpers(tx, key) {
  const q = async (sql, values = []) => {
    const result = await tx.query(sql, values);

    return result.rows.map((row) =>
      Object.fromEntries(
        Object.entries(row).map(([k, v]) => [
          k,

          v instanceof Date
            ? v
                .toISOString()
                .replace("T", " ")
                .slice(
                  0,
                  [
                    "berangkat",
                    "pulang",
                    "tanggal",
                    "berkas_pada",
                    "info_pada",
                    "manasik_pada",
                    "perlengkapan_pada",
                  ].includes(k)
                    ? 10
                    : 19
                )

            : typeof v === "bigint"
              ? Number(v)

              : v,
        ])
      )
    );
  };

  const one = async (...args) =>
    (await q(...args))[0];

  // Table identifiers and field names come
  // exclusively from server whitelists.

  const save = async (t, v, id) => {
    const names = Object.keys(v);

    const params = Object.values(v);

    const placeholders = names.map(
      (_, i) => "$" + (i + 1)
    );

    const sql = id
      ? "update " +
        t +
        " set " +
        names
          .map((k, i) => k + "=" + placeholders[i])
          .join(",") +
        " where id=$" +
        params.push(id)

      : "insert into " +
        t +
        " (" +
        names.join(",") +
        ") values (" +
        placeholders.join(",") +
        ")";

    return (
      await one(
        sql + " returning id",
        params
      )
    ).id;
  };

  return {
    q,
    one,
    save,
    key,
  };
}

// =====================================================
// LOCAL DEMO SEED
// =====================================================

async function seed({ save, q }) {
  let file = "";

  for (const [i, username] of [
    "admin",
    "jamaah",
    "staf",
    "pimpinan",
  ].entries()) {
    const pass = random(9);

    await save("akun", {
      username,
      peran_id: i + 1,
      status: "aktif",
      password_hash: await hash(pass),
    });

    file +=
      "Simpan login demo " +
      username +
      " / " +
      pass +
      "\n";
  }

  const rows = [
    [
      "Umrah Safa",
      9,
      28900000,
      "Makkah dan Madinah dengan ziarah ke Jabal Uhud dan Masjid Quba.",
    ],
    [
      "Umrah Madinah",
      12,
      34500000,
      "Waktu lebih panjang di Madinah dan kunjungan ke kebun kurma.",
    ],
    [
      "Haji Khusus",
      25,
      178000000,
      "Pendampingan manasik dan perjalanan ke Arafah, Muzdalifah dan Mina.",
    ],
    [
      "Umrah Plus Thaif",
      11,
      32900000,
      "Perjalanan ke Makkah dan Madinah dengan tambahan kunjungan ke Thaif.",
    ],
    [
      "Umrah Marwah",
      9,
      30750000,
      "Manasik, kunjungan ke Masjid Quba dan perjalanan dengan kereta cepat.",
    ],
    [
      "Haji Premium",
      23,
      215000000,
      "Program haji dengan bimbingan kelompok kecil dan akomodasi dekat masjid.",
    ],
  ];

  for (const [
    i,
    [nama, days, harga, deskripsi],
  ] of rows.entries()) {
    const paket_id = await save("paket", {
      nama,

      kategori: nama.startsWith("Haji")
        ? "haji"
        : "umrah",

      harga,

      deskripsi,

      kode: "AFA-0" + (i + 1),

      status: "aktif",
    });

    await q(
      "insert into jadwal(paket_id,berangkat,pulang,kuota,status) values($1,current_date+$2::int,current_date+$3::int,$4,'buka')",

      [
        paket_id,
        14 + i * 31,
        13 + i * 31 + days,
        24 - i * 3,
      ]
    );
  }

  writeFileSync(logins, file, {
    mode: 0o600,
  });
}

// =====================================================
// DATABASE TRANSACTION
// =====================================================

async function connect(persist) {
  const key = setupKey();

  const db = local
    ? new PGlite(path.join(root, "postgres"))
    : pool();

  const transact = async (fn) => {
    const work = async (tx) => {
      await tx.query(
        "set local search_path=afa,pg_catalog"
      );

      await tx.query(
        "set local time zone 'Asia/Jakarta'"
      );

      return fn(
        helpers(tx, key),
        tx
      );
    };

    if (local) {
      return db.transaction(work);
    }

    const c = await db.connect();

    try {
      await c.query("begin");

      const res = await work(c);

      await c.query("commit");

      return res;

    } catch (e) {
      await c.query("rollback");

      throw e;

    } finally {
      c.release();
    }
  };

  try {
    await transact(async (h, tx) => {

      if (!local) {
        await tx.query(
          "select pg_advisory_xact_lock(78269147)"
        );
      }

      // Check schema

      const found = await h.one(
        "select to_regclass('afa.konfigurasi') as tab"
      );

      if (!found.tab) {

        if (
          await h.one(
            "select 1 from pg_class c join pg_namespace n on c.relnamespace=n.oid where n.nspname='afa' and c.relkind in ('r','v','m','p','f') limit 1"
          )
        ) {
          throw Error(
            "Schema afa telah digunakan aplikasi lain. Pilih proyek kosong."
          );
        }

        const sql = readFileSync(
          path.join(
            process.cwd(),
            "supabase",
            "schema.sql"
          ),
          "utf8"
        );

        if (local) {
          await tx.exec(sql);
        } else {
          await tx.query(sql);
        }
      }

      // Verify 17 tables

      const tables =
        "konfigurasi peran akun sesi audit paket jadwal jamaah pendaftaran dokumen verifikasi pembayaran kesiapan pemeriksaan pegawai vendor paket_vendor".split(
          " "
        );

      const active = await h.q(
        "select c.relname from pg_class c join pg_namespace n on c.relnamespace=n.oid where n.nspname='afa' and c.relkind='r' and c.relrowsecurity"
      );

      if (
        !tables.every((t) =>
          active.some((x) => x.relname === t)
        )
      ) {
        throw Error(
          "Schema afa tidak lengkap atau RLS tidak aktif. Periksa supabase/verify.sql."
        );
      }

      // Verify roles

      const roles = await h.q(
        "select id,kode from peran order by id"
      );

      if (
        !["admin", "jamaah", "staf", "pimpinan"].every(
          (role, i) =>
            roles.some(
              (x) =>
                x.id === i + 1 &&
                x.kode === role
            )
        )
      ) {
        throw Error(
          "Peran AFA tidak sesuai. Periksa schema afa."
        );
      }

      // Encryption fingerprint

      const fingerprint = mac(
        key,
        "afa-tour-v2"
      );

      const stored = await h.one(
        "select nilai from konfigurasi where kunci='key_id'"
      );

      if (
        stored &&
        stored.nilai !== fingerprint
      ) {
        throw Error(
          "AFA_DATA_KEY tidak sesuai dengan database."
        );
      }

      if (!stored) {
        await h.q(
          "insert into konfigurasi values ('key_id',$1)",
          [fingerprint]
        );
      }

      // Create first admin

      if (
        !(await h.one(
          "select id from akun where peran_id=1 limit 1"
        ))
      ) {
        if (local) {
          await seed(h);

        } else {
          const pass =
            process.env.AFA_ADMIN_PASSWORD;

          if (
            !pass ||
            pass.length < 12 ||
            pass.length > 128
          ) {
            throw Error(
              "Isi AFA_ADMIN_PASSWORD minimal 12 karakter untuk inisialisasi cloud."
            );
          }

          await h.save("akun", {
            username: "admin",
            peran_id: 1,
            status: "aktif",
            password_hash: await hash(pass),
          });
        }
      }

      // Verify active admin

      if (
        !(await h.one(
          "select 1 from akun where peran_id=1 and status='aktif' limit 1"
        ))
      ) {
        throw Error(
          "Admin AFA tidak aktif. Periksa akun lama."
        );
      }

      // Save environment

      if (persist) {
        persist();
      }
    });

  } catch (e) {
    if (local) {
      await db.close();
    } else {
      await db.end();
    }

    throw e;
  }

  return {
    transact,

    close: () =>
      local
        ? db.close()
        : db.end(),
  };
}

// =====================================================
// DATABASE EXPORT
// =====================================================

export function database(persist) {
  return (
    globalThis.__afaPg ??=
      connect(persist).catch((e) => {
        globalThis.__afaPg = null;
        throw e;
      })
  );
}
