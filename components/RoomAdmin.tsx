"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { ROLE_INFO } from "@/lib/constants";
import type { Session } from "@/lib/types";
import AccountsManager, { PINK, PINK_BG, PINK_DARK, type Perms } from "./AccountsManager";
import NotePanel from "./NotePanel";
import CapacityPanel from "./CapacityPanel";

type TabId = "info" | "accounts" | "settings" | "bans" | "exit" | "reports";

type Info = {
  name: string;
  owner: string;
  max_users: number;
  allow_guest_chat: boolean;
  allow_guest_mic: boolean;
  mic_seconds: number;
  limits: Record<string, number>;
  counts: Record<string, number>;
};
type Ban = { id: string; username: string; ip: string | null; banned_by: string; created_at: string };
type LogRow = { kind: string; actor: string | null; target: string | null; details: string | null; created_at: string };

const KIND_LABEL: Record<string, string> = {
  exit: "خروج",
  kick: "طرد",
  ban: "حظر",
  unban: "الغاء حظر",
  mute: "ايقاف",
  unmute: "رفع الايقاف",
  warn: "تحذير",
  clear: "مسح الدردشة",
  public: "رسالة عامة",
  vote: "تصويت",
  accounts: "ادارة",
};

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Cairo" });

export default function RoomAdmin({
  session,
  perms,
  onClose,
}: {
  session: Session;
  perms: Perms;
  onClose: () => void;
}) {
  const supabase = createClient();
  const can = (k: string) => !!perms.perms[k];

  const tabs: { id: TabId; icon: string; title: string; show: boolean }[] = [
    { id: "info", icon: "ℹ", title: "معلومات الغرفة", show: true },
    { id: "accounts", icon: "🔍", title: "إدارة الحسابات", show: can("manage_accounts") },
    {
      id: "settings",
      icon: "⚙",
      title: "اعدادات الغرفة",
      show: can("room_settings") || can("clear_chat") || can("public_msg"),
    },
    { id: "bans", icon: "🚫", title: "المحظورون", show: can("unban") || can("ban") },
    { id: "exit", icon: "⇄", title: "سجل الخروج", show: can("exit_log") },
    { id: "reports", icon: "☰", title: "تقارير المشرفين", show: can("sup_reports") },
  ];
  const visible = tabs.filter((t) => t.show);
  const [tab, setTab] = useState<TabId>("info");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [info, setInfo] = useState<Info | null>(null);
  const [bans, setBans] = useState<Ban[]>([]);
  const [rows, setRows] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [micSec, setMicSec] = useState(120);
  const [gChat, setGChat] = useState(true);
  const [gMic, setGMic] = useState(true);
  const [pub, setPub] = useState("");

  const flash = (m: string, e = false) => {
    setErr(e ? m : "");
    setMsg(e ? "" : m);
  };

  const loadInfo = useCallback(async () => {
    const { data, error } = await supabase.rpc("room_info", { p_token: session.token });
    if (error) return flash(error.message, true);
    const i = data as Info;
    setInfo(i);
    setMicSec(i.mic_seconds ?? 120);
    setGChat(i.allow_guest_chat);
    setGMic(i.allow_guest_mic);
  }, [supabase, session.token]);

  useEffect(() => {
    loadInfo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setMsg("");
    setErr("");
    const run = async () => {
      setLoading(true);
      if (tab === "bans") {
        const { data, error } = await supabase.rpc("room_bans_list", { p_token: session.token });
        if (error) flash(error.message, true);
        else setBans((data as Ban[]) ?? []);
      } else if (tab === "exit" || tab === "reports") {
        const { data, error } = await supabase.rpc("room_log_list", {
          p_token: session.token,
          p_kind: tab === "exit" ? "exit" : "actions",
        });
        if (error) flash(error.message, true);
        else setRows((data as LogRow[]) ?? []);
      }
      setLoading(false);
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const unban = async (b: Ban) => {
    const { error } = await supabase.rpc("room_unban", { p_token: session.token, p_id: b.id });
    if (error) return flash(error.message, true);
    setBans((l) => l.filter((x) => x.id !== b.id));
  };

  const saveSettings = async () => {
    const { error } = await supabase.rpc("room_settings_save", {
      p_token: session.token,
      p_guest_chat: gChat,
      p_guest_mic: gMic,
      p_mic_seconds: Math.max(0, Math.min(3600, Math.floor(micSec || 0))),
    });
    if (error) return flash(error.message, true);
    flash("تم الحفظ");
    loadInfo();
  };

  const clearChat = async () => {
    if (!confirm("مسح كل رسائل الغرفة للجميع؟")) return;
    const { error } = await supabase.rpc("clear_chat", { p_token: session.token });
    flash(error ? error.message : "تم مسح الدردشة", !!error);
  };

  const sendPublic = async () => {
    if (!pub.trim()) return;
    const { error } = await supabase.rpc("public_message", { p_token: session.token, p_text: pub });
    if (error) return flash(error.message, true);
    setPub("");
    flash("تم إرسال الرسالة العامة");
  };

  const current = visible.find((t) => t.id === tab) ?? visible[0];
  const sect = (title: string) => (
    <div className="border-b-2 border-gray-500 px-1 pb-0.5 pt-3 text-2xl font-extrabold">{title}</div>
  );
  const field = (label: string, value: React.ReactNode) => (
    <div className="border-b border-gray-300 px-1 py-1.5">
      <div className="text-xl font-bold text-gray-500">{label}</div>
      <div dir="auto" className="text-2xl font-bold text-gray-700">
        {value}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col text-black" style={{ background: PINK_BG }}>
      <header dir="ltr" className="shrink-0 shadow" style={{ background: PINK }}>
        <div className="flex items-center gap-1.5 overflow-x-auto px-2 py-2">
          <button onClick={onClose} aria-label="رجوع" className="shrink-0 pr-1 text-5xl leading-none text-white">
            ⇦
          </button>
          <span className="h-14 w-px shrink-0 bg-[#c0449a]" />
          {visible.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-label={t.title}
              className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full text-2xl font-bold text-white"
              style={
                t.id === tab
                  ? { background: "#2f7fc0", boxShadow: "0 0 0 3px #1c4f7a inset" }
                  : { background: "#cf4a9c", opacity: 0.85 }
              }
            >
              {t.icon}
            </button>
          ))}
        </div>
        <div className="border-t border-[#c0449a] py-0.5 text-center text-2xl font-bold text-white">{current?.title}</div>
      </header>

      {(msg || err) && (
        <p className={`px-3 py-1 text-sm font-bold ${err ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700"}`}>
          {err || msg}
        </p>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === "info" && (
          <div className="px-3 pb-6">
            {sect("تفاصيل الغرفة")}
            {field("اسم الغرفة", info?.name ?? "...")}
            {field("مالك الغرفة", info?.owner ?? "...")}
            {field("سعة الغرفة", info?.max_users ?? "...")}
            {sect("حد الحسابات")}
            {info && (
              <div className="space-y-0 px-1 pt-2 text-3xl font-extrabold">
                {(
                  [
                    ["member", "ممبر", ROLE_INFO.member.color],
                    ["admin", "أدمن", ROLE_INFO.admin.color],
                    ["s_admin", "سوبر أدمن", ROLE_INFO.s_admin.color],
                    ["master", "ماستر", ROLE_INFO.master.color],
                  ] as const
                ).map(([k, label, color]) => (
                  <div key={k} style={{ color }}>
                    {label} : {info.counts[k] ?? 0} / {info.limits[k]}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "accounts" && can("manage_accounts") && <>
              <>
              <AccountsManager session={session} myPerms={perms} />
              <NotePanel session={session} />
            </>
              <CapacityPanel session={session} />
            </>}

        {tab === "settings" && (
          <div className="space-y-3 px-3 pb-6 pt-3">
            {can("room_settings") && (
              <>
                {sect("اعدادات الغرفة")}
                <label className="block text-xl font-bold">
                  وقت المايك بالثواني (0 = بدون حد)
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={3600}
                    value={micSec}
                    onChange={(e) => setMicSec(Number(e.target.value))}
                    className="mt-1 h-12 w-full border border-[#ead0e0] bg-white px-3 text-xl outline-none"
                  />
                </label>
                <p className="text-sm font-bold text-gray-500">اسم الغرفة يغيّره الدعم الفني فقط.</p>
                <label className="flex items-center gap-3 text-xl font-bold">
                  <input type="checkbox" checked={gChat} onChange={(e) => setGChat(e.target.checked)} className="h-7 w-7" />
                  السماح للزوار بالكتابة
                </label>
                <label className="flex items-center gap-3 text-xl font-bold">
                  <input type="checkbox" checked={gMic} onChange={(e) => setGMic(e.target.checked)} className="h-7 w-7" />
                  السماح للزوار بالمايك
                </label>
                <button onClick={saveSettings} className="h-12 w-full rounded text-2xl font-bold text-white" style={{ background: PINK_DARK }}>
                  حفظ
                </button>
              </>
            )}
            {can("public_msg") && (
              <>
                {sect("رسالة عامة")}
                <textarea
                  value={pub}
                  onChange={(e) => setPub(e.target.value)}
                  maxLength={300}
                  rows={3}
                  placeholder="اكتب الرسالة التي تظهر للجميع"
                  className="w-full border border-[#ead0e0] bg-white p-3 text-xl outline-none"
                />
                <button onClick={sendPublic} className="h-12 w-full rounded text-2xl font-bold text-white" style={{ background: PINK_DARK }}>
                  إرسال للجميع
                </button>
              </>
            )}
            {can("clear_chat") && (
              <button onClick={clearChat} className="h-12 w-full rounded bg-amber-500 text-2xl font-bold text-white">
                مسح النص للجميع
              </button>
            )}
          </div>
        )}

        {tab === "bans" && (
          <div>
            {loading ? (
              <p className="py-10 text-center text-gray-500">جاري التحميل...</p>
            ) : bans.length === 0 ? (
              <p className="py-10 text-center text-xl font-bold text-gray-500">لا يوجد محظورون</p>
            ) : (
              bans.map((b) => (
                <div key={b.id} dir="ltr" className="flex items-center gap-2 border-b border-[#ecc6dc] px-3 py-2">
                  <div className="min-w-0 flex-1 text-left">
                    <div dir="auto" className="truncate text-2xl font-bold">
                      {b.username}
                    </div>
                    <div className="text-sm font-bold text-gray-500">
                      {b.ip ? `IP ${b.ip} · ` : ""}بواسطة {b.banned_by} · {fmt(b.created_at)}
                    </div>
                  </div>
                  {can("unban") && (
                    <button onClick={() => unban(b)} className="rounded px-3 py-2 text-lg font-bold text-white" style={{ background: PINK_DARK }}>
                      الغاء الحظر
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {(tab === "exit" || tab === "reports") && (
          <div>
            {loading ? (
              <p className="py-10 text-center text-gray-500">جاري التحميل...</p>
            ) : rows.length === 0 ? (
              <p className="py-10 text-center text-xl font-bold text-gray-500">لا يوجد سجل</p>
            ) : (
              rows.map((r, i) => (
                <div key={i} dir="auto" className="border-b border-[#ecc6dc] px-3 py-2">
                  <div className="text-xl font-bold">
                    {tab === "exit" ? (
                      <>
                        {r.actor} <span className="text-sm text-gray-500">{ROLE_INFO[r.details ?? ""]?.label}</span>
                      </>
                    ) : (
                      <>
                        <span style={{ color: PINK_DARK }}>{KIND_LABEL[r.kind] ?? r.kind}</span> — {r.actor}
                        {r.target ? ` ⟵ ${r.target}` : ""}
                      </>
                    )}
                  </div>
                  <div className="text-sm font-bold text-gray-500">
                    {tab === "reports" && r.details ? `${r.details} · ` : ""}
                    {fmt(r.created_at)}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
