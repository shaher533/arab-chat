"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "./LangProvider";

const icons = {
  home: <path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3L12 3z" fill="currentColor" />,
  heart: <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill="currentColor" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path d="m15 15 6 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="2" fill="currentColor" />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <circle cx="19" cy="12" r="2" fill="currentColor" />
    </>
  ),
};

export default function BottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  if (pathname.startsWith("/room/") || pathname.startsWith("/owner") || pathname.startsWith("/preview")) return null;

  const items = [
    { href: "/", label: t("rooms"), icon: icons.home, match: (p: string) => p === "/" || p.startsWith("/category") || p.startsWith("/featured") },
    { href: "/favorites", label: t("favorites"), icon: icons.heart, match: (p: string) => p.startsWith("/favorites") },
    { href: "/search", label: t("search"), icon: icons.search, match: (p: string) => p.startsWith("/search") },
    { href: "/more", label: t("more"), icon: icons.more, match: (p: string) => p.startsWith("/more") },
  ];

  return (
    <nav className="ac-tabbar">
      {items.map((it) => {
        const active = it.match(pathname);
        return (
          <Link key={it.href} href={it.href} className={`ac-tab ${active ? "on" : ""}`}>
            <svg viewBox="0 0 24 24">{it.icon}</svg>
            <span className="ac-tab-lbl">{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
