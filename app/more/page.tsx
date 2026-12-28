"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import { useI18n } from "@/components/LangProvider";
import { LANGS, type Lang } from "@/lib/i18n";
import { clearAll } from "@/lib/storage";
import { setSoundsOn, soundsOn } from "@/lib/sounds";

export default function MorePage() {
  const { t, lang, setLang } = useI18n();
  const [done, setDone] = useState(false);
  const [sound, setSound] = useState(true);

  useEffect(() => setSound(soundsOn()), []);

  return (
    <main className="ac-page ac-page-pad-nav">
      <AppHeader title={t("more")} />

      <div className="ac-set-sec">{t("chooseLang")}</div>
      {LANGS.map((l) => (
        <button
          key={l.code}
          onClick={() => setLang(l.code as Lang)}
          className={`ac-set-row ${lang === l.code ? "on" : ""}`}
          style={{ width: "100%" }}
        >
          <span className="ac-lang-code">{l.short}</span>
          <span className="ac-set-label">{l.label}</span>
          <span className="ac-set-chk">✓</span>
        </button>
      ))}
      <div className="ac-set-sec">{t("langSaved")}</div>

      <div className="ac-set-sec mt-3">{t("settings")}</div>
      <Link href="/settings" className="ac-set-row" style={{ width: "100%" }}>
        <span className="ac-set-label">{t("settings")}</span>
        <span className="ac-set-chk" style={{ opacity: 1, color: "#B9B9B9" }}>‹</span>
      </Link>
      <button
        className="ac-set-row"
        style={{ width: "100%" }}
        onClick={() => {
          const next = !sound;
          setSound(next);
          setSoundsOn(next);
        }}
      >
        <span className="ac-set-label">
          {t("sounds")}
          <span className="block text-xs font-bold text-gray-400">{t("soundsHint")}</span>
        </span>
        <span
          className="ac-set-chk"
          style={{ opacity: 1, color: sound ? "#2E9E5B" : "#B9B9B9" }}
        >
          {sound ? "✓" : "—"}
        </span>
      </button>

      <Link href="/categories" className="ac-set-row" style={{ width: "100%" }}>
        <span className="ac-set-label">{t("categories")}</span>
        <span className="ac-set-chk" style={{ opacity: 1, color: "#B9B9B9" }}>‹</span>
      </Link>

      <div className="ac-set-sec mt-3">{t("about")}</div>
      <div className="bg-white px-4 py-3 text-sm font-bold leading-relaxed text-gray-600">
        {t("aboutText")}
      </div>

      <div className="mt-3">
        <button
          onClick={() => {
            clearAll();
            setDone(true);
          }}
          className="ac-set-row w-full text-red-600"
          style={{ color: "#C00000" }}
        >
          <span className="ac-set-label" style={{ color: "#C00000" }}>{t("clearData")}</span>
        </button>
        {done && <p className="py-2 text-center text-sm font-bold text-green-600">{t("cleared")}</p>}
      </div>

      <p className="py-6 text-center text-sm text-gray-400">{t("version")}</p>
    </main>
  );
}
