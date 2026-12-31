import React, { useState, useEffect } from "react";
import { api, Modal, date, money } from "./ui";
export default function Complete({ entry, close, done }) {
  const [step, S] = useState(0),
    [kontak, C] = useState(entry.kontak),
    [alamat, A] = useState(""),
    [jenis, J] = useState("ktp"),
    [file, F] = useState(null),
    [busy, B] = useState(false),
    [err, E] = useState(""),
    [link, L] = useState("");
  useEffect(() => {
    if (file) {
      const u = URL.createObjectURL(file);
      L(u);
      return () => URL.revokeObjectURL(u);
    }
    L("");
  }, [file]);
  async function submit(e) {
    e.preventDefault();
    E("");
    if (step === 2 && (!file || file.size > 4194304)) {
      E("Pilih berkas berukuran maksimal 4 MB.");
      return;
    }
    if (step < 3) {
      S(step + 1);
      return;
    }
    const data = new FormData();
    for (const [k, v] of Object.entries({
      pendaftaran_id: entry.id,
      kontak,
      alamat,
      jenis,
      file,
    }))
      data.append(k, v);
    B(true);
    try {
      await api("data/dokumen", data);
      S(4);
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <Modal
      name="Lengkapi pendaftaran"
      close={() => !busy && (step === 4 ? done() : close())}
    >
      <progress max={5} value={step + 1} aria-label="Kemajuan pendaftaran" />
      <p>
        {step + 1} dari 5 ·{" "}
        {
          [
            "Paket pilihan",
            "Data diri",
            "Dokumen",
            "Tinjau data",
            "Konfirmasi",
          ][step]
        }
      </p>
      {step === 4 ? (
        <>
          <h3>Data dan dokumen terkirim</h3>
          <p>Admin akan memeriksa berkas. Lihat hasilnya di Dokumen Saya.</p>
          <button onClick={done}>Selesai</button>
        </>
      ) : (
        <form onSubmit={submit}>
          {step === 0 && (
            <>
              <h3>{entry.paket}</h3>
              <p>
                {entry.nomor} · {date(entry.berangkat)} · {money(entry.nilai)}
              </p>
              Hubungi admin jika paket yang tercatat berbeda dari hasil
              konsultasi.
            </>
          )}
          {step === 1 && (
            <>
              <b>{entry.nama}</b>
              <label>
                Kontak
                <input
                  required
                  maxLength={40}
                  value={kontak}
                  onChange={(e) => C(e.target.value)}
                />
              </label>
              <label>
                Alamat (opsional)
                <textarea
                  maxLength={500}
                  placeholder="Kosongkan jika tidak berubah"
                  value={alamat}
                  onChange={(e) => A(e.target.value)}
                />
              </label>
            </>
          )}
          {step === 2 && (
            <>
              <label>
                Jenis dokumen
                <select value={jenis} onChange={(e) => J(e.target.value)}>
                  {["ktp", "kk", "paspor", "vaksin", "perjalanan"].map((s) => (
                    <option key={s} value={s}>
                      {s.toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Pilih berkas PDF, JPG, atau PNG
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => F(e.target.files[0])}
                />
              </label>
            </>
          )}
          {step === 3 && (
            <>
              <h3>{entry.paket}</h3>
              <p>
                {entry.nama} · {kontak}
                <br />
                {alamat}
                <br />
                {jenis.toUpperCase()}
              </p>
            </>
          )}
          {step >= 2 && file && (
            <a className="link" href={link} target="_blank" rel="noreferrer">
              Pratinjau • {file.name}
            </a>
          )}
          {err && <div role="alert">{err}</div>}
          <div className="actions">
            {step > 0 && (
              <button
                type="button"
                className="outline"
                disabled={busy}
                onClick={() => {
                  E("");
                  S(step - 1);
                }}
              >
                Kembali
              </button>
            )}
            <button disabled={busy}>
              {busy
                ? "Mengirim…"
                : step === 3
                  ? "Konfirmasi dan kirim"
                  : "Lanjut"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
