import { NextResponse } from "next/server";
import { database, local } from "../../../../server/db.mjs";
import { random, sha, mac, verify } from "../../../../server/crypto.mjs";
import {
  catalog,
  check,
  available,
  wa,
  dashboard,
  getFile,
} from "../../../../server/read.mjs";
import { register, write } from "../../../../server/write.mjs";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const limits = (globalThis.__afaLimits ??= new Map());
function throttle(key, max) {
  const now = Date.now();
  if (limits.size > 1024)
    for (const [k, v] of limits) if (v.end <= now) limits.delete(k);
  let bucket = limits.get(key);
  if (!bucket || bucket.end <= now)
    limits.set(key, (bucket = { n: 0, end: now + 60000 }));
  check(++bucket.n <= max, 429);
}
async function handler(req, { params }) {
  try {
    const { path } = await params;
    const [action, t, raw] = path;
    const posted = req.method === "POST",
      received = req.cookies.get("afa_session")?.value;
    let token = received || random();
    const origin = req.headers.get("origin");
    if (posted) {
      check(
        received &&
          (!origin || new URL(origin).host === req.headers.get("host")),
        419,
      );
      check(
        Number(req.headers.get("content-length") || 0) <= 5 * 1024 * 1024,
        413,
      );
      throttle(
        action + ":" + (req.headers.get("x-real-ip") || "local"),
        action === "login" ? 15 : action === "register" ? 10 : 80,
      );
    }
    const db = await database();
    const data = await db.transact(async (h) => {
      if (posted)
        check(
          req.headers.get("x-csrf-token") === mac(h.key, "csrf:" + token),
          419,
        );
      const user = received
        ? await h.one(
            "select a.id,a.username,a.email,p.kode as role from sesi s join akun a on a.id=s.akun_id join peran p on p.id=a.peran_id where s.token=$1 and s.akhir>now() and a.status='aktif'",
            [sha(token)],
          )
        : null;
      if (!posted) {
        if (action === "catalog") return catalog(h, user, token);
        check(user, 401);
        if (action === "dashboard") return dashboard(h, user);
        if (action === "file" && /^[1-9]\d*$/.test(raw))
          return getFile(h, user, t, Number(raw));
        check(false, 404);
      }
      let d;
      try {
        d = !req.headers.has("content-type")
          ? {}
          : req.headers.get("content-type")?.includes("application/json")
            ? await req.json()
            : Object.fromEntries(await req.formData());
      } catch {
        check(false, 422, "Formulir tidak valid.");
      }
      check(d && typeof d === "object", 422);
      if (action === "register") return register(h, d);
      if (action === "booking") {
        check(
          Number.isSafeInteger(+d.id) &&
            Number.isSafeInteger(+d.jumlah) &&
            +d.jumlah > 0,
          422,
          "Periksa jumlah jamaah.",
        );
        const j = await h.one(available + " and j.id=$1", [d.id]);
        check(
          j &&
            Number(j.harga) === Number(d.harga) &&
            d.berangkat === j.berangkat &&
            j.kuota - j.terisi >= +d.jumlah,
          409,
          "Jadwal, harga atau kuota berubah. Muat ulang katalog.",
        );
        return { nama: j.nama, berangkat: j.berangkat, wa };
      }
      if (action === "logout" || action === "login") {
        await h.q("delete from sesi where token=$1 or akhir<=now()", [
          sha(token),
        ]);
        token = random();
        if (action === "logout") return catalog(h, null, token);
        check(
          typeof d.username === "string" &&
            typeof d.password === "string" &&
            d.password.length <= 256,
          422,
          "Periksa isian login.",
        );
        throttle("login-user:" + sha(d.username.toLowerCase()), 5);
        const acc = await h.one(
          "select a.id,a.username,a.email,p.kode as role,a.password_hash from akun a join peran p on p.id=a.peran_id where lower(a.username)=lower($1) and a.status='aktif'",
          [d.username.trim()],
        );
        check(
          await verify(d.password, acc?.password_hash),
          401,
          "Nama pengguna atau kata sandi salah, atau akun tidak aktif.",
        );
        delete acc.password_hash;
        await h.q(
          "insert into sesi values($1,$2,now()+interval '90 minutes')",
          [sha(token), acc.id],
        );
        return catalog(h, acc, token);
      }
      check(user, 401);
      check(
        action === "data" &&
          path.length <= 3 &&
          (!raw || /^[1-9]\d{0,8}$/.test(raw)),
        404,
      );
      return write(h, user, t, raw ? Number(raw) : null, d);
    });
    if (data instanceof Response) return data;
    const res = NextResponse.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
    if (token !== received)
      res.cookies.set("afa_session", token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 5400,
        path: "/",
      });
    return res;
  } catch (e) {
    let status = e.status || 500,
      message = e.status ? e.message : "Permintaan gagal diproses.";
    if (e.code === "23505") {
      status = 409;
      message = "Data sudah terdaftar atau sudah diproses.";
    } else if (["23503", "23514", "22003", "22P02"].includes(e.code)) {
      status = 422;
      message = "Periksa kembali nilai dan relasi data.";
    }
    if (status === 500)
      console.error(
        "AFA API",
        e.code || e.name,
        local ? e.message : "Periksa konfigurasi server",
      );
    return NextResponse.json({ message }, { status });
  }
}
export { handler as GET, handler as POST };
