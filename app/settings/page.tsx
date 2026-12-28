"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/LangProvider";
import { LANGS, type Lang } from "@/lib/i18n";
import { DEFAULT_SETTINGS, loadSettings, saveSettings, textSizeOf, type MsgSettings, type PmPolicy } from "@/lib/user-settings";
import { setSoundsOn, soundsOn } from "@/lib/sounds";

export default function SettingsPage() {
  const { t, lang, setLang } = useI18n();
  const [s, setS] = useState<MsgSettings>(DEFAULT_SETTINGS);
  const [sound, setSound] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setS(loadSettings());
    setSound(soundsOn());
  }, []);

  const set = <K extends keyof MsgSettings>(k: K, v: MsgSettings[K]) => {
    setS((cur) => ({ ...cur, [k]: v }));
    setSaved(false);
  };

  const pmOptions: { key: PmPolicy; label: string }[] = [
    { key: "none", label: "رفض جميع الرسائل الخاصة" },
    { key: "members", label: "قبول فقط من الاعضاء والمسجلين" },
    { key: "all", label: "قبول جميع الرسائل الخاصة" },
  ];

  return (
    <main className="ac-page" style={{ background: "#F2F2F2", paddingBottom: 90 }}>
      <header className="ac-header">
        <Link
          href="/more"
          aria-label={t("back")}
          className="absolute text-3xl leading-none"
          style={{ insetInlineStart: 10, top: "50%", transform: "translateY(-50%)" }}
        >
          ‹
        </Link>
        <h1 className="ac-title">{t("settings")}</h1>
      </header>

      <div className="ac-sec-label">الخط</div>
      <div className="ac-card">
        <div style={{ position: "relative", padding: "clamp(6px,2.6vw,12px) 0 clamp(2px,1vw,4px)" }}>
          <div
            className="ac-preview"
            style={{ color: s.color, fontWeight: s.bold ? 800 : 500, fontSize: `${textSizeOf(s.size)}rem` }}
          >
            Test Message
          </div>
          <label
            className="ac-color-dot"
            style={{ position: "absolute", insetInlineEnd: "clamp(8px,3vw,14px)", top: "clamp(4px,1.6vw,8px)", overflow: "hidden" }}
          >
            <input
              type="color"
              value={s.color}
              onChange={(e) => set("color", e.target.value)}
              style={{ opacity: 0, width: "100%", height: "100%", cursor: "pointer" }}
            />
          </label>
        </div>

        <div className="ac-card-row">
          <button
            type="button"
            className={`ac-switch ${s.bold ? "on" : ""}`}
            onClick={() => set("bold", !s.bold)}
            aria-label="bold"
          />
          <span className="ac-card-label" style={{ textAlign: "start" }}>عريض</span>
        </div>

        <div className="ac-card-row" style={{ gap: "clamp(4px,2vw,10px)" }}>
          <span style={{ fontSize: "clamp(11px,3.8vw,16px)", fontWeight: 700, color: "#333" }}>صغير</span>
          <input
            type="range"
            min={0}
            max={100}
            value={s.size}
            onChange={(e) => set("size", Number(e.target.value))}
            className="ac-range"
            style={{ flex: "1 1 auto" }}
          />
          <span style={{ fontSize: "clamp(11px,3.8vw,16px)", fontWeight: 700, color: "#333" }}>كبير</span>
        </div>
      </div>

      <div className="ac-sec-label">الرسائل الخاصة</div>
      <div className="ac-card">
        {pmOptions.map((o) => (
          <button key={o.key} className="ac-card-row" onClick={() => set("pm", o.key)} style={{ width: "100%" }}>
            <span className={`ac-radio ${s.pm === o.key ? "on" : ""}`} />
            <span className="ac-card-label" style={{ textAlign: "start" }}>{o.label}</span>
          </button>
        ))}
      </div>

      <div className="ac-sec-label">عام</div>
      <div className="ac-card">
        <div className="ac-card-row">
          <span className="ac-card-label" style={{ textAlign: "start" }}>
            تحويل الحالة لـ هاتف اثناء المكالمات الهاتفية
          </span>
          <button
            type="button"
            className={`ac-switch ${s.phoneStatus ? "on" : ""}`}
            onClick={() => set("phoneStatus", !s.phoneStatus)}
            aria-label="phone status"
          />
        </div>
        <div className="ac-card-row">
          <span className="ac-card-label" style={{ textAlign: "start" }}>
            عند وجود مكالمه هاتفية اسحب مني المايك
          </span>
          <button
            type="button"
            className={`ac-switch ${s.phoneDropMic ? "on" : ""}`}
            onClick={() => set("phoneDropMic", !s.phoneDropMic)}
            aria-label="phone drop mic"
          />
        </div>
      </div>

      <div className="ac-sec-label">تصميم النص</div>
      <div className="ac-card">
        <div className="ac-card-row">
          <span className="ac-card-label" style={{ textAlign: "start" }}>
            استخدام تصميم النص القديم
          </span>
          <button
            type="button"
            className={`ac-switch ${s.oldText ? "on" : ""}`}
            onClick={() => set("oldText", !s.oldText)}
            aria-label="old text design"
          />
        </div>
      </div>

      <div className="ac-sec-label">الإشعارات</div>
      <div className="ac-card">
        <div className="ac-card-row">
          <span className="ac-card-label" style={{ textAlign: "start" }}>
            الغاء التنبيهات الصوتية
          </span>
          <button
            type="button"
            className={`ac-switch ${s.notifSound ? "on" : ""}`}
            onClick={() => set("notifSound", !s.notifSound)}
            aria-label="notif sound"
          />
        </div>
        <div className="ac-card-row">
          <span className="ac-card-label" style={{ textAlign: "start" }}>
            الغاء التنبيهات الصوتية أثناء المحدث
          </span>
          <button
            type="button"
            className={`ac-switch ${s.notifWhileMuted ? "on" : ""}`}
            onClick={() => set("notifWhileMuted", !s.notifWhileMuted)}
            aria-label="notif while muted"
          />
        </div>
      </div>

      <div className="ac-sec-label">{t("language")}</div>
      <div className="ac-card">
        {LANGS.map((l) => (
          <button
            key={l.code}
            className="ac-card-row"
            onClick={() => setLang(l.code as Lang)}
            style={{ width: "100%", background: lang === l.code ? "#F3FBF6" : undefined }}
          >
            <span className="ac-lang-code">{l.short}</span>
            <span className="ac-card-label" style={{ textAlign: "start" }}>{l.label}</span>
            <span className="ac-set-chk" style={{ opacity: lang === l.code ? 1 : 0 }}>✓</span>
          </button>
        ))}
      </div>

      <div className="ac-sec-label">{t("sounds")}</div>
      <div className="ac-card">
        <div className="ac-card-row">
          <span className="ac-card-label" style={{ textAlign: "start" }}>
            {t("sounds")}
            <span className="block text-xs font-bold text-gray-400">{t("soundsHint")}</span>
          </span>
          <button
            type="button"
            className={`ac-switch ${sound ? "on" : ""}`}
            onClick={() => {
              const next = !sound;
              setSound(next);
              setSoundsOn(next);
            }}
            aria-label={t("sounds")}
          />
        </div>
      </div>

      <div className="ac-save-bar">
        <button
          className="ac-btn"
          onClick={() => {
            setS(loadSettings());
            setSaved(false);
          }}
        >
          الغاء
        </button>
        <button
          className="ac-btn primary"
          onClick={() => {
            saveSettings(s);
            setSaved(true);
          }}
        >
          حفظ
        </button>
      </div>
      {saved && (
        <div className="fixed inset-x-0 bottom-24 z-30 mx-auto w-fit rounded bg-black/75 px-3 py-1 text-sm font-bold text-white">
          {t("cleared")}
        </div>
      )}
    </main>
  );
}
