"use client";

import { usePathname } from "next/navigation";

// إطار التطبيق: عرض الموبايل لكل الصفحات، وأوسع للوحة الإدارة
export default function Shell({ children }: { children: React.ReactNode }) {
  const wide = usePathname().startsWith("/owner");
  return (
    <div
      className={`relative mx-auto min-h-screen w-full bg-white shadow-xl ${
        wide ? "max-w-3xl" : "max-w-md"
      }`}
    >
      {children}
    </div>
  );
}
