"use client";

// يمنع الخروج من التطبيق بزر الرجوع، ويقفل البانلات المفتوحة الأول.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { runBack } from "@/lib/back";

export default function BackGuard() {
  const router = useRouter();

  useEffect(() => {
    let alive = true;
    const push = () => {
      try {
        window.history.pushState({ __acGuard: Date.now() }, "");
      } catch {
        /* تجاهل */
      }
    };
    push();

    const onPop = () => {
      if (!alive) return;
      // فيه بانل/شيت مفتوح؟ اقفله وفضل في نفس الشاشة
      if (runBack()) {
        push();
        return;
      }
      // وصلنا لأول الصفحة (مفيش حاجة قبلها) → مفيش خروج، فضّل واقف
      const st = window.history.state as { __acGuard?: number } | null;
      if (!st || !st.__acGuard) push();
      router.refresh?.();
    };

    window.addEventListener("popstate", onPop);
    return () => {
      alive = false;
      window.removeEventListener("popstate", onPop);
    };
  }, [router]);

  return null;
}
