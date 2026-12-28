import type { Metadata, Viewport } from "next";
import "./globals.css";
import BottomNav from "@/components/BottomNav";
import Shell from "@/components/Shell";
import LangProvider from "@/components/LangProvider";
import { getLang } from "@/lib/lang-server";
import { dirOf } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "عرب شات - دردشة صوتية وكتابية",
  description: "تطبيق دردشة صوتية وكتابية بنظام الغرف",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#CA6D9C",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getLang();
  return (
    <html lang={lang} dir={dirOf(lang)} suppressHydrationWarning>
      <body className="antialiased">
        <LangProvider initial={lang}>
          <Shell>
            {children}
            <BottomNav />
          </Shell>
        </LangProvider>
      </body>
    </html>
  );
}
