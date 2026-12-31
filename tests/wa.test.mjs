import test from "node:test";
import assert from "node:assert/strict";
import { buatPesan, tautanWA } from "../src/whatsapp.js";
const data = {
  nama: "Ayu & Ali",
  paket: "Umrah Plus + Thaif",
  tanggal: "12 Maret 2027",
  jumlah: 2,
};
test("nomor tujuan dan isi chat", () => {
  const url = new URL(tautanWA("081219233193", data));
  assert.equal(url.origin + url.pathname, "https://wa.me/6281219233193");
  assert.equal(url.searchParams.get("text"), buatPesan(data));
  assert.match(buatPesan(data), /Jumlah jamaah: 2 orang/);
});
test("tolak nomor dan jumlah tidak valid", () => {
  assert.throws(() => tautanWA("", data));
  assert.throws(() => buatPesan({ ...data, jumlah: 0 }));
});
