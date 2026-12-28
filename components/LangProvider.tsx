"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { dirOf, isLang, translate, type Lang } from "@/lib/i18n";
import { getPref, setPref } from "@/lib/storage";

type Ctx = {
  lang: Lang;
  dir: "rtl" | "ltr";
  setLang: (l: Lang) => void;
  t: (k: string, v?: Record<string, string | number>) => string;
};

const LangCtx = createContext<Ctx>({
  lang: "ar",
  dir: "rtl",
  setLang: () => {},
  t: (k) => k,
});

export const useI18n = () => useContext(LangCtx);

const cookie = (l: Lang) => {
  try {
    document.cookie = `ac_lang=${l}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    /* ignore */
  }
};

export default function LangProvider({
  children,
  initial = "ar",
}: {
  children: React.ReactNode;
  initial?: Lang;
}) {
  const [lang, setLangState] = useState<Lang>(initial);
  const router = useRouter();

  // اللغة المحفوظة (pref:lang) — لو مختلفة عن السيرفر نظبّطها
  useEffect(() => {
    const saved = getPref("lang");
    if (isLang(saved) && saved !== initial) {
      setLangState(saved);
      cookie(saved);
      router.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dirOf(lang);
  }, [lang]);

  const setLang = useCallback(
    (l: Lang) => {
      setLangState(l);
      setPref("lang", l);
      cookie(l);
      router.refresh();
    },
    [router]
  );

  const value = useMemo<Ctx>(
    () => ({ lang, dir: dirOf(lang), setLang, t: (k, v) => translate(lang, k, v) }),
    [lang, setLang]
  );

  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}
