import nextEnv from "@next/env";
import { wizard, InputError } from "./installer.mjs";

nextEnv.loadEnvConfig(process.cwd(), true);

const errors = {
  "28P01": "Kata sandi database tidak sesuai. Reset atau periksa Database Password Supabase.",
  "42501": "Hak akses database tidak mencukupi. Inisialisasi membutuhkan pemilik proyek atau role dengan hak yang sesuai.",
  ENOTFOUND: "Host tidak ditemukan. Periksa URI Session Pooler dan DNS.",
  ECONNREFUSED: "Koneksi ditolak. Periksa host, port 5432, dan status proyek Supabase.",
  ETIMEDOUT: "Koneksi timeout. Periksa internet, firewall, VPN, dan status proyek.",
  EEXIST: "File .env.local sudah ada. Tidak ada file yang ditimpa.",
  SELF_SIGNED_CERT_IN_CHAIN: "Sertifikat TLS dalam rantai koneksi tidak dipercaya. Pasang root CA resmi Supabase; jika masih gagal, uji jaringan lain untuk mendeteksi inspeksi TLS oleh proxy/antivirus.",
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: "Node.js tidak dapat memverifikasi sertifikat server. Periksa root CA resmi Supabase dan rantai sertifikat jaringan.",
  AFA_CA_MISSING: "Sertifikat root CA Supabase belum ditemukan. Unduh dari Dashboard > Database Settings > SSL Configuration.",
  AFA_CA_INVALID: "File CA bukan PEM yang valid. Unduh ulang sertifikat resmi Supabase.",
};

try {
  const persist = await wizard(process.argv.includes("--cloud"));
  const { database, local } = await import("./db.mjs");
  const db = await database(persist);
  await db.close();

  if (local) {
    console.log("AFA Tour • Demo PostgreSQL lokal. Login di .afa-local/akun-demo.txt");
  } else {
    console.log("AFA Tour • PostgreSQL terhubung. Schema afa terverifikasi, 17 tabel dengan RLS, empat peran, dan admin tersedia.");
    if (persist) {
      console.log("Login: admin • gunakan kata sandi admin yang baru dibuat. Simpan cadangan .env.local secara privat.");
    }
  }
} catch (e) {
  const message = e?.message || "Kesalahan tidak diketahui.";
  const code = e?.code || e?.cause?.code || "DB";
  const detail = e?.cause?.message;
  const known = /^(Isi AFA|AFA_DATA_KEY|Gunakan URL|Produksi|Schema afa|Peran AFA|Admin AFA)/.test(message);

  console.error("\nInstalasi AFA Tour gagal.");
  if (e instanceof InputError || known || errors[code]) {
    console.error("Penyebab:", e instanceof InputError || known ? message : errors[code]);
  } else {
    console.error("Penyebab:", message);
  }
  console.error("Kode:", code);
  if (detail) console.error("Detail:", detail);
  console.error("\nCatatan: verifikasi SSL tidak pernah dimatikan. Jangan gunakan NODE_TLS_REJECT_UNAUTHORIZED=0.");
  process.exitCode = 1;
}
