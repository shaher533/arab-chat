"use client";

import { useRouter } from "next/navigation";
import { useI18n } from "./LangProvider";
import { runBack } from "@/lib/back";

export default function AppHeader({ title, backHref }: { title?: string; backHref?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const goBack = () => {
    if (runBack()) return; // فيه بانل/شيت مفتوح → يتقفل الأول
    if (window.history.length > 1) router.back();
    else if (backHref) router.push(backHref);
  };
  return (
    <header className="ac-header">
      {backHref && (
        <button
          onClick={goBack}
          aria-label={t("back")}
          className="absolute top-1/2 px-3 text-3xl leading-none"
          style={{ insetInlineStart: 8, transform: "translateY(-50%)" }}
        >
          ‹
        </button>
      )}
      {title ? (
        <h1 className="ac-title">{title}</h1>
      ) : (
        <div className="ac-logo">
          <span className="lat">ArabChat</span>
          <span className="ar">{t("appName")}</span>
          <span className="dot">.com</span>
        </div>
      )}
    </header>
  );
}
