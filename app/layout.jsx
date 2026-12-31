import "@fontsource-variable/plus-jakarta-sans";
import "../src/style.css";
import "../src/portal.css";
export const metadata = {
  title: "AFA Tour • Haji & Umrah",
  description:
    "Paket perjalanan Haji dan Umrah, jadwal dan administrasi jamaah AFA Tour.",
};
export default function Layout({ children }) {
  return (
    <html lang="id">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
