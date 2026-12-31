import React, { useState, useRef } from "react";
import { schemas, labels } from "./modules";
import { Modal, Password, api, title } from "./ui";
export default function Editor({ edit, role, d, close, done, describe }) {
  const { type, row = {}, doc } = edit;
  const [err, E] = useState(""),
    [busy, B] = useState(false),
    [review, R] = useState(null),
    [preview, P] = useState(""),
    ref = useRef();
  const fields =
    type === "pendaftaran" && row.id
      ? {
          status:
            role === "staf"
              ? ["menunggu", "revisi"]
              : ["menunggu", "revisi", "disetujui", "selesai", "batal"],
        }
      : schemas[type];
  function list(k) {
    const src = k.slice(0, -3);
    return d[src].filter((x) =>
      src === "akun"
        ? d.peran.find((p) => p.id === x.peran_id)?.kode === "jamaah"
        : src === "pendaftaran"
          ? type === "pembayaran"
            ? x.status === "disetujui"
            : type === "dokumen"
              ? ["menunggu", "revisi"].includes(x.status)
              : !["selesai", "batal"].includes(x.status)
          : true,
    );
  }
  async function save(e) {
    e.preventDefault();
    E("");
    const data = new FormData(ref.current);
    if (doc) data.append("dokumen_id", doc.id);
    if (!review) {
      R([...data].filter(([, v]) => v));
      return;
    }
    B(true);
    try {
      await api(
        "data/" +
          (type === "validasi" ? "pembayaran" : type) +
          (row.id ? "/" + row.id : ""),
        data,
      );
      done();
    } catch (e) {
      E(e.message);
      R(null);
    } finally {
      B(false);
    }
  }
  return (
    <Modal
      name={
        type === "validasi"
          ? "Validasi pembayaran"
          : type === "verifikasi"
            ? "Verifikasi dokumen"
            : (row.id ? "Ubah " : "Tambah ") + type.replaceAll("_", " ")
      }
      close={() => !busy && close()}
    >
      <form ref={ref} onSubmit={save}>
        <div className="stack" hidden={!!review}>
          {Object.entries(fields).map(([k, v]) => {
            const optional =
              ["akun_id", "deskripsi", "alamat", "catatan", "alasan"].includes(
                k,
              ) ||
              k.endsWith("_pada") ||
              (row.id && ["nik", "password"].includes(k));
            const label =
              (labels[k] || title(k)) + (optional ? " (opsional)" : "");
            const attrs = {
              name: k,
              required: !optional,
              defaultValue:
                v === "date" ? row[k]?.slice(0, 10) : (row[k] ?? ""),
            };
            if (v === "password")
              return (
                <Password
                  label={label + " · min. 12 karakter"}
                  required={!optional}
                  create
                  key={k}
                />
              );
            return (
              <label key={k}>
                {label}
                {v === "ref" ? (
                  <select {...attrs}>
                    <option value="">Pilih…</option>
                    {list(k).map((x) => (
                      <option key={x.id} value={x.id}>
                        {describe(k, x.id)}
                      </option>
                    ))}
                  </select>
                ) : Array.isArray(v) ? (
                  <select {...attrs}>
                    {v.map((o) => (
                      <option key={o} value={o}>
                        {title(o)}
                      </option>
                    ))}
                  </select>
                ) : v === "area" ? (
                  <textarea {...attrs} />
                ) : v === "file" ? (
                  <input
                    type="file"
                    required
                    name={k}
                    accept=".pdf,.jpg,.png,.jpeg"
                    onChange={(e) => {
                      let file = e.target.files[0];
                      if (preview) URL.revokeObjectURL(preview);
                      P(file ? URL.createObjectURL(file) : "");
                      e.target.setCustomValidity(
                        file?.size > 4194304 ? "Berkas melebihi 4 MB." : "",
                      );
                    }}
                  />
                ) : (
                  <input
                    {...attrs}
                    type={v}
                    min={v === "number" ? 1 : undefined}
                    pattern={k === "nik" ? "[0-9]{16}" : undefined}
                    placeholder={k === "nik" ? "16 digit" : undefined}
                  />
                )}
                {["alasan", "catatan"].includes(k) && (
                  <small>Wajib untuk penolakan atau revisi.</small>
                )}
              </label>
            );
          })}
        </div>
        {preview && (
          <a className="link" href={preview} target="_blank" rel="noreferrer">
            Pratinjau berkas
          </a>
        )}
        {review && (
          <>
            <h3>Tinjau data</h3>
            {review.map(([k, v]) => (
              <div key={k}>
                {labels[k] || title(k)} ·{" "}
                <b>
                  {v.name ||
                    (["password", "nik"].includes(k)
                      ? "••••••"
                      : describe(k, v))}
                </b>
              </div>
            ))}
            <button
              type="button"
              className="outline"
              disabled={busy}
              onClick={() => R(null)}
            >
              Kembali
            </button>
          </>
        )}
        {err && <div role="alert">{err}</div>}
        <button disabled={busy}>
          {busy
            ? "Menyimpan…"
            : review
              ? "Konfirmasi dan simpan"
              : "Tinjau data"}
        </button>
        {busy && <progress aria-label="Mengirim data" />}
      </form>
    </Modal>
  );
}
