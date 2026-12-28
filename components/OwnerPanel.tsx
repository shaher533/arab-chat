"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import CategoryIcon from "./CategoryIcon";
import { clearOwnerToken, getOwnerToken, setOwnerToken, setSession } from "@/lib/storage";
import { applyOrder, loadRoomOrder, type OrderMap } from "@/lib/room-order";
import type { Room, Session } from "@/lib/types";

type Cat = {
  id: string;
  name: string;
  icon_type: string;
  flag: string | null;
  flag_code: string | null;
  sort_order: number;
};
type Account = { id: string; username: string; role: string; is_locked: boolean };
type Tab = "cats" | "rooms" | "accounts" | "security";

const ROLES = [
  { id: "master", label: "ماستر" },
  { id: "master_f", label: "ماستر (بنت)" },
  { id: "s_admin", label: "سوبر أدمن" },
  { id: "admin", label: "أدمن" },
  { id: "member", label: "عضو" },
];

// الدول العربية الجاهزة (الاسم + رمز الدولة)
const PRESETS: [string, string][] = [
  ["العراق", "iq"], ["مصر", "eg"], ["الأردن", "jo"], ["سوريا", "sy"], ["السعودية", "sa"],
  ["اليمن", "ye"], ["سلطنة عمان", "om"], ["الجزائر", "dz"], ["لبنان", "lb"], ["المغرب", "ma"],
  ["فلسطين", "ps"], ["الكويت", "kw"], ["الإمارات", "ae"], ["قطر", "qa"], ["البحرين", "bh"],
  ["ليبيا", "ly"], ["تونس", "tn"], ["السودان", "sd"], ["موريتانيا", "mr"], ["الصومال", "so"],
  ["جيبوتي", "dj"], ["جزر القمر", "km"],
];

const input = "h-10 w-full rounded border border-gray-300 bg-white px-3 text-base text-black outline-none focus:border-[#C86D98]";
const btn = "h-10 rounded px-4 text-sm font-bold text-white disabled:opacity-50";

export default function OwnerPanel() {
  const supabase = createClient();
  const router = useRouter();

  const [booting, setBooting] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [ownerName, setOwnerName] = useState("");

  // تسجيل الدخول
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // البيانات
  const [tab, setTab] = useState<Tab>("cats");
  const [cats, setCats] = useState<Cat[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  // ترتيب الغرف (sort_order) — بنجيبه من جدول rooms نفسه لأن الفيو مش فيه العمود
  const [order, setOrder] = useState<OrderMap>({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const logout = useCallback(() => {
    clearOwnerToken();
    setToken(null);
  }, []);

  const loadData = useCallback(async () => {
    const [c, r, map] = await Promise.all([
      supabase.from("categories").select("*").order("sort_order").order("name"),
      supabase.from("rooms_with_counts").select("*").order("name"),
      loadRoomOrder(supabase),
    ]);
    setCats((c.data ?? []) as Cat[]);
    setRooms((r.data ?? []) as Room[]);
    setOrder(map);
  }, [supabase]);

  // استرجاع جلسة المالك
  useEffect(() => {
    const t = getOwnerToken();
    if (!t) {
      setBooting(false);
      return;
    }
    supabase.rpc("owner_me", { p_token: t }).then(({ data, error }) => {
      if (error || !data) clearOwnerToken();
      else {
        setToken(t);
        setOwnerName(String(data));
      }
      setBooting(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (token) loadData();
  }, [token, loadData]);

  // استدعاء دالة إدارية مع التعامل مع الأخطاء
  const call = async <T,>(fn: string, args: object, okMsg?: string): Promise<T | null> => {
    setErr("");
    setMsg("");
    setBusy(true);
    const { data, error } = await supabase.rpc(fn, { p_token: token, ...args });
    setBusy(false);
    if (error) {
      setErr(error.message);
      if (error.message.includes("انتهت جلسة")) logout();
      return null;
    }
    if (okMsg) setMsg(okMsg);
    return (data ?? true) as T;
  };

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr("");
    setLoggingIn(true);
    const { data, error } = await supabase.rpc("owner_login", { p_username: u, p_password: p });
    setLoggingIn(false);
    if (error) return setLoginErr(error.message);
    if (!data) return setLoginErr("اسم المستخدم أو كلمة المرور غير صحيحة");
    setOwnerToken(String(data));
    setToken(String(data));
    setOwnerName(u.trim());
    setP("");
  };

  const doLogout = async () => {
    if (token) await supabase.rpc("owner_logout", { p_token: token });
    logout();
  };

  if (booting) {
    return <div className="py-20 text-center text-gray-500">جاري التحميل...</div>;
  }

  // ---------------- شاشة الدخول ----------------
  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
        <form onSubmit={login} className="w-full max-w-sm space-y-3 rounded-xl bg-white p-6 shadow-lg">
          <h1 className="text-center text-2xl font-extrabold text-[#C86D98]">لوحة الإدارة</h1>
          <input
            value={u}
            onChange={(e) => setU(e.target.value)}
            placeholder="اسم المستخدم"
            autoComplete="username"
            className={input}
          />
          <input
            type="password"
            value={p}
            onChange={(e) => setP(e.target.value)}
            placeholder="كلمة المرور"
            autoComplete="current-password"
            className={input}
          />
          {loginErr && <p className="text-sm font-bold text-red-600">{loginErr}</p>}
          <button disabled={loggingIn || !u || !p} className={`${btn} w-full bg-[#C86D98]`}>
            {loggingIn ? "..." : "دخول"}
          </button>
        </form>
      </div>
    );
  }

  const TABS: { id: Tab; label: string }[] = [
    { id: "cats", label: "الأقسام والدول" },
    { id: "rooms", label: "الغرف" },
    { id: "accounts", label: "الحسابات" },
    { id: "security", label: "الأمان" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-10 text-black">
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 bg-[#C86D98] px-3 text-white shadow">
        <h1 className="flex-1 text-lg font-extrabold">لوحة الإدارة — {ownerName}</h1>
        <button onClick={() => router.push("/owner/rooms")} className="rounded bg-white/20 px-3 py-1 text-sm font-bold">
          الغرف والماستر
        </button>
        <button onClick={() => router.push("/")} className="rounded bg-white/20 px-3 py-1 text-sm font-bold">
          التطبيق
        </button>
        <button onClick={doLogout} className="rounded bg-white/20 px-3 py-1 text-sm font-bold">
          خروج
        </button>
      </header>

      <nav className="flex gap-1 overflow-x-auto bg-white p-2 shadow-sm">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id);
              setErr("");
              setMsg("");
            }}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-bold ${
              tab === t.id ? "bg-[#C86D98] text-white" : "bg-gray-100 text-gray-600"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="space-y-3 p-3">
        {err && <p className="rounded bg-red-50 p-2 text-sm font-bold text-red-600">{err}</p>}
        {msg && <p className="rounded bg-green-50 p-2 text-sm font-bold text-green-700">{msg}</p>}

        {tab === "cats" && (
          <CatsTab cats={cats} busy={busy} call={call} reload={loadData} />
        )}
        {tab === "rooms" && (
          <RoomsTab
            cats={cats}
            rooms={rooms}
            order={order}
            busy={busy}
            call={call}
            reload={loadData}
            enter={async (roomId) => {
              const s = await call<Session>("owner_enter_room", { p_room: roomId });
              if (s) {
                setSession(roomId, s);
                router.push(`/room/${roomId}`);
              }
            }}
          />
        )}
        {tab === "accounts" && <AccountsTab cats={cats} rooms={rooms} busy={busy} call={call} />}
        {tab === "security" && <SecurityTab busy={busy} call={call} />}
      </div>
    </div>
  );
}

type Call = <T>(fn: string, args: object, okMsg?: string) => Promise<T | null>;

/* ============================ الأقسام ============================ */
function CatsTab({
  cats,
  busy,
  call,
  reload,
}: {
  cats: Cat[];
  busy: boolean;
  call: Call;
  reload: () => Promise<void>;
}) {
  const empty = { id: null as string | null, name: "", icon_type: "flag", flag_code: "", sort_order: 0 };
  const [form, setForm] = useState(empty);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await call("admin_save_category", {
      p_id: form.id,
      p_name: form.name,
      p_icon_type: form.icon_type,
      p_flag_code: form.flag_code,
      p_sort: Number(form.sort_order) || 0,
    }, "تم الحفظ");
    if (ok) {
      setForm(empty);
      await reload();
    }
  };

  const addPresets = async () => {
    const have = new Set(cats.map((c) => c.name));
    let n = 0;
    for (const [name, code] of PRESETS) {
      if (have.has(name)) continue;
      const ok = await call("admin_save_category", {
        p_id: null,
        p_name: name,
        p_icon_type: "flag",
        p_flag_code: code,
        p_sort: 100 + n,
      });
      if (!ok) break;
      n++;
    }
    await reload();
    if (n > 0) alert(`تمت إضافة ${n} دولة`);
    else alert("كل الدول موجودة بالفعل");
  };

  const remove = async (c: Cat) => {
    if (!confirm(`حذف "${c.name}" مع كل غرفه؟ لا يمكن التراجع.`)) return;
    if (await call("admin_delete_category", { p_id: c.id }, "تم الحذف")) await reload();
  };

  // ترتيب الدول: بنبدّل مكان الاتنين ونعيد ترقيم القايمة كلها (10، 20، 30...)
  // الطريقة الأساسية owner_reorder، ولو مش موجودة في الداتابيز بنرجع لـ admin_save_category
  const move = async (idx: number, dir: number) => {
    const j = idx + dir;
    if (j < 0 || j >= cats.length) return;
    const list = [...cats];
    [list[idx], list[j]] = [list[j], list[idx]];
    const ids = list.map((c) => c.id);
    const ok = await call("owner_reorder", { p_kind: "category", p_ids: ids }, "تم حفظ الترتيب");
    if (!ok) {
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        const done = await call("admin_save_category", {
          p_id: c.id,
          p_name: c.name,
          p_icon_type: c.icon_type,
          p_flag_code: c.flag_code ?? "",
          p_sort: (i + 1) * 10,
        });
        if (!done) break;
      }
    }
    await reload();
  };

  return (
    <>
      <form onSubmit={save} className="space-y-2 rounded-lg border bg-white p-3">
        <h2 className="font-extrabold">{form.id ? "تعديل قسم" : "إضافة قسم / دولة"}</h2>
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="اسم القسم (مثال: مصر)"
          className={input}
        />
        <div className="flex gap-2">
          <select
            value={form.icon_type}
            onChange={(e) => setForm({ ...form, icon_type: e.target.value })}
            className={input}
          >
            <option value="flag">علم دولة</option>
            <option value="star">نجمة (مميزة)</option>
            <option value="book">كتاب (ديني/تعليمي)</option>
          </select>
          <input
            value={form.flag_code}
            onChange={(e) => setForm({ ...form, flag_code: e.target.value })}
            placeholder="رمز الدولة: eg"
            dir="ltr"
            disabled={form.icon_type !== "flag"}
            className={`${input} disabled:bg-gray-100`}
          />
          <input
            type="number"
            value={form.sort_order}
            onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
            placeholder="الترتيب"
            className={`${input} w-24`}
          />
        </div>
        {form.icon_type === "flag" && form.flag_code && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <CategoryIcon cat={{ icon_type: "flag", flag_code: form.flag_code }} size={32} />
            معاينة العلم
          </div>
        )}
        <div className="flex gap-2">
          <button disabled={busy} className={`${btn} bg-[#C86D98]`}>
            {form.id ? "حفظ التعديل" : "إضافة"}
          </button>
          {form.id && (
            <button type="button" onClick={() => setForm(empty)} className={`${btn} bg-gray-500`}>
              إلغاء
            </button>
          )}
          <span className="flex-1" />
          <button type="button" onClick={addPresets} disabled={busy} className={`${btn} bg-blue-600`}>
            إضافة كل الدول العربية
          </button>
        </div>
        <p className="text-xs text-gray-500">
          رمز الدولة حرفين بالإنجليزية (ISO) مثل: eg مصر، sa السعودية، iq العراق، ae الإمارات.
        </p>
      </form>

      <p className="px-1 text-xs font-bold text-gray-500">
        رتّب الدول بالأسهم ▲▼ — الترتيب بيتحفظ ويظهر بنفسه لكل المستخدمين في الشاشة الرئيسية وقايمة الأقسام.
      </p>
      <div className="divide-y rounded-lg border bg-white">
        {cats.map((c, i) => (
          <div key={c.id} className="flex items-center gap-2 p-2">
            <CategoryIcon cat={c} size={36} />
            <span className="flex-1 font-bold">{c.name}</span>
            <span className="text-xs text-gray-400">#{c.sort_order}</span>
            <button
              onClick={() => move(i, -1)}
              disabled={busy || i === 0}
              aria-label="فوق"
              className="rounded bg-gray-200 px-2 py-1 text-sm font-bold disabled:opacity-40"
            >
              ▲
            </button>
            <button
              onClick={() => move(i, 1)}
              disabled={busy || i === cats.length - 1}
              aria-label="تحت"
              className="rounded bg-gray-200 px-2 py-1 text-sm font-bold disabled:opacity-40"
            >
              ▼
            </button>
            <button
              onClick={() =>
                setForm({
                  id: c.id,
                  name: c.name,
                  icon_type: c.icon_type,
                  flag_code: c.flag_code ?? "",
                  sort_order: c.sort_order,
                })
              }
              className="rounded bg-gray-200 px-3 py-1 text-sm font-bold"
            >
              تعديل
            </button>
            <button onClick={() => remove(c)} className="rounded bg-red-500 px-3 py-1 text-sm font-bold text-white">
              حذف
            </button>
          </div>
        ))}
        {cats.length === 0 && <p className="p-4 text-center text-gray-400">لا توجد أقسام</p>}
      </div>
    </>
  );
}

/* ============================ الغرف ============================ */
function RoomsTab({
  cats,
  rooms,
  order,
  busy,
  call,
  reload,
  enter,
}: {
  cats: Cat[];
  rooms: Room[];
  order: OrderMap;
  busy: boolean;
  call: Call;
  reload: () => Promise<void>;
  enter: (roomId: string) => Promise<void>;
}) {
  const mk = (category = "") => ({
    id: null as string | null,
    category_id: category,
    name: "",
    is_vip: false,
    max_users: 100,
    mic_seats: 1,
    allow_guest_mic: false,
    allow_guest_chat: true,
  });
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState(mk());

  const sorted = applyOrder(rooms, order);
  const shown = filter ? sorted.filter((r) => r.category_id === filter) : sorted;
  const catName = (id: string) => cats.find((c) => c.id === id)?.name ?? "";

  // مجموعات الغرف لكل قسم (مرتبة) + مكان كل غرفة جوه قسمها
  const byCat: Record<string, Room[]> = {};
  sorted.forEach((r) => {
    if (!byCat[r.category_id]) byCat[r.category_id] = [];
    byCat[r.category_id].push(r);
  });
  const posOf: Record<string, number> = {};
  Object.keys(byCat).forEach((k) => byCat[k].forEach((r, i) => (posOf[r.id] = i)));

  // ترتيب غرفة لفوق/لتحت جوه قسمها — الترتيب بيتحفظ في Supabase بالـowner_reorder
  const moveRoom = async (r: Room, dir: number) => {
    const ids = (byCat[r.category_id] ?? []).map((x) => x.id);
    const i = ids.indexOf(r.id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const ok = await call("owner_reorder", { p_kind: "room", p_ids: ids }, "تم حفظ الترتيب");
    if (ok) await reload();
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await call("admin_save_room", {
      p_id: form.id,
      p_category: form.category_id || null,
      p_name: form.name,
      p_is_vip: form.is_vip,
      p_max_users: Number(form.max_users),
      p_allow_guest_mic: form.allow_guest_mic,
      p_allow_guest_chat: form.allow_guest_chat,
      p_mic_seats: Number(form.mic_seats),
    }, "تم الحفظ");
    if (ok) {
      setForm(mk(form.category_id));
      await reload();
    }
  };

  const remove = async (r: Room) => {
    if (!confirm(`حذف غرفة "${r.name}" بكل رسائلها وحساباتها؟`)) return;
    if (await call("admin_delete_room", { p_id: r.id }, "تم الحذف")) await reload();
  };

  const clear = async (r: Room) => {
    if (!confirm(`مسح كل رسائل "${r.name}"؟`)) return;
    await call("admin_clear_room_chat", { p_room: r.id }, "تم مسح الدردشة");
  };

  const check = (label: string, key: "is_vip" | "allow_guest_mic" | "allow_guest_chat") => (
    <label className="flex items-center gap-1 text-sm font-bold">
      <input
        type="checkbox"
        checked={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
      />
      {label}
    </label>
  );

  return (
    <>
      <form onSubmit={save} className="space-y-2 rounded-lg border bg-white p-3">
        <h2 className="font-extrabold">{form.id ? "تعديل غرفة" : "إضافة غرفة"}</h2>
        <select
          value={form.category_id}
          onChange={(e) => setForm({ ...form, category_id: e.target.value })}
          className={input}
        >
          <option value="">اختر القسم...</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="اسم الغرفة"
          className={input}
        />
        <div className="flex gap-2">
          <label className="flex-1 text-xs text-gray-500">
            الحد الأقصى للمستخدمين
            <input
              type="number"
              min={1}
              value={form.max_users}
              onChange={(e) => setForm({ ...form, max_users: Number(e.target.value) })}
              className={input}
            />
          </label>
          <label className="flex-1 text-xs text-gray-500">
            عدد المايكات (مايك واحد)
            <input
              type="number"
              min={1}
              max={12}
              value={form.mic_seats}
              onChange={(e) => setForm({ ...form, mic_seats: Number(e.target.value) })}
              className={input}
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-4">
          {check("غرفة مميزة ⭐", "is_vip")}
          {check("المايك للزوار", "allow_guest_mic")}
          {check("الكتابة للزوار", "allow_guest_chat")}
        </div>
        <div className="flex gap-2">
          <button disabled={busy} className={`${btn} bg-[#C86D98]`}>
            {form.id ? "حفظ التعديل" : "إضافة"}
          </button>
          {form.id && (
            <button type="button" onClick={() => setForm(mk())} className={`${btn} bg-gray-500`}>
              إلغاء
            </button>
          )}
        </div>
      </form>

      <select value={filter} onChange={(e) => setFilter(e.target.value)} className={input}>
        <option value="">كل الأقسام ({rooms.length} غرفة)</option>
        {cats.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      <p className="px-1 text-xs font-bold text-gray-500">
        رتّب الغرف بالأسهم ▲▼ جوه كل دولة. الترتيب بيتحفظ ويظهر لكل المستخدمين في الشاشة الرئيسية وقايمة الدولة.
      </p>
      {rooms.length > 0 && Object.keys(order).length === 0 && (
        <p className="rounded bg-red-50 p-2 text-xs font-bold text-red-600">
          عمود الترتيب مش موجود في الداتابيز — شغّل ملف supabase/order.sql في Supabase (SQL Editor) وبعدها اعمل refresh.
        </p>
      )}
      <div className="divide-y rounded-lg border bg-white">
        {shown.map((r) => (
          <div key={r.id} className="space-y-1 p-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => moveRoom(r, -1)}
                disabled={busy || (posOf[r.id] ?? 0) === 0}
                aria-label="فوق"
                className="rounded bg-gray-200 px-2 py-1 text-sm font-bold disabled:opacity-40"
              >
                ▲
              </button>
              <button
                onClick={() => moveRoom(r, 1)}
                disabled={busy || (posOf[r.id] ?? 0) >= (byCat[r.category_id]?.length ?? 1) - 1}
                aria-label="تحت"
                className="rounded bg-gray-200 px-2 py-1 text-sm font-bold disabled:opacity-40"
              >
                ▼
              </button>
              <span className="flex-1 truncate font-bold">
                {r.is_vip && "⭐ "}
                {r.name}
              </span>
              <span className="text-xs text-gray-400">
                {catName(r.category_id)} · 👥 {r.online_users}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => enter(r.id)}
                disabled={busy}
                className="rounded bg-green-600 px-3 py-1 text-sm font-bold text-white"
              >
                دخول كماستر
              </button>
              <button
                onClick={() =>
                  setForm({
                    id: r.id,
                    category_id: r.category_id,
                    name: r.name,
                    is_vip: r.is_vip,
                    max_users: r.max_users,
                    mic_seats: r.mic_seats ?? 1,
                    allow_guest_mic: r.allow_guest_mic,
                    allow_guest_chat: r.allow_guest_chat,
                  })
                }
                className="rounded bg-gray-200 px-3 py-1 text-sm font-bold"
              >
                تعديل
              </button>
              <button onClick={() => clear(r)} className="rounded bg-amber-500 px-3 py-1 text-sm font-bold text-white">
                مسح الدردشة
              </button>
              <button onClick={() => remove(r)} className="rounded bg-red-500 px-3 py-1 text-sm font-bold text-white">
                حذف
              </button>
            </div>
          </div>
        ))}
        {shown.length === 0 && <p className="p-4 text-center text-gray-400">لا توجد غرف</p>}
      </div>
    </>
  );
}

/* ============================ الحسابات ============================ */
function AccountsTab({
  cats,
  rooms,
  busy,
  call,
}: {
  cats: Cat[];
  rooms: Room[];
  busy: boolean;
  call: Call;
}) {
  const [catId, setCatId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [list, setList] = useState<Account[]>([]);
  const [form, setForm] = useState({ username: "", password: "", role: "admin", locked: false });

  const roomsOf = rooms.filter((r) => !catId || r.category_id === catId);

  const load = useCallback(async () => {
    if (!roomId) return setList([]);
    const data = await call<Account[]>("admin_list_accounts", { p_room: roomId });
    setList(Array.isArray(data) ? data : []);
  }, [roomId, call]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await call("admin_save_account", {
      p_room: roomId,
      p_username: form.username,
      p_password: form.password,
      p_role: form.role,
      p_locked: form.locked,
      p_main: form.role === "master" || form.role === "master_f",
    }, "تم الحفظ");
    if (ok) {
      setForm({ username: "", password: "", role: "admin", locked: false });
      await load();
    }
  };

  const remove = async (a: Account) => {
    if (!confirm(`حذف حساب ${a.username}؟`)) return;
    if (await call("admin_delete_account", { p_id: a.id }, "تم الحذف")) await load();
  };

  return (
    <>
      <div className="flex gap-2">
        <select
          value={catId}
          onChange={(e) => {
            setCatId(e.target.value);
            setRoomId("");
          }}
          className={input}
        >
          <option value="">كل الأقسام</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={roomId} onChange={(e) => setRoomId(e.target.value)} className={input}>
          <option value="">اختر الغرفة...</option>
          {roomsOf.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      {roomId && (
        <>
          <form onSubmit={save} className="space-y-2 rounded-lg border bg-white p-3">
            <h2 className="font-extrabold">إضافة / تعديل حساب</h2>
            <input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="اسم المستخدم (لو موجود يتم تعديله)"
              className={input}
            />
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="كلمة المرور (اتركها فاضية لعدم التغيير)"
              autoComplete="new-password"
              className={input}
            />
            <div className="flex items-center gap-3">
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className={input}
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
              <label className="flex shrink-0 items-center gap-1 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={form.locked}
                  onChange={(e) => setForm({ ...form, locked: e.target.checked })}
                />
                مقفل
              </label>
            </div>
            <button disabled={busy || !form.username} className={`${btn} bg-[#C86D98]`}>
              حفظ
            </button>
          </form>

          <div className="divide-y rounded-lg border bg-white">
            {list.map((a) => (
              <div key={a.id} className="flex items-center gap-2 p-2">
                <span className="flex-1 font-bold">
                  {a.username} {a.is_locked && "🔒"}
                </span>
                <span className="text-xs text-gray-500">{ROLES.find((r) => r.id === a.role)?.label}</span>
                <button
                  onClick={() => setForm({ username: a.username, password: "", role: a.role, locked: a.is_locked })}
                  className="rounded bg-gray-200 px-3 py-1 text-sm font-bold"
                >
                  تعديل
                </button>
                <button onClick={() => remove(a)} className="rounded bg-red-500 px-3 py-1 text-sm font-bold text-white">
                  حذف
                </button>
              </div>
            ))}
            {list.length === 0 && <p className="p-4 text-center text-gray-400">لا توجد حسابات في هذه الغرفة</p>}
          </div>
        </>
      )}
    </>
  );
}

/* ============================ الأمان ============================ */
function SecurityTab({ busy, call }: { busy: boolean; call: Call }) {
  const [oldP, setOldP] = useState("");
  const [newP, setNewP] = useState("");
  const [again, setAgain] = useState("");
  const [localErr, setLocalErr] = useState("");

  const change = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr("");
    if (newP !== again) return setLocalErr("كلمتا المرور الجديدتان غير متطابقتين");
    const ok = await call("owner_change_password", { p_old: oldP, p_new: newP }, "تم تغيير كلمة المرور");
    if (ok) {
      setOldP("");
      setNewP("");
      setAgain("");
    }
  };

  return (
    <form onSubmit={change} className="space-y-2 rounded-lg border bg-white p-3">
      <h2 className="font-extrabold">تغيير كلمة مرور المالك</h2>
      <input type="password" value={oldP} onChange={(e) => setOldP(e.target.value)} placeholder="كلمة المرور الحالية" className={input} />
      <input type="password" value={newP} onChange={(e) => setNewP(e.target.value)} placeholder="كلمة المرور الجديدة (8 أحرف على الأقل)" autoComplete="new-password" className={input} />
      <input type="password" value={again} onChange={(e) => setAgain(e.target.value)} placeholder="أعد كتابة الجديدة" autoComplete="new-password" className={input} />
      {localErr && <p className="text-sm font-bold text-red-600">{localErr}</p>}
      <button disabled={busy || !oldP || !newP} className={`${btn} bg-[#C86D98]`}>
        تغيير
      </button>
    </form>
  );
}
