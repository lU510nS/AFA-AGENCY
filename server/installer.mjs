
import { createInterface } from "node:readline/promises";
import { existsSync, writeFileSync } from "node:fs";
import { random } from "./crypto.mjs";

export class InputError extends Error {}

export function endpoint(raw, password) {
  let uri;

  try {
    uri = new URL(raw.trim());
  } catch {
    throw new InputError(
      "URI tidak valid. Salin URI Session Pooler dari Supabase.",
    );
  }

  if (
    !["postgres:", "postgresql:"].includes(uri.protocol) ||
    !uri.hostname.endsWith(".pooler.supabase.com") ||
    !/^postgres\.[a-z0-9]+$/.test(
      decodeURIComponent(uri.username),
    ) ||
    uri.port !== "5432" ||
    uri.pathname !== "/postgres" ||
    uri.hash
  ) {
    throw new InputError(
      "Gunakan URI Session Pooler, port 5432, database postgres.",
    );
  }

  if (!password || /[\r\n]/.test(password)) {
    throw new InputError("Kata sandi database wajib diisi.");
  }

  return (
    "postgresql://" +
    uri.username +
    ":" +
    encodeURIComponent(password) +
    "@" +
    uri.hostname +
    ":5432/postgres"
  );
}

export async function wizard(force) {
  if (process.env.SUPABASE_DB_URL) return null;

  if (
    !force &&
    (
      existsSync(".afa-local/postgres") ||
      existsSync(".env.local") ||
      !process.stdin.isTTY
    )
  ) {
    return null;
  }

  if (!process.stdin.isTTY) {
    throw new InputError(
      "Buka terminal interaktif di VS Code.",
    );
  }

  if (existsSync(".env.local")) {
    throw new InputError(
      "File .env.local sudah ada. Tidak ada file yang ditimpa.",
    );
  }

  // Terminal standar: mendukung paste VS Code dan PowerShell.
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
    historySize: 0,
  });

  rl.on("SIGINT", () => {
    rl.close();
    process.exit(130);
  });

  async function ask(message) {
    const value = await rl.question(message + " ");
    return value.trim();
  }

  try {
    console.log(
      "\nAFA TOUR / PENGATURAN PERTAMA\n" +
      "Input sekarang menggunakan terminal standar.\n" +
      "Paste: Ctrl + Shift + V\n"
    );

    if (!force) {
      const choice = await ask(
        "1 = Supabase Cloud | 2 = Demo lokal [Enter = 1]"
      );

      if (choice === "2") return null;

      if (choice && choice !== "1") {
        throw new InputError("Pilih 1 atau 2.");
      }
    }

    console.log(
      "\nBuka Supabase → Connect → Session Pooler → URI."
    );
    console.log(
      "Salin URI PostgreSQL. Biarkan [YOUR-PASSWORD] apa adanya.\n"
    );

    const raw = await ask("Tempel URI PostgreSQL:");

    const project = new URL(
      endpoint(raw, "temporary-test-password")
    ).username.split(".")[1];

    console.log(
      "\nTujuan: " + project +
      " | Schema: afa | 17 tabel"
    );

    const pass = await ask(
      "\nKata sandi database Supabase:"
    );

    const url = endpoint(raw, pass);

    const admin = await ask(
      "\nBuat kata sandi admin AFA Tour (12–128 karakter):"
    );

    if (
      admin.length < 12 ||
      admin.length > 128 ||
      admin.trim().length < 12 ||
      admin === pass
    ) {
      throw new InputError(
        "Kata sandi admin harus 12–128 karakter dan berbeda dari password database."
      );
    }

    const confirmation = await ask(
      "Ulangi kata sandi admin:"
    );

    if (confirmation !== admin) {
      throw new InputError(
        "Konfirmasi kata sandi tidak cocok."
      );
    }

    const key = process.env.AFA_DATA_KEY || random();

    process.env.SUPABASE_DB_URL = url;
    process.env.AFA_DATA_KEY = key;
    process.env.AFA_ADMIN_PASSWORD = admin;

    return () => {
      writeFileSync(
        ".env.local",
        'SUPABASE_DB_URL="' + url + '"\n' +
        "AFA_DATA_KEY=" + key + "\n" +
        "AFA_WA=6281219233193\n",
        {
          mode: 0o600,
          flag: "wx",
        }
      );
    };

  } finally {
    rl.close();
  }
}
