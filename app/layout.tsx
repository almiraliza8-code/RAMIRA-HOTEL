
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import "../styled-system/styles.css";
import Providers from "./providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RAMIRA | Pengalaman Menginap yang Lebih Personal",
  description:
    "Temukan pilihan kamar, cek ketersediaan berdasarkan tanggal, dan rencanakan pengalaman menginap Anda bersama RAMIRA.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={geistSans.variable}
      data-scroll-behavior="smooth"
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
