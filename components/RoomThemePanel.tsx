"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { Session } from "@/lib/types";

export type RoomTheme = { header?: string; chatBg?: string; pattern?: string };

const HEADER_COLORS = ["#61A9DB", "#CA6D9C", "#7E57C2", "#2E7D32", "#EF6C00", "#37474F", "#C62828", "#00838F"];
const BG_COLORS = ["#ffffff", "#EAF3FA", "#FFF7E6", "#F3E5F5", "#E8F5E9", "#FCE4EC", "#263238", "#111111"];
const PATTERNS: { key: string; cls: string }[] = [
  { key: "none", cls: "" },
  { key: "dots", cls: "ac-pat-dots" },
  { key: "grid", cls: "ac-pat-grid" },
  { key: "stars", cls: "ac-pat-stars" },
  { key: "hearts", cls: "ac-pat-hearts" },
];

// لوحة الماستر: ألوان الغرفة + النسج + رسالة الترحيب المثبتة
export default function RoomThemePanel({
  session,
  roomId,
  onClose,
  onSaved,
}: {
  session: Session;
  roomId: string;
  onClose: () => void;
  onSaved: (t: RoomTheme, welcome: string) => void;
}) {
  const supabase = createClient();
  const [theme, setTheme] = useState<RoomTheme>({ header: "#61A9DB", chatBg: "#ffffff", pattern: "none" });
  const [welcome, setWelcome] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    supabase
      .rpc("room_theme_get", { p_room: roomId })
      .then(({ data }) => {
        const d = (data ?? {}) as { theme?: RoomTheme; welcome?: string | null };
        const th = d.theme ?? {};
        setTheme({
          header: th.header ?? "#61A9DB",
          chatBg: th.chatBg ?? "#ffffff",
          pattern: th.pattern ?? "none",
        });
        setWelcome(d.welcome ?? "");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const save = async () => {
    setBusy(true);
    setMsg("");
    const { error } = await supabase.rpc("room_theme_set", {
      p_token: session.token,
      p_theme: theme,
      p_welcome: welcome,
    });
    setBusy(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    onSaved(theme, welcome);
    setMsg("تم الحفظ");
  };

  return (
    <div className="absolute inset-0 z-40 overflow-y-auto bg-[#F2F2F2]">
      <header className="ac-header">
        <button
          onClick={onClose}
          aria-label="رجوع"
          className="absolute text-3xl leading-none"
          style={{ insetInlineStart: 10, top: "50%", transform: "translateY(-50%)" }}
        >
          ‹
        </button>
        <h1 className="ac-title">تصميم الغرفة</h1>
      </header>

      <div className="ac-sec-label">لون الهيدر</div>
      <div className="ac-card p-3">
        <div className="flex flex-wrap gap-2">
          {HEADER_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setTheme((t) => ({ ...t, header: c }))}
              aria-label={c}
              className={`ac-swatch ${theme.header === c ? "on" : ""}`}
              style={{ background: c }}
            />
          ))}
          <label className="ac-swatch" style={{ background: theme.header, overflow: "hidden" }}>
            <input
              type="color"
              value={theme.header ?? "#61A9DB"}
              onChange={(e) => setTheme((t) => ({ ...t, header: e.target.value }))}
              style={{ opacity: 0, width: "100%", height: "100%", cursor: "pointer" }}
            />
          </label>
        </div>
      </div>

      <div className="ac-sec-label">خلفية الرسايل</div>
      <div className="ac-card p-3">
        <div className="flex flex-wrap gap-2">
          {BG_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setTheme((t) => ({ ...t, chatBg: c }))}
              aria-label={c}
              className={`ac-swatch ${theme.chatBg === c ? "on" : ""}`}
              style={{ background: c }}
            />
          ))}
          <label className="ac-swatch" style={{ background: theme.chatBg, overflow: "hidden" }}>
            <input
              type="color"
              value={theme.chatBg ?? "#ffffff"}
              onChange={(e) => setTheme((t) => ({ ...t, chatBg: e.target.value }))}
              style={{ opacity: 0, width: "100%", height: "100%", cursor: "pointer" }}
            />
          </label>
        </div>
      </div>

      <div className="ac-sec-label">النسج / الخلفية</div>
      <div className="ac-card p-3">
        <div className="flex flex-wrap gap-2">
          {PATTERNS.map((p) => (
            <button
              key={p.key}
              onClick={() => setTheme((t) => ({ ...t, pattern: p.key }))}
              aria-label={p.key}
              className={`ac-theme-tile ${p.cls} ${theme.pattern === p.key ? "on" : ""}`}
              style={{ background: theme.chatBg }}
            >
              {p.key === "none" ? "—" : ""}
            </button>
          ))}
        </div>
      </div>

      <div className="ac-sec-label">رسالة الترحيب المثبتة</div>
      <div className="ac-card p-3">
        <textarea
          value={welcome}
          onChange={(e) => setWelcome(e.target.value)}
          rows={4}
          placeholder="أهلاً بضيوف الغرفة…"
          className="w-full resize-none rounded border border-gray-300 p-2 text-base font-bold outline-none"
        />
      </div>

      {msg && <p className="py-2 text-center text-sm font-bold text-green-700">{msg}</p>}

      <div className="ac-save-bar">
        <button className="ac-btn" onClick={onClose}>
          الغاء
        </button>
        <button className="ac-btn primary" onClick={save} disabled={busy}>
          {busy ? "..." : "حفظ"}
        </button>
      </div>
      <div style={{ height: 80 }} />
    </div>
  );
}
