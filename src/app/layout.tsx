import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import ScrollRestoration from "@/components/ScrollRestoration";
export const metadata: Metadata = {
  title: "NovelKu — Every Story Has a Place",
  description: "Temukan cerita baru, baca dengan nyaman, dan simpan perjalanan membaca di NovelKu."
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="id"><body><ScrollRestoration/><Navbar/>{children}</body></html>;
}
