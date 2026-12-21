"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const icons = {
  home: (
    <path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3L12 3z" fill="currentColor" />
  ),
  heart: (
    <path
      d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"
      fill="currentColor"
    />
  ),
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

const items = [
  { href: "/", label: "الغرف", icon: icons.home, match: (p: string) => p === "/" || p.startsWith("/category") },
  { href: "/favorites", label: "المفضلة", icon: icons.heart, match: (p: string) => p.startsWith("/favorites") },
  { href: "/search", label: "بحث", icon: icons.search, match: (p: string) => p.startsWith("/search") },
  { href: "/more", label: "المزيد", icon: icons.more, match: (p: string) => p.startsWith("/more") },
];

export default function BottomNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/room/") || pathname.startsWith("/owner") || pathname.startsWith("/preview")) return null;

  return (
    <nav className="fixed bottom-0 left-1/2 z-30 flex h-14 w-full max-w-md -translate-x-1/2 bg-[#C86D98] text-white">
      {items.map((it) => {
        const active = it.match(pathname);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 text-[13px] font-bold ${
              active ? "opacity-100" : "opacity-55"
            }`}
          >
            <svg viewBox="0 0 24 24" className={`h-[22px] w-[22px] ${active ? "" : "opacity-90"}`}>
              {it.icon}
            </svg>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
