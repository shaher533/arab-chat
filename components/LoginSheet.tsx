"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { AVATARS } from "@/lib/constants";
import { CLASSIC_AVATARS, PRO_AVATARS } from "@/lib/avatars";
import { getPref, setPref, getSavedNames, saveName, getDeviceId } from "@/lib/storage";
import type { Room, Session } from "@/lib/types";
import Avatar from "./Avatar";
import { SaveIcon } from "./RoomIcons";

type Tab = "registered" | "member" | "guest";
type RpcRes = { data: unknown; error: { message: string } | null };

const TABS: { id: Tab; label: string }[] = [
  { id: "registered", label: "مسجل" },
  { id: "member", label: "عضو" },
  { id: "guest", label: "زائر" },
];

export default function LoginSheet({
  room,
  onSuccess,
  onCancel,
}: {
  room: Room;
  onSuccess: (s: Session) => void;
  onCancel: () => void;
}) {
  const supabase = createClient();
  const [tab, setTab] = useState<Tab>("guest");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [showAvatars, setShowAvatars] = useState(false);
  const [showNames, setShowNames] = useState(false);
  const [names, setNames] = useState<string[]>([]);
  const [remember, setRemember] = useState(true);
  const [registerMode, setRegisterMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cancelled = useRef(false);

  useEffect(() => {
    const t = getPref("tab") as Tab | null;
    if (t && TABS.some((x) => x.id === t)) setTab(t);
    const a = getPref("avatar");
    if (a && AVATARS.includes(a)) setAvatar(a);
    const saved = getSavedNames();
    setNames(saved);
    if (saved[0]) setUsername(saved[0]);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const name = username.trim();
    if (name.length < 2) return setError("اكتب اسماً من حرفين على الأقل");
    if (tab !== "guest" && !password) return setError("اكتب كلمة المرور");
    if (tab === "registered" && registerMode && password.length < 6)
      return setError("كلمة المرور 6 أحرف على الأقل");

    cancelled.current = false;
    setBusy(true);
    let res: RpcRes;
    if (tab === "guest") {
      res = await supabase.rpc("guest_join", { p_room: room.id, p_name: name, p_avatar: avatar, p_device: getDeviceId() });
    } else if (tab === "member") {
      res = await supabase.rpc("room_login", {
        p_room: room.id,
        p_username: name,
        p_password: password,
        p_avatar: avatar,
        p_device: getDeviceId(),
      });
    } else {
      if (registerMode) {
        const reg = await supabase.rpc("user_register", { p_username: name, p_password: password });
        if (reg.error) {
          setBusy(false);
          return setError(reg.error.message);
        }
      }
      res = await supabase.rpc("user_login", {
        p_room: room.id,
        p_username: name,
        p_password: password,
        p_avatar: avatar,
        p_device: getDeviceId(),
      });
    }
    // المستخدم ضغط "الغاء" أثناء الاتصال
    if (cancelled.current) {
      const s = res.data as Session | null;
      if (s?.token) await supabase.rpc("leave_room", { p_token: s.token });
      return;
    }
    setBusy(false);

    if (res.error || !res.data) return setError(res.error?.message ?? "تعذر الدخول");
    if (remember) saveName(name);
    setPref("tab", tab);
    setPref("avatar", avatar);
    const sess = res.data as Session;
    // السيرفر هو اللي بيعرف IP والدولة
    fetch("/api/net", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: sess.token }),
    }).catch(() => {});
    onSuccess(sess);
  };

  const cancelConnect = () => {
    cancelled.current = true;
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55">
      <form onSubmit={submit} className="relative w-full max-w-md bg-white pb-3 text-black">
        {/* التبويبات */}
        <div className="bg-[#CA6D9C]">
          <div className="flex">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setError("");
                }}
                className={`h-11 flex-1 text-xl font-bold ${
                  tab === t.id ? "bg-[#F3D8E5] text-[#333]" : "bg-[#CA6D9C] text-[#3a2530]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* الاسم */}
        <div
          dir="ltr"
          className="relative mx-3 mt-4 flex h-12 items-center border border-[#e2e2e2] bg-white"
        >
          <button
            type="button"
            onClick={() => {
              setShowAvatars((v) => !v);
              setShowNames(false);
            }}
            className="px-2"
            aria-label="اختيار الصورة"
          >
            <Avatar id={avatar} className="ac-av-sm" />
          </button>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={24}
            placeholder="اسم المستخدم"
            autoComplete="username"
            className="h-full min-w-0 flex-1 bg-transparent pl-0 text-left text-xl font-bold outline-none placeholder:font-normal placeholder:text-gray-400"
          />
          <button
            type="button"
            onClick={() => {
              setShowNames((v) => !v);
              setShowAvatars(false);
            }}
            className="mx-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#cc709d] text-white shadow"
            aria-label="الأسماء المحفوظة"
          >
            <svg viewBox="0 0 24 24" width="20" height="20">
              <path d="M6 9 L12 15 L18 9" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {showAvatars && (
            <div className="absolute bottom-full left-2 z-10 mb-1 max-h-[300px] w-[92%] overflow-y-auto border border-gray-300 bg-white p-1.5 shadow-lg">
              {[
                { title: "فخمة", list: PRO_AVATARS },
                { title: "كلاسيك", list: CLASSIC_AVATARS },
              ].map((sec) => (
                <div key={sec.title} className="mb-1">
                  <div className="px-1 pb-0.5 text-xs font-bold text-[#cc709d]">{sec.title}</div>
                  <div className="grid grid-cols-9 gap-x-0.5 gap-y-1">
                    {sec.list.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => {
                          setAvatar(a);
                          setShowAvatars(false);
                        }}
                        className={`flex aspect-square items-center justify-center rounded ${
                          a === avatar ? "bg-pink-100 ring-1 ring-[#cc709d]" : ""
                        }`}
                      >
                        <Avatar id={a} className="ac-av-sm" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {showNames && (
            <div className="absolute left-0 right-0 top-full z-10 border bg-white shadow-lg">
              {names.length === 0 ? (
                <div className="p-3 text-center text-gray-400">لا توجد أسماء محفوظة</div>
              ) : (
                names.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setUsername(n);
                      setShowNames(false);
                    }}
                    className="block w-full border-b px-3 py-2 text-left text-lg font-bold"
                  >
                    {n}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* كلمة المرور */}
        {tab !== "guest" && (
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={tab === "member" ? "كلمة مرور الغرفة" : "كلمة المرور"}
            autoComplete="current-password"
            className="mx-3 mt-2 block h-12 w-[calc(100%-1.5rem)] border border-[#e2e2e2] bg-white px-2 text-left text-xl outline-none placeholder:text-gray-400"
            dir="ltr"
          />
        )}

        {tab === "registered" && (
          <button
            type="button"
            onClick={() => setRegisterMode((v) => !v)}
            className="mx-3 mt-2 block text-sm font-bold text-[#CA6D9C]"
          >
            {registerMode ? "لدي حساب بالفعل" : "ليس لديك حساب؟ سجّل الآن"}
          </button>
        )}

        {error && <p className="mx-3 mt-2 text-sm font-bold text-red-600">{error}</p>}

        {/* الأزرار */}
        <div className="mx-3 mt-3 flex items-start gap-3">
          <button
            type="submit"
            disabled={busy}
            className="h-12 w-[26%] bg-[#e9e9e9] text-2xl font-bold text-[#d6639b] shadow-md active:bg-[#dcdcdc]"
          >
            {registerMode && tab === "registered" ? "تسجيل" : "دخول"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="h-12 w-[26%] bg-[#e9e9e9] text-2xl font-bold text-gray-800 shadow-md active:bg-[#dcdcdc]"
          >
            الغاء
          </button>
          <span className="flex-1" />
        </div>
        <button
          type="button"
          onClick={() => setRemember((v) => !v)}
          aria-label="حفظ الاسم"
          className="mr-auto mt-[-2.5rem] ml-3 block"
        >
          <SaveIcon size={40} dim={!remember} />
        </button>

        {/* نافذة الاتصال */}
        {busy && (
          <div className="absolute inset-x-0 bottom-0 top-[3.5rem] z-20 flex flex-col items-center justify-center bg-[#efefef]/95">
            <div className="mb-1 flex items-end gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#cc709d]" />
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#cc709d]" />
              <span className="h-4 w-4 animate-pulse rounded-full bg-[#cc709d] [animation-delay:200ms]" />
            </div>
            <p className="mb-2 text-3xl font-bold">جاري الاتصال ...</p>
            <button
              type="button"
              onClick={cancelConnect}
              className="h-12 w-44 bg-[#e3e3e3] text-3xl font-bold text-red-600 shadow-md"
            >
              الغاء
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
