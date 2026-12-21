import type { Metadata, Viewport } from "next";
import { Noto_Sans_Arabic, Lalezar } from "next/font/google";
import "./globals.css";
import BottomNav from "@/components/BottomNav";
import Shell from "@/components/Shell";

const cairo = Noto_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

const logo = Lalezar({
  subsets: ["arabic"],
  weight: "400",
  variable: "--font-logo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "عرب شات - دردشة صوتية وكتابية",
  description: "تطبيق دردشة صوتية وكتابية بنظام الغرف",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#C86D98",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${cairo.variable} ${logo.variable} font-sans antialiased`}>
        <Shell>
          {children}
          <BottomNav />
        </Shell>
      </body>
    </html>
  );
}
