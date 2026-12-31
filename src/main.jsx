"use client";
import React, { useEffect, useState } from "react";
import {
  Menu,
  ArrowRight,
  ChevronRight,
  CalendarDays,
  Users,
  Clock3,
  Search,
  MessageCircle,
  UserRound,
  BookOpen,
  FileCheck2,
  MapPinned,
  ArrowLeft,
} from "lucide-react";
import { api, Logo, Modal, Password, date, money, title } from "./ui";
import { Art } from "./Art";
import { buatPesan, tautanWA } from "./whatsapp";
const Portal = React.lazy(() => import("./Portal"));
const go = (p) => (location.hash = p);
const getPage = () => location.hash.slice(1) || "home";
const duration = (p) =>
  1 + (Date.parse(p.pulang) - Date.parse(p.berangkat)) / 86400000;
const quota = (p) => Math.max(0, p.kuota - p.terisi);
export default function App() {
  const [page, setPage] = useState("home"),
    [data, set] = useState(null),
    [err, error] = useState(""),
    [nav, menu] = useState(false),
    [book, select] = useState(null);
  function load() {
    error("");
    api("catalog")
      .then(set)
      .catch((e) => error(e.message));
  }
  useEffect(() => {
    setPage(getPage());
    const initialLoad = setTimeout(load, 0);
    window.onhashchange = () => {
      setPage(getPage());
      menu(false);
      select(null);
      window.scrollTo(0, 0);
    };
    const onExpired = () => {
      set(null);
      go("login");
      load();
      alert("Sesi berakhir. Silakan masuk kembali.");
    };
    window.addEventListener("expired", onExpired);
    return () => {
      clearTimeout(initialLoad);
      window.removeEventListener("expired", onExpired);
      window.onhashchange = null;
    };
  }, []);
  if (!data)
    return (
      <div className="wrap section" role="status">
        {err ? (
          <>
            {err}
            <button onClick={load}>Coba lagi</button>
          </>
        ) : (
          <div className="skeleton">Memuat AFA Tour…</div>
        )}
      </div>
    );
  const [view, arg] = page.split("/"),
    { items, user, wa, demo } = data;
  if (view === "portal" && user)
    return (
      <React.Suspense fallback={<p>Menyiapkan dashboard…</p>}>
        <Portal
          {...{ user, arg, wa, demo }}
          exit={async () => {
            set(await api("logout", {}));
            go("home");
          }}
        />
      </React.Suspense>
    );
  const detail = items.find((p) => p.id == arg);
  const contact =
    "https://wa.me/" +
    wa +
    "?text=" +
    encodeURIComponent(
      "Assalamu’alaikum, Admin AFA Tour. Saya ingin berkonsultasi tentang paket perjalanan ibadah.",
    );
  return (
    <>
      <header>
        <div className="wrap row">
          <Logo />
          <nav className={nav ? "open" : ""}>
            {Object.entries({
              home: "Beranda",
              umrah: "Paket Umrah",
              haji: "Paket Haji",
              jadwal: "Jadwal",
              panduan: "Cara Daftar",
            }).map(([k, v]) => (
              <a
                key={k}
                className={k === view ? "active" : ""}
                href={"#" + k}
                onClick={() => menu(false)}
              >
                {v}
              </a>
            ))}
          </nav>
          <div className="actions">
            <a className="btn" href={user ? "#portal" : "#login"}>
              <UserRound />
              {user ? "Dashboard" : "Masuk"}
            </a>
            <button
              aria-label="Navigasi"
              className="toggle icon"
              aria-expanded={nav}
              onClick={() => menu(!nav)}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      {view === "home" ? (
        <>
          <section className="hero">
            <div className="wrap heroInner">
              <div className="lead">
                <div className="eyebrow">Travel Haji & Umrah</div>
                <h1>
                  Wujudkan Perjalanan
                  <br />
                  Ibadah Anda Bersama <em>AFA Tour.</em>
                </h1>
                <p>
                  Temukan paket Haji dan Umrah sesuai jadwal, kebutuhan, dan
                  anggaran Anda.
                </p>
                <div className="actions">
                  <a className="btn gold" href="#umrah">
                    Lihat Paket Umrah <ArrowRight />
                  </a>
                  <a className="btn light" href="#haji">
                    Lihat Paket Haji
                  </a>
                </div>
              </div>
              <Art hero />
            </div>
          </section>
          <Finder items={items} />
          <section className="wrap section">
            <div className="row">
              <div>
                <div className="eyebrow">Pilihan perjalanan</div>
                <h2>Paket Unggulan</h2>
              </div>
              <a className="link" href="#paket">
                Semua paket <ArrowRight />
              </a>
            </div>
            <Cards list={items.slice(0, 3)} {...{ select, demo }} />
          </section>
          <Guide contact={contact} />
        </>
      ) : view === "panduan" ? (
        <Guide contact={contact} />
      ) : ["login", "daftar", "portal"].includes(view) ? (
        <Login demo={demo} key={view} set={set} register={view === "daftar"} />
      ) : view === "detail" && detail ? (
        <Detail p={detail} {...{ select, demo }} />
      ) : (
        <Catalog key={page} {...{ items, view, arg, select, demo }} />
      )}
      <footer>
        <div className="wrap row">
          <Logo />
          <span>Layanan Haji dan Umrah</span>
          <a className="link" href={contact} target="_blank" rel="noreferrer">
            <MessageCircle /> WhatsApp Admin · {wa}
          </a>
        </div>
      </footer>
      {book && <Booking p={book} close={() => select(null)} demo={demo} />}
    </>
  );
}
function Finder({ items }) {
  return (
    <form
      className="wrap finder"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        go(f.get("category") + "/" + f.get("month") + "," + f.get("price"));
      }}
    >
      <label>
        <MapPinned />
        Jenis perjalanan
        <select name="category">
          <option value="paket">Semua paket</option>
          <option value="umrah">Umrah</option>
          <option value="haji">Haji</option>
        </select>
      </label>
      <label>
        <CalendarDays />
        Keberangkatan
        <select name="month">
          <Months items={items} />
        </select>
      </label>
      <label>
        <BookOpen />
        Anggaran per orang
        <select name="price">
          <Prices />
        </select>
      </label>
      <button>
        <Search />
        Cari Paket
      </button>
    </form>
  );
}
function Months({ items }) {
  return (
    <>
      <option value="">Semua bulan</option>
      {[...new Set(items.map((p) => p.berangkat.slice(0, 7)))].map((m) => (
        <option key={m} value={m}>
          {date(m + "-01").slice(2)}
        </option>
      ))}
    </>
  );
}
function Prices() {
  return (
    <>
      <option value="">Semua harga</option>
      {[30, 35, 50, 150, 200].map((n) => (
        <option key={n} value={n}>
          Hingga Rp{n} juta
        </option>
      ))}
    </>
  );
}
function Guide({ contact }) {
  return (
    <section className="cream section">
      <div className="wrap">
        <div className="eyebrow">Cara daftar</div>
        <h2>Langkah menuju Tanah Suci</h2>
        <div className="grid">
          {[
            [
              "Pilih paket",
              "Bandingkan jadwal, harga, dan kuota perjalanan.",
              CalendarDays,
            ],
            [
              "Hubungi admin",
              "Tinjau pesan booking, lalu kirim melalui WhatsApp untuk konfirmasi.",
              MessageCircle,
            ],
            [
              "Lengkapi pendaftaran",
              "Buat akun dan sampaikan nama pengguna kepada admin. Setelah ditautkan, lengkapi dokumen di dashboard.",
              FileCheck2,
            ],
          ].map(([t, d, I], i) => (
            <div key={t}>
              <I />
              <h3>
                {i + 1}. {t}
              </h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
        <p>
          Layanan AFA Tour mencakup konsultasi paket, administrasi jamaah, dan
          pemantauan persiapan keberangkatan.
        </p>
        <a href={contact} className="btn">
          <MessageCircle />
          Konsultasi WhatsApp
        </a>
      </div>
    </section>
  );
}
function Cards({ list, select, demo, compact }) {
  return (
    <>
      {demo && (
        <p className="note">
          Data simulasi · Jadwal dan harga untuk demonstrasi.
        </p>
      )}
      <div className={compact ? "stack" : "grid"}>
        {list.map((p) => (
          <article key={p.id} className={compact ? "compact" : ""}>
            {!compact && (
              <div className="photo">
                <Art variant={(p.id - 1) % 3} />
                <b>{title(p.kategori)}</b>
              </div>
            )}
            <div className="pad">
              <h3>{p.nama}</h3>
              <div className="facts">
                <span>
                  <CalendarDays />
                  {date(p.berangkat)}
                </span>
                <span>
                  <Clock3 />
                  {duration(p)} hari
                </span>
                <span>
                  <Users />
                  {quota(p) ? quota(p) + " kursi tersisa" : "Penuh"}
                </span>
              </div>
              <strong>
                {money(p.harga)} <small>/ orang</small>
              </strong>
            </div>
            <div className="actions">
              <a className="btn outline" href={"#detail/" + p.id}>
                Lihat Detail
              </a>
              <button disabled={!quota(p)} onClick={() => select(p)}>
                Daftar Sekarang
              </button>
            </div>
          </article>
        ))}
      </div>
      {!list.length && (
        <p className="box">
          Belum ada paket yang sesuai. Silakan pilih periode lain.
        </p>
      )}
    </>
  );
}
function Catalog({ items, view, arg = "", select, demo }) {
  const [m, b] = arg.split(","),
    [month, M] = useState(m),
    [price, P] = useState(b || ""),
    [q, Q] = useState(""),
    [sort, S] = useState("berangkat");
  const list = items
    .filter(
      (p) =>
        (!["haji", "umrah"].includes(view) || p.kategori === view) &&
        p.nama.toLowerCase().includes(q.toLowerCase()) &&
        p.berangkat.startsWith(month) &&
        (!price || p.harga <= price * 1e6),
    )
    .sort((a, b) =>
      sort === "harga"
        ? a.harga - b.harga
        : a.berangkat.localeCompare(b.berangkat),
    );
  return (
    <main className="wrap section">
      <a href="#home" className="link">
        <ArrowLeft />
        Beranda
      </a>
      <h1>
        {view === "jadwal"
          ? "Jadwal Keberangkatan"
          : view === "paket"
            ? "Semua Paket"
            : "Paket " + title(view)}
      </h1>
      <div className="filters">
        <label>
          Cari paket
          <input
            type="search"
            placeholder="Nama paket"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        <label>
          Bulan
          <select value={month} onChange={(e) => M(e.target.value)}>
            <Months items={items} />
          </select>
        </label>
        <label>
          Anggaran
          <select value={price} onChange={(e) => P(e.target.value)}>
            <Prices />
          </select>
        </label>
        <label>
          Urutkan
          <select value={sort} onChange={(e) => S(e.target.value)}>
            <option value="berangkat">Terdekat</option>
            <option value="harga">Termurah</option>
          </select>
        </label>
        <button
          className="outline"
          onClick={() => {
            M("");
            P("");
            Q("");
            S("berangkat");
          }}
        >
          Atur ulang
        </button>
      </div>
      <Cards {...{ list, demo, select }} compact={view === "jadwal"} />
    </main>
  );
}
function Detail({ p, select, demo }) {
  return (
    <main className="wrap section">
      <a className="link" href={"#" + p.kategori}>
        <ArrowLeft /> Paket {title(p.kategori)}
      </a>
      <div className="split">
        <div>
          <div className="photo">
            <Art variant={p.id - 1} />
          </div>
          <h1>{p.nama}</h1>
          <span className="badge">1 dari 3 · Pilih paket</span>
          <p>{p.deskripsi}</p>
          <h3>Persyaratan pendaftaran</h3>
          <p>
            Konfirmasikan ketersediaan, fasilitas, rencana perjalanan, dan
            persyaratan berkas dengan admin. Unggah dokumen pribadi hanya
            melalui akun jamaah.
          </p>
        </div>
        <aside className="box">
          {demo && <p className="note">Simulasi paket</p>}
          <strong>{money(p.harga)} / orang</strong>
          <p>
            Berangkat • {date(p.berangkat)}
            <br />
            Pulang • {date(p.pulang)}
            <br />
            {duration(p)} hari · {quota(p)} kursi tersisa
          </p>
          <div className="fixedCTA">
            <button disabled={!quota(p)} onClick={() => select(p)}>
              Daftar Sekarang <ArrowRight />
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}
function Booking({ p, close, demo }) {
  const [nama, N] = useState(""),
    [jumlah, J] = useState(1),
    [review, R] = useState(false),
    [err, E] = useState(""),
    [busy, B] = useState(false);
  const info = { nama, jumlah, paket: p.nama, tanggal: date(p.berangkat) };
  async function send() {
    B(true);
    try {
      const res = await api("booking", { ...p, jumlah });
      if (res.nama !== p.nama)
        throw Error("Paket berubah. Muat ulang halaman.");
      location.assign(tautanWA(res.wa, info));
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <Modal name={review ? "Tinjau pesan" : "Pengajuan booking"} close={close}>
      <span className="badge">
        {review ? "3 dari 3 · Konfirmasi" : "2 dari 3 · Data pemesan"}
      </span>
      <p>
        {p.nama} · {info.tanggal}
      </p>
      {demo && (
        <p className="note">
          Paket simulasi. Tautan membuka WhatsApp admin yang sebenarnya.
        </p>
      )}
      {review ? (
        <>
          <pre>{buatPesan(info)}</pre>
          <p>
            Kursi belum dipesan. Kirim pesan di WhatsApp dan tunggu konfirmasi
            admin.
          </p>
          <div className="actions">
            <button className="outline" onClick={() => R(false)}>
              Ubah
            </button>
            <button disabled={busy} onClick={send}>
              <MessageCircle />
              Buka WhatsApp
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            R(true);
          }}
        >
          <label>
            Nama pemesan
            <input
              autoComplete="name"
              required
              maxLength="100"
              pattern=".*[^ ].*"
              value={nama}
              onChange={(e) => N(e.target.value)}
            />
          </label>
          <label>
            Jumlah jamaah
            <input
              type="number"
              required
              min="1"
              max={quota(p)}
              value={jumlah || ""}
              onChange={(e) => J(Number(e.target.value))}
            />
          </label>
          <p>Estimasi total • {money(jumlah * p.harga)}</p>
          <button>
            Tinjau pesan <ChevronRight />
          </button>
        </form>
      )}
      {err && <p role="alert">{err}</p>}
    </Modal>
  );
}
function Login({ register, set, demo }) {
  const [err, E] = useState(""),
    [busy, B] = useState(false);
  async function submit(e) {
    e.preventDefault();
    B(true);
    try {
      const r = await api(
        register ? "register" : "login",
        new FormData(e.target),
      );
      if (register) {
        alert("Akun berhasil dibuat. Silakan masuk.");
        go("login");
      } else {
        set(r);
        go("portal");
      }
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <main className="cream section">
      <form className="box login" onSubmit={submit}>
        <div className="eyebrow">AFA Tour</div>
        <h2>{register ? "Buat akun jamaah" : "Masuk ke akun"}</h2>
        {demo && !register && (
          <small>
            Mode demo · Lihat akun dan kata sandi di{" "}
            <b>.afa-local/akun-demo.txt</b> dalam folder proyek.
          </small>
        )}
        <label>
          Nama pengguna
          <input
            name="username"
            autoComplete="username"
            required
            minLength={3}
          />
        </label>
        {register && (
          <label>
            Email
            <input name="email" required type="email" />
          </label>
        )}
        <Password create={register} />
        {register && (
          <>
            <small>Gunakan minimal 12 karakter.</small>
            <Password
              create
              name="password_confirmation"
              label="Ulangi kata sandi"
            />
          </>
        )}
        {err && <p role="alert">{err}</p>}
        <button disabled={busy}>
          {busy ? "Memproses…" : register ? "Buat akun" : "Masuk"}
        </button>
        <a className="link" href={register ? "#login" : "#daftar"}>
          {register ? "Sudah punya akun? Masuk" : "Daftar akun jamaah"}
        </a>
      </form>
    </main>
  );
}
