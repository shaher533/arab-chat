"use client";

import { usePathname } from "next/navigation";
import BackGuard from "./BackGuard";

// إطار التطبيق: عرض الموبايل لكل الصفحات، وأوسع للوحة الإدارة
export default function Shell({ children }: { children: React.ReactNode }) {
  const wide = usePathname().startsWith("/owner");
  return (
    <div className={wide ? "ac-shell !max-w-3xl" : "ac-shell"}>
      <BackGuard />
      {children}
    </div>
  );
}
