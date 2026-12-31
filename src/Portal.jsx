import React, { useState, useEffect } from "react";
import {
  LogOut,
  Menu,
  X,
  Printer,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Plus,
} from "lucide-react";
import { Logo, Modal, date, money, title, api } from "./ui";
import { modules, access, dashboards, schemas, labels } from "./modules";
import Complete from "./Complete";
import Editor from "./Editor";
const sum = (arr, k) => arr.reduce((s, x) => s + Number(x[k]), 0);
const url = (k) => "#portal/" + k;
const byId = (arr, id) => arr?.find((x) => x.id == id);
const latest = (rows) =>
  rows.filter(
    (x, i) =>
      rows.findIndex(
        (y) => y.pendaftaran_id === x.pendaftaran_id && y.jenis === x.jenis,
      ) === i,
  );
const dt = ["tanggal", "berangkat", "pulang", "dibuat_pada", "diputus_pada"];
function Badge({ s }) {
  let ok = [
      "sah",
      "selesai",
      "aktif",
      "buka",
      "sesuai",
      "layak",
      "disetujui",
    ].includes(s),
    err = ["ditolak", "revisi", "batal", "tidak_layak", "nonaktif"].includes(s),
    I = ok ? CheckCircle2 : err ? AlertCircle : Clock3;
  return (
    <span className={"badge " + (ok ? "ok" : err ? "bad" : "")}>
      <I />
      {title(s)}
    </span>
  );
}
export default function Portal({ user, arg, wa, demo, exit }) {
  const role = user.role,
    allowed = access[role],
    admin = role === "admin",
    mine = role === "jamaah",
    staff = role === "staf",
    owner = role === "pimpinan",
    page = arg || "home";
  const [d, set] = useState(null),
    [err, E] = useState(""),
    [drawer, D] = useState(false),
    [small, S] = useState(false),
    [edit, open] = useState(null),
    [detail, show] = useState(null),
    [toast, T] = useState(""),
    [report, reportSet] = useState("pendaftaran"),
    [start, A] = useState(""),
    [end, Z] = useState(""),
    [q, Q] = useState(""),
    [filter, F] = useState(""),
    [index, I] = useState(0),
    [print, printSet] = useState(null);
  async function load() {
    E("");
    try {
      set(await api("dashboard"));
    } catch (e) {
      E(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    D(false);
    Q("");
    F("");
    A("");
    Z("");
    I(0);
    show(null);
    open(null);
    T("");
  }, [page]);
  useEffect(() => {
    if (print) {
      const t = setTimeout(() => {
        window.print();
        printSet(null);
      }, 150);
      return () => clearTimeout(t);
    }
  }, [print]);
  function done() {
    open(null);
    show(null);
    T("Data berhasil disimpan.");
    load();
  }
  if (!d)
    return (
      <main className="wrap section">
        {err ? (
          <>
            {err} <button onClick={load}>Coba lagi</button>
          </>
        ) : (
          <div className="skeleton">Memuat dashboard…</div>
        )}
      </main>
    );
  const name = (k) =>
    k === "home"
      ? dashboards[role]
      : mine
        ? {
            dokumen: "Dokumen Saya",
            pembayaran: "Pembayaran",
            pendaftaran: "Pendaftaran Saya",
          }[k] || modules[k]?.[0]
        : modules[k]?.[0];
  const table =
    page === "laporan" ? report : page === "validasi" ? "pembayaran" : page;
  const regs = d.pendaftaran,
    pays = d.pembayaran || [],
    paid = pays.filter((x) => x.status === "sah"),
    docs =
      d.dokumen?.map((x) => ({
        ...x,
        status:
          d.verifikasi.find((v) => v.dokumen_id === x.id)?.hasil || "menunggu",
      })) || [];
  function describe(k, v) {
    if (v == null || v === "") return "—";
    if (k.endsWith("_id")) {
      const t = k.slice(0, -3),
        x = byId(d[t], v);
      if (!x) return "#" + v;
      if (t === "jadwal")
        return describe("paket_id", x.paket_id) + " · " + date(x.berangkat);
      return (
        [x.nomor, x.nama || x.username || x.jenis, x.paket]
          .filter(Boolean)
          .join(" · ") || "#" + v
      );
    }
    if (["harga", "nominal", "nilai"].includes(k)) return money(v);
    if (dt.includes(k) || k.endsWith("_pada")) return date(v);
    return String(v);
  }
  const sales = regs
    .filter((x) => x.status !== "batal")
    .map((x) => ({
      ...x,
      nominal: sum(
        paid.filter((y) => y.pendaftaran_id === x.id),
        "nominal",
      ),
    }));
  function records(t) {
    return t === "penjualan" ? sales : t === "dokumen" ? docs : d[t] || [];
  }
  const rows = records(table).filter(
    (x) => page !== "validasi" || x.status === "menunggu",
  );
  const range = rows.filter(
    (x) =>
      (!start || x.dibuat_pada?.slice(0, 10) >= start) &&
      (!end || x.dibuat_pada?.slice(0, 10) <= end),
  );
  const data = range.filter(
    (x) =>
      (!filter || [x.status, x.hasil].includes(filter)) &&
      Object.entries(x).some(([k, v]) =>
        describe(k, v).toLowerCase().includes(q.toLowerCase()),
      ),
  );
  const states = [
    ...new Set(rows.map((x) => x.status || x.hasil).filter(Boolean)),
  ];
  const cols = {
    jamaah: ["nomor", "nama", "kontak"],
    pendaftaran: ["nomor", "nama", "paket", "berangkat", "status"],
    dokumen: ["pendaftaran_id", "jenis", "versi", "status"],
    paket: ["nama", "kategori", "harga", "status"],
    jadwal: ["paket_id", "berangkat", "kuota", "terisi", "status"],
    pembayaran: ["nomor", "pendaftaran_id", "jenis", "nominal", "status"],
    pegawai: ["nama", "jabatan", "kontak", "status"],
    penjualan: ["nomor", "nama", "paket", "nilai", "nominal"],
    vendor: ["nama", "layanan", "kontak", "status"],
    paket_vendor: ["paket_id", "vendor_id", "layanan"],
    kesiapan: [
      "pendaftaran_id",
      "berkas_pada",
      "manasik_pada",
      "perlengkapan_pada",
      "info_pada",
    ],
    pemeriksaan: ["pendaftaran_id", "tanggal", "hasil"],
    akun: ["username", "peran_id", "status"],
  };
  const writable =
    admin ||
    (staff && table === "kesiapan") ||
    (mine && ["dokumen", "pembayaran"].includes(table));
  const canAdd =
    schemas[table] && writable && !["laporan", "validasi"].includes(page);
  const field = (k) =>
    table === "penjualan" && k === "nominal"
      ? "Dibayar sah"
      : labels[k] || title(k);
  function list(t, items, click = true) {
    return items.length ? (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {cols[t].map((k) => (
                <th key={k}>{field(k)}</th>
              ))}
              {click && <th>Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {items.map((x) => (
              <tr key={x.id}>
                {cols[t].map((k) => (
                  <td data-label={field(k)} key={k}>
                    {["status", "hasil"].includes(k) ? (
                      <Badge s={x[k]} />
                    ) : (
                      describe(k, x[k])
                    )}
                  </td>
                ))}
                {click && (
                  <td>
                    <button className="link" onClick={() => show({ t, x })}>
                      Detail <ArrowRight />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <p className="empty">Belum ada data yang sesuai.</p>
    );
  }
  function info(x) {
    return (
      <dl>
        {Object.entries(x)
          .filter(([k]) => k !== "id")
          .map(([k, v]) => (
            <React.Fragment key={k}>
              <dt>{field(k)}</dt>
              <dd>
                {["status", "hasil"].includes(k) ? (
                  <Badge s={v} />
                ) : (
                  describe(k, v)
                )}
              </dd>
            </React.Fragment>
          ))}
      </dl>
    );
  }
  function balance(x) {
    const total = sum(
      paid.filter((y) => y.pendaftaran_id === x.id),
      "nominal",
    );
    return (
      <p>
        Nilai paket <b>{money(x.nilai)}</b>
        <br />
        Pembayaran sah <b>{money(total)}</b>
        <br />
        Sisa tagihan <b>{money(x.nilai - total)}</b>
      </p>
    );
  }
  function home() {
    if (mine)
      return (
        <>
          <div className="welcome">
            <h2>Assalamu’alaikum, {user.username}</h2>
            <p>
              {regs.length
                ? "Pantau persiapan perjalanan Anda."
                : "Pilih paket dan hubungi admin melalui WhatsApp. Sampaikan nama pengguna Anda agar admin dapat menautkan pendaftaran."}
            </p>
            <div className="actions">
              <a className="btn gold" href="#umrah">
                Paket Umrah
              </a>
              <a className="btn light" href="#haji">
                Paket Haji
              </a>
            </div>
          </div>
          {regs.map((x) => {
            let documents = latest(
                docs.filter((y) => y.pendaftaran_id === x.id),
              ),
              ready = d.kesiapan.find((y) => y.pendaftaran_id === x.id),
              health = d.pemeriksaan.find((y) => y.pendaftaran_id === x.id);
            let payments = pays.filter((y) => y.pendaftaran_id === x.id),
              status =
                x.status === "selesai"
                  ? 5
                  : x.status !== "disetujui"
                    ? 1
                    : sum(
                          payments.filter((y) => y.status === "sah"),
                          "nominal",
                        ) >= x.nilai
                      ? 4
                      : payments.find((y) => y.status === "menunggu")
                        ? 3
                        : 2;
            return (
              <section className="box" key={x.id}>
                <div className="row">
                  <h3>
                    {x.paket} · {date(x.berangkat)}
                  </h3>
                  <Badge s={x.status} />
                </div>
                {x.status !== "batal" && (
                  <ol className="steps">
                    {[
                      "Pendaftaran",
                      "Verifikasi",
                      "Pembayaran",
                      "Validasi",
                      "Persiapan",
                    ].map((s, i) => (
                      <li
                        key={s}
                        className={i <= status ? "on" : ""}
                        aria-current={i === status ? "step" : undefined}
                      >
                        {i + 1}. {s}
                      </li>
                    ))}
                  </ol>
                )}
                <p>
                  {documents.filter((y) => y.status === "sesuai").length} dari{" "}
                  {documents.length} berkas terkirim telah diverifikasi.{" "}
                  {health && "Kesehatan • " + title(health.hasil)}
                </p>
                {balance(x)}
                {ready && info(ready)}
                <div className="actions">
                  {status === 1 && x.status !== "batal" && (
                    <button onClick={() => open({ entry: x })}>
                      Lengkapi pendaftaran
                    </button>
                  )}
                  <a
                    className="btn"
                    href={url(status < 2 ? "dokumen" : "pembayaran")}
                  >
                    {status < 2 ? "Lengkapi dokumen" : "Lihat pembayaran"}
                  </a>
                  <button
                    className="outline"
                    onClick={() => show({ t: "pendaftaran", x })}
                  >
                    Detail pendaftaran
                  </button>
                </div>
              </section>
            );
          })}
        </>
      );
    const queue = regs.filter((r) => ["menunggu", "revisi"].includes(r.status));
    const cards = owner
      ? [
          ["pendaftaran", "Pendaftaran", regs.length],
          ["penjualan", "Nilai nonbatal", money(sum(sales, "nilai"))],
          ["pembayaran", "Pembayaran sah", money(sum(paid, "nominal"))],
        ]
      : [
          ["jamaah", "Jamaah", d.jamaah.length],
          ["pendaftaran", "Perlu ditinjau", queue.length],
          [
            "paket",
            "Paket aktif",
            d.paket.filter((p) => p.status === "aktif").length,
          ],
          [
            "jadwal",
            "Jadwal terbuka",
            d.jadwal.filter((j) => j.status === "buka").length,
          ],
          ...(admin
            ? [
                [
                  "dokumen",
                  "Berkas menunggu",
                  docs.filter((x) => x.status === "menunggu").length,
                ],
                [
                  "validasi",
                  "Bukti menunggu",
                  pays.filter((x) => x.status === "menunggu").length,
                ],
              ]
            : [["kesiapan", "Catatan kesiapan", d.kesiapan.length]]),
        ];
    const counts = {};
    regs.forEach((x) => {
      let m = x.dibuat_pada.slice(0, 7);
      counts[m] = (counts[m] || 0) + 1;
    });
    return (
      <>
        <div className="welcome">
          <h2>Selamat datang, {user.username}</h2>
          <p>
            {owner
              ? "Ringkasan pendaftaran dan penerimaan."
              : staff
                ? "Periksa data jamaah dan persiapan keberangkatan."
                : "Tinjau pendaftaran, dokumen, dan transaksi yang masuk."}
          </p>
        </div>
        <div className="metrics">
          {cards.map(([k, t, n]) => {
            let Icon = modules[k][1];
            return (
              <a key={k} className="box" href={url(k)}>
                <Icon /> {t}
                <strong>{n}</strong>
              </a>
            );
          })}
        </div>
        {owner && (
          <div className="box">
            <h3>Pendaftaran per bulan</h3>
            {Object.entries(counts)
              .slice(0, 12)
              .map(([m, n]) => (
                <p key={m}>
                  {m}{" "}
                  <progress
                    value={n}
                    max={Math.max(...Object.values(counts))}
                  />{" "}
                  {n}
                </p>
              ))}
            {!regs.length && "Belum ada pendaftaran."}
          </div>
        )}
        <div className="box">
          <h3>{owner ? "Pendaftaran terbaru" : "Antrean pendaftaran"}</h3>
          {list("pendaftaran", (owner ? regs : queue).slice(0, 6))}
        </div>
        {admin && (
          <div className="box">
            <h3>Aktivitas terakhir</h3>
            {!d.audit.length && "Belum ada perubahan."}
            {d.audit.map((x) => (
              <p key={x.id}>
                {x.dibuat_pada} · {describe("akun_id", x.aktor_id)} · {x.aksi}{" "}
                {x.objek} #{x.objek_id}
              </p>
            ))}
          </div>
        )}
      </>
    );
  }
  function details({ t, x }) {
    const isPay = t === "pembayaran",
      isDoc = t === "dokumen",
      reg = t === "pendaftaran";
    const canEdit =
      ((admin && schemas[t] && !isPay && !isDoc && t !== "pemeriksaan") ||
        (staff &&
          (t === "kesiapan" ||
            (reg && ["menunggu", "revisi"].includes(x.status))))) &&
      page !== "laporan";
    return (
      <Modal name={name(t)} close={() => show(null)}>
        {info(x)}
        {reg && !staff && balance(x)}
        {t === "jamaah" && (
          <>
            <h3>Riwayat pendaftaran</h3>
            {regs
              .filter((r) => r.jamaah_id === x.id)
              .map((r) => (
                <p key={r.id}>
                  {r.paket} · {r.status} ·{" "}
                  {docs.filter((y) => y.pendaftaran_id === r.id).length} berkas
                </p>
              ))}
          </>
        )}
        {isDoc &&
          d.verifikasi
            .filter((v) => v.dokumen_id === x.id)
            .map((v) => (
              <p key={v.id}>
                {date(v.dibuat_pada)} • {v.hasil} {v.catatan}
              </p>
            ))}
        {(isDoc || isPay) && !owner && (
          <a
            className="link"
            target="_blank"
            rel="noreferrer"
            href={"/api/v1/file/" + t + "/" + x.id}
          >
            Buka berkas
          </a>
        )}
        <div className="actions">
          {canEdit && (
            <button onClick={() => open({ type: t, row: x })}>Ubah</button>
          )}
          {admin && t === "jamaah" && (
            <button
              className="outline"
              onClick={async () => {
                if (confirm("Arsipkan data jamaah ini?"))
                  try {
                    await api("data/jamaah/" + x.id, { hapus: true });
                    done();
                  } catch (e) {
                    alert(e.message);
                  }
              }}
            >
              Arsipkan
            </button>
          )}
          {admin && x.status === "menunggu" && (isDoc || isPay) && (
            <button
              onClick={() =>
                open(
                  isDoc
                    ? { type: "verifikasi", doc: x }
                    : { type: "validasi", row: x },
                )
              }
            >
              Periksa
            </button>
          )}
          {isDoc && x.status === "revisi" && (
            <button onClick={() => open({ type: "dokumen" })}>
              Unggah ulang
            </button>
          )}
          {((reg && ["disetujui", "selesai"].includes(x.status)) ||
            (isPay && x.status === "sah")) &&
            !staff && (
              <button
                onClick={() =>
                  printSet({
                    title: reg
                      ? "Kartu Pendaftaran Jamaah"
                      : "Kwitansi Pembayaran",
                    x,
                  })
                }
              >
                <Printer />
                Cetak / PDF
              </button>
            )}
        </div>
      </Modal>
    );
  }
  function content() {
    if (!allowed.includes(page))
      return <p role="alert">Anda tidak memiliki akses ke menu ini.</p>;
    if (page === "home") return home();
    if (page === "profil")
      return (
        <div className="box">
          {info({ username: user.username, email: user.email, peran: role })}
          <a href="#home" className="link">
            Kembali ke situs
          </a>
        </div>
      );
    if (page === "pengaturan")
      return (
        <div className="box">
          <h3>Konfigurasi situs</h3>
          <p>
            WhatsApp • {wa}
            <br />
            Lingkungan • {demo ? "Demo" : "Operasional"}
            <br />
            Pembayaran • Verifikasi manual
          </p>
          Nomor layanan diatur melalui AFA_WA di server.
        </div>
      );
    const reporting = page === "laporan";
    return (
      <div className="box">
        {mine && page === "pendaftaran" && (
          <p>
            Pilih paket di{" "}
            <a className="link" href="#paket">
              katalog
            </a>{" "}
            dan konfirmasi pemesanan melalui WhatsApp. Pendaftaran muncul
            setelah admin menautkan akun.
          </p>
        )}
        {mine && page === "dokumen" && (
          <p>
            Konfirmasikan berkas yang diperlukan kepada admin. Jenis berkas yang
            didukung meliputi KTP, KK, paspor, vaksin, dan dokumen perjalanan.
          </p>
        )}
        {mine &&
          page === "dokumen" &&
          regs.map((r) => (
            <section key={r.id}>
              <h3>{r.paket}</h3>
              <div className="stack">
                {["ktp", "kk", "paspor", "vaksin", "perjalanan"].map((k) => {
                  const doc = docs.find(
                    (y) => y.pendaftaran_id === r.id && y.jenis === k,
                  );
                  return (
                    <div className="row" key={k}>
                      <b>{k.toUpperCase()}</b>
                      <Badge s={doc?.status || "belum_diunggah"} />
                    </div>
                  );
                })}
              </div>
              <hr />
            </section>
          ))}
        {mine && page === "pembayaran" && (
          <>
            <p>
              Konfirmasikan instruksi pembayaran dengan admin. Unggah bukti
              setelah pembayaran dilakukan. Menunggu validasi berarti pembayaran
              belum diakui.
            </p>
            {regs.map((x) => (
              <div key={x.id}>
                <b>{x.paket}</b>
                {balance(x)}
              </div>
            ))}
          </>
        )}
        {canAdd && (
          <button
            onClick={() => open({ type: table })}
            disabled={
              table === "pembayaran"
                ? !regs.some((x) => x.status === "disetujui")
                : ["dokumen", "kesiapan", "pemeriksaan"].includes(table) &&
                  !regs.some((x) => !["selesai", "batal"].includes(x.status))
            }
          >
            <Plus />
            {table === "dokumen"
              ? "Unggah dokumen"
              : table === "pembayaran"
                ? "Unggah bukti"
                : "Tambah data"}
          </button>
        )}
        <div className="filters">
          {reporting && (
            <label>
              Jenis laporan
              <select
                value={report}
                onChange={(e) => {
                  reportSet(e.target.value);
                  I(0);
                  F("");
                  Q("");
                }}
              >
                {["pendaftaran", "pembayaran", "penjualan"].map((k) => (
                  <option key={k} value={k}>
                    {name(k)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Pencarian
            <input
              type="search"
              placeholder="Cari data…"
              value={q}
              onChange={(e) => {
                Q(e.target.value);
                I(0);
              }}
            />
          </label>
          {!!states.length && (
            <label>
              Status
              <select
                value={filter}
                onChange={(e) => {
                  F(e.target.value);
                  I(0);
                }}
              >
                <option value="">Semua</option>
                {states.map((s) => (
                  <option key={s} value={s}>
                    {title(s)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {["pendaftaran", "pembayaran", "penjualan"].includes(table) && (
            <>
              <label>
                Dari tanggal
                <input
                  type="date"
                  value={start}
                  max={end}
                  onChange={(e) => {
                    A(e.target.value);
                    I(0);
                  }}
                />
              </label>
              <label>
                Sampai tanggal
                <input
                  type="date"
                  value={end}
                  min={start}
                  onChange={(e) => {
                    Z(e.target.value);
                    I(0);
                  }}
                />
              </label>
            </>
          )}
        </div>
        {start && end && start > end && (
          <p role="alert">Tanggal akhir mendahului tanggal awal.</p>
        )}
        <p>
          {data.length} catatan{" "}
          {table === "penjualan" &&
            "· Nilai nonbatal " + money(sum(data, "nilai"))}
          {["pembayaran", "penjualan"].includes(table) &&
            " · Dibayar sah " +
              money(
                sum(
                  data.filter(
                    (x) => table === "penjualan" || x.status === "sah",
                  ),
                  "nominal",
                ),
              )}
        </p>
        {reporting && (
          <button
            className="outline"
            disabled={!data.length}
            onClick={() => printSet({ title: "Laporan " + title(table) })}
          >
            <Printer /> Cetak / Simpan PDF
          </button>
        )}
        {list(table, data.slice(index * 10, index * 10 + 10))}
        {data.length > 10 && (
          <div className="actions">
            <button disabled={!index} onClick={() => I(index - 1)}>
              Sebelumnya
            </button>
            {index + 1} / {Math.ceil(data.length / 10)}
            <button
              disabled={index * 10 + 10 >= data.length}
              onClick={() => I(index + 1)}
            >
              Berikutnya
            </button>
          </div>
        )}
      </div>
    );
  }
  return (
    <>
      <div
        className={
          "portal " +
          (drawer ? "drawer " : "") +
          (small ? "mini " : "") +
          (mine ? "pilgrim" : "")
        }
      >
        <aside>
          <div className="row">
            <Logo />
            <button
              className="toggle icon"
              aria-label="Tutup"
              onClick={() => D(false)}
            >
              <X />
            </button>
          </div>
          {allowed.map((k) => {
            const Icon = modules[k][1];
            return (
              <a
                key={k}
                className={page === k ? "current" : ""}
                onClick={() => D(false)}
                title={name(k)}
                href={url(k)}
              >
                <Icon />
                <span>{name(k)}</span>
              </a>
            );
          })}
          <button
            className="icon"
            onClick={() => {
              if (confirm("Keluar dari akun ini?"))
                exit().catch((e) => E(e.message));
            }}
          >
            <LogOut />
            Keluar
          </button>
        </aside>
        {drawer && (
          <button
            className="shade"
            aria-label="Tutup menu"
            onClick={() => D(false)}
          />
        )}
        <main>
          <div className="top row">
            <div className="actions">
              <button
                aria-label="Menu"
                className="icon"
                onClick={() =>
                  matchMedia("(max-width:950px)").matches
                    ? D(!drawer)
                    : S(!small)
                }
              >
                <Menu />
              </button>
              <span>AFA Tour / {title(role)}</span>
            </div>
            <div className="actions">
              <button aria-label="Muat ulang" className="icon" onClick={load}>
                <RefreshCw />
              </button>
              <a className="link" href={url("profil")}>
                {user.username}
              </a>
            </div>
          </div>
          <section className="workspace stack">
            <h1>{name(page) || "Akses terbatas"}</h1>
            {demo && (
              <span className="note">Mode demo · Gunakan data fiktif</span>
            )}
            {err && <p role="alert">{err}</p>}
            {toast && (
              <p role="status" className="badge ok">
                {toast}
              </p>
            )}
            {content()}
          </section>
        </main>
        {mine && (
          <div className="bottom">
            {["home", "pendaftaran", "dokumen", "pembayaran"].map((k, i) => {
              const Icon = modules[k][1];
              return (
                <a key={k} href={url(k)}>
                  <Icon />
                  {["Beranda", "Daftar", "Dokumen", "Bayar"][i]}
                </a>
              );
            })}
          </div>
        )}
        {detail && !edit && details(detail)}
        {edit?.entry ? (
          <Complete entry={edit.entry} close={() => open(null)} done={done} />
        ) : (
          edit && (
            <Editor
              {...{ edit, role, d, describe, done }}
              close={() => open(null)}
            />
          )
        )}
      </div>
      {print && (
        <div className="print">
          <Logo />
          <h1>{print.title}</h1>
          {demo && <p>SIMULASI · Tidak berlaku sebagai bukti resmi</p>}
          {print.x ? (
            info(print.x)
          ) : (
            <>
              <p>
                {start || "Awal"} – {end || "Sekarang"} •{" "}
                {filter || "Semua status"} • {q} • {data.length} catatan
              </p>
              {list(table, data, false)}
              {table === "penjualan" && (
                <p>Total nilai {money(sum(data, "nilai"))}</p>
              )}
              {table === "pembayaran" && (
                <p>
                  Pembayaran sah{" "}
                  {money(
                    sum(
                      data.filter((x) => x.status === "sah"),
                      "nominal",
                    ),
                  )}
                </p>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
