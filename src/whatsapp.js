export function buatPesan({ nama, paket, tanggal, jumlah }) {
  if (
    ![nama, paket, tanggal].every(
      (s) => typeof s === "string" && s.trim() && !/[\r\n]/.test(s),
    ) ||
    !Number.isSafeInteger(jumlah) ||
    jumlah < 1
  )
    throw new Error("Lengkapi data booking terlebih dahulu.");
  return [
    "Assalamu’alaikum, Admin AFA Tour.",
    "Saya " +
      nama.trim() +
      ", ingin mengajukan booking untuk perjalanan berikut.",
    "",
    "Paket: " + paket.trim(),
    "Keberangkatan: " + tanggal.trim(),
    "Jumlah jamaah: " + jumlah + " orang",
    "",
    "Apakah kuotanya masih tersedia? Mohon informasi biaya terbaru, persyaratan, dan langkah pendaftarannya. Terima kasih.",
  ].join("\n");
}

export function tautanWA(nomor, data) {
  const tujuan = String(nomor)
    .replace(/[ +()-]/g, "")
    .replace(/^0/, "62");
  if (!/^628\d{7,12}$/.test(tujuan))
    throw new Error("Nomor WhatsApp admin belum valid.");
  return (
    "https://wa.me/" + tujuan + "?text=" + encodeURIComponent(buatPesan(data))
  );
}
