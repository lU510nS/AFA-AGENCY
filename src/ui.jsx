import React, { useRef, useEffect, useState } from "react";
import { X, Eye, EyeOff } from "lucide-react";
export const date = (s) =>
  s
    ? new Date(s.slice(0, 10) + "T00:00").toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";
export const money = (n) => "Rp" + Number(n).toLocaleString("id-ID");
export const title = (s) =>
  s.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
export function Logo() {
  return (
    <a className="logo" href="#home">
      <svg width="40" height="44" viewBox="0 0 40 44" aria-hidden="true">
        <path
          fill="currentColor"
          d="M2 40V20Q2 11 20 1Q38 11 38 20V40H30V21Q30 15 20 9Q10 15 10 21V40Z"
        />
        <path fill="#C5A059" d="M13 40V23Q13 18 20 14Q27 18 27 23V40L20 32Z" />
      </svg>
      AFA<span>Tour</span>
    </a>
  );
}
export function Modal({ children, name, close }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={name} onCancel={close}>
      <div className="row">
        <h2>{name}</h2>
        <button className="icon" aria-label="Tutup" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Password({
  label = "Kata sandi",
  name = "password",
  required = true,
  create = false,
}) {
  const [show, set] = useState(false);
  return (
    <label>
      {label}
      <span className="pass">
        <input
          required={required}
          name={name}
          type={show ? "text" : "password"}
          minLength={create ? 12 : 1}
          autoComplete={create ? "new-password" : "current-password"}
        />
        <button
          aria-label={show ? "Sembunyikan" : "Tampilkan kata sandi"}
          className="icon"
          type="button"
          onClick={() => set(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </button>
      </span>
    </label>
  );
}
export async function api(path, body) {
  let res;
  const headers = {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  };
  if (body) headers["X-CSRF-TOKEN"] = api.csrf;
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }
  try {
    res = await fetch("/api/v1/" + path, {
      method: body ? "POST" : "GET",
      headers,
      body,
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw Error("Koneksi terputus. Periksa jaringan dan coba lagi.");
  }
  const data = await res.json().catch(() => null);
  if (res.status === 419 || (res.status === 401 && path !== "login")) {
    window.dispatchEvent(new Event("expired"));
    throw Error("Sesi berakhir. Masuk kembali.");
  }
  if (!res.ok || !data)
    throw Error(
      {
        403: "Anda tidak memiliki akses.",
        404: "Data tidak ditemukan.",
        413: "Berkas terlalu besar.",
        429: "Terlalu banyak percobaan. Tunggu satu menit.",
      }[res.status] ||
        (res.status >= 500
          ? "Server belum dapat memproses permintaan."
          : data?.message || "Permintaan gagal."),
    );
  if (data.csrf) api.csrf = data.csrf;
  return data;
}
