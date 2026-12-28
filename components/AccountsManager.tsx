"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { PERMS, ROLE_INFO } from "@/lib/constants";
import type { Session } from "@/lib/types";
import Avatar from "./Avatar";

export type Perms = {
  role: string;
  is_main: boolean;
  perms: Record<string, boolean>;
};

type Account = {
  id: string;
  username: string;
  role: string;
  is_locked: boolean;
  is_main: boolean;
  permissions: Record<string, boolean> | null;
  device_lock: boolean;
};

// الرتب كما في لقانا + الصلاحية المطلوبة لإدارتها
const ROLE_OPTIONS = [
  { id: "member", label: "Member", need: "manage_member" },
  { id: "admin", label: "Admin", need: "manage_admin" },
  { id: "s_admin", label: "Super Admin", need: "manage_sadmin" },
  { id: "master", label: "Master", need: "manage_master" },
  { id: "master_f", label: "Master (Girl)", need: "manage_master" },
];

const ALL = PERMS.map((p) => p.key);
// الصلاحيات الافتراضية عند اختيار الرتبة
const DEFAULTS: Record<string, string[]> = {
  member: [],
  admin: ["stop", "kick", "mic_control"],
  s_admin: ["ban", "stop", "kick", "mic_control", "clear_chat", "public_msg", "unban", "exit_log"],
  master: ALL,
  master_f: ALL,
};
// مسح النص للجميع للمشرفين فقط (أصحاب الألوان)، لا يُمنح للممبر
const asMap = (keys: string[]) => Object.fromEntries(keys.map((k) => [k, true]));

// لون دائرة الصلاحية: صلاحيات الادارة بلون الرتبة، والباقي أزرق
const MANAGE_COLOR: Record<string, string> = {
  manage_member: ROLE_INFO.member.color,
  manage_admin: ROLE_INFO.admin.color,
  manage_sadmin: ROLE_INFO.s_admin.color,
  manage_master: ROLE_INFO.master.color,
};

export const PINK = "#e05cb0";
export const PINK_DARK = "#b04a8f";
export const PINK_BG = "#fde3f2";

export default function AccountsManager({ session, myPerms }: { session: Session; myPerms: Perms }) {
  const supabase = createClient();
  const [list, setList] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<string[]>([]);
  const [form, setForm] = useState<{
    editing: boolean;
    id?: string;
    username: string;
    password: string;
    role: string;
    locked: boolean;
    deviceLock: boolean;
    perms: Record<string, boolean>;
  } | null>(null);

  const can = (k: string) => !!myPerms.perms[k];
  const roles = ROLE_OPTIONS.filter((r) => can(r.need));
  const canManageRole = (role: string) => {
    const need = ROLE_OPTIONS.find((r) => r.id === role)?.need;
    return !!need && can(need);
  };
  const editable = (a: Account) =>
    !a.is_main && a.username.toLowerCase() !== session.username.toLowerCase() && canManageRole(a.role);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await supabase.rpc("room_accounts_list", { p_token: session.token });
    setLoading(false);
    if (err) return setError(err.message);
    setList(Array.isArray(data) ? (data as Account[]) : []);
  }, [supabase, session.token]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(() => {
    const c = { member: 0, admin: 0, s_admin: 0, master: 0 };
    list.forEach((a) => {
      if (a.role === "master" || a.role === "master_f") c.master++;
      else if (a.role in c) c[a.role as keyof typeof c]++;
    });
    return c;
  }, [list]);

  const shown = list.filter((a) => {
    if (filter.length === 0) return true;
    const g = a.role === "master_f" ? "master" : a.role;
    return filter.includes(g);
  });

  const openAdd = () => {
    const role = roles[0]?.id ?? "member";
    setError("");
    setForm({ editing: false, username: "", password: "", role, locked: false, deviceLock: false, perms: asMap(DEFAULTS[role] ?? []) });
  };

  const openEdit = (a: Account) => {
    if (!editable(a)) return;
    setError("");
    setForm({
      editing: true,
      id: a.id,
      username: a.username,
      password: "",
      role: a.role,
      locked: a.is_locked,
      deviceLock: a.device_lock,
      perms: { ...(a.permissions ?? {}) },
    });
  };

  const changeRole = (role: string) => {
    if (!form) return;
    setForm({ ...form, role, perms: form.editing ? form.perms : asMap(DEFAULTS[role] ?? []) });
  };

  const save = async () => {
    if (!form) return;
    setError("");
    if (form.username.trim().length < 2) return setError("اكتب اسم المستخدم");
    if (!form.editing && form.password.length < 6) return setError("كلمة المرور 6 أحرف على الأقل");
    setBusy(true);
    const { error: err } = await supabase.rpc("room_account_save", {
      p_token: session.token,
      p_username: form.username,
      p_password: form.password,
      p_role: form.role,
      p_locked: form.locked,
      p_permissions: form.role === "member" ? { ...form.perms, clear_chat: false } : form.perms,
      p_device_lock: form.deviceLock,
    });
    setBusy(false);
    if (err) return setError(err.message);
    setForm(null);
    await load();
  };

  const remove = async () => {
    if (!form?.id || !confirm(`حذف حساب ${form.username}؟`)) return;
    setError("");
    const { error: err } = await supabase.rpc("room_account_delete", { p_token: session.token, p_id: form.id });
    if (err) return setError(err.message);
    setForm(null);
    await load();
  };

  const toggleLock = async (a: Account) => {
    if (!editable(a)) return;
    setError("");
    const { error: err } = await supabase.rpc("room_account_toggle_lock", { p_token: session.token, p_id: a.id });
    if (err) return setError(err.message);
    await load();
  };

  const toggleFilter = (g: string) =>
    setFilter((f) => (f.includes(g) ? f.filter((x) => x !== g) : [...f, g]));

  /* ------------------------- نموذج الإضافة / التعديل ------------------------- */
  if (form) {
    return (
      <div className="fixed inset-0 z-[60] mx-auto flex max-w-md flex-col text-black" style={{ background: PINK_BG }}>
        <header dir="ltr" className="flex h-[58px] shrink-0 items-center px-3 text-white shadow" style={{ background: PINK }}>
          <button onClick={() => setForm(null)} aria-label="رجوع" className="text-4xl leading-none">
            ←
          </button>
          <h1 className="flex-1 text-center text-2xl font-bold">{form.editing ? "تعديل حساب" : "اضافة حساب"}</h1>
          <span className="w-8" />
        </header>

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          <input
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            readOnly={form.editing}
            maxLength={24}
            placeholder="اسم المستخدم"
            className={`h-12 w-full border border-[#ead0e0] px-3 text-xl outline-none ${form.editing ? "bg-gray-100" : "bg-white"}`}
          />
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder={form.editing ? "كلمة المرور (اتركها فاضية لعدم التغيير)" : "كلمة المرور"}
            autoComplete="new-password"
            className="h-12 w-full border border-[#ead0e0] bg-white px-3 text-xl outline-none"
          />

          <select
            value={form.role}
            onChange={(e) => changeRole(e.target.value)}
            className="h-14 w-full bg-transparent px-2 text-2xl font-bold outline-none"
            dir="ltr"
          >
            {ROLE_OPTIONS.filter((r) => can(r.need) || r.id === form.role).map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-3 px-2 text-xl font-bold">
            <input
              type="checkbox"
              checked={form.deviceLock}
              onChange={(e) => setForm({ ...form, deviceLock: e.target.checked })}
              className="h-7 w-7"
            />
            قفل جهاز
          </label>

          <div dir="ltr" className="px-2 pt-2 text-2xl font-bold">
            Permission
          </div>
          {PERMS.filter((p) => can(p.key) && !(p.key === "clear_chat" && form.role === "member")).map((p) => (
            <label key={p.key} className="flex items-center gap-3 px-4 text-xl font-bold">
              <input
                type="checkbox"
                checked={!!form.perms[p.key]}
                onChange={(e) => setForm({ ...form, perms: { ...form.perms, [p.key]: e.target.checked } })}
                className="h-7 w-7"
              />
              {p.label}
            </label>
          ))}
          {error && <p className="px-2 text-sm font-bold text-red-600">{error}</p>}
        </div>

        <footer dir="ltr" className="flex h-[66px] shrink-0 items-center justify-end gap-2 px-3" style={{ background: PINK }}>
          {form.editing && (
            <button onClick={remove} className="h-12 rounded bg-red-600 px-4 text-xl font-bold text-white">
              حذف
            </button>
          )}
          <button onClick={() => setForm(null)} className="h-12 w-[32%] rounded text-2xl font-bold text-white" style={{ background: PINK_DARK }}>
            الغاء
          </button>
          <button
            onClick={save}
            disabled={busy}
            className="h-12 w-[32%] rounded text-2xl font-bold text-white disabled:opacity-60"
            style={{ background: PINK_DARK }}
          >
            {busy ? "..." : form.editing ? "حفظ" : "اضافة"}
          </button>
        </footer>
      </div>
    );
  }

  /* ------------------------------- القائمة ------------------------------- */
  const chk = (g: string, label: string, color: string, n: number) => (
    <label key={g} dir="ltr" className="flex items-center gap-2 text-2xl font-bold" style={{ color }}>
      <input type="checkbox" checked={filter.includes(g)} onChange={() => toggleFilter(g)} className="h-7 w-7" />
      <span className="leading-none">
        {label}
        <span className="block text-xs font-bold text-gray-500">[{n}]</span>
      </span>
    </label>
  );

  return (
    <div className="flex h-full flex-col text-black" style={{ background: PINK_BG }}>
      <div className="flex-1 overflow-y-auto">
        {error && <p className="bg-red-50 p-2 text-sm font-bold text-red-600">{error}</p>}
        {loading ? (
          <p className="py-10 text-center text-gray-500">جاري التحميل...</p>
        ) : shown.length === 0 ? (
          <p className="py-10 text-center text-gray-500">لا توجد حسابات</p>
        ) : (
          shown.map((a) => {
            const info = ROLE_INFO[a.role];
            const perms = a.is_main ? ALL : PERMS.map((p) => p.key).filter((k) => a.permissions?.[k]);
            return (
              <div key={a.id} dir="ltr" className="flex items-center border-b border-[#ecc6dc] px-2 py-1.5">
                <button
                  onClick={() => openEdit(a)}
                  className={`min-w-0 flex-1 text-left ${editable(a) ? "" : "cursor-default"}`}
                >
                  <div className="flex items-center gap-1.5">
                    <Avatar id={null} className="ac-av-xs" />
                    <span dir="auto" className="truncate text-2xl font-bold" style={{ color: info?.color }}>
                      {a.username}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {perms.map((k) => {
                      const p = PERMS.find((x) => x.key === k)!;
                      return (
                        <span
                          key={k}
                          title={p.label}
                          className="flex h-[22px] w-[22px] items-center justify-center rounded-full text-[11px] font-bold text-white"
                          style={{ background: MANAGE_COLOR[k] ?? "#2f7fc0" }}
                        >
                          {p.icon}
                        </span>
                      );
                    })}
                  </div>
                </button>
                <button
                  onClick={() => toggleLock(a)}
                  aria-label={a.is_locked ? "فتح الحساب" : "قفل الحساب"}
                  className="px-3 text-4xl"
                  style={{ color: "#d8a21b", opacity: editable(a) ? 1 : 0.5 }}
                >
                  {a.is_locked ? "🔒" : "🔓"}
                </button>
              </div>
            );
          })
        )}
      </div>

      <div className="shrink-0 border-t border-[#d9bccd] bg-[#f4f0f3] px-3 py-2">
        <div className="flex items-start gap-3">
          <div className="grid flex-1 grid-cols-2 gap-x-3 gap-y-2">
            {chk("member", "Members", ROLE_INFO.member.color, counts.member)}
            {chk("s_admin", "S.Admins", ROLE_INFO.s_admin.color, counts.s_admin)}
            {chk("admin", "Admins", ROLE_INFO.admin.color, counts.admin)}
            {chk("master", "Masters", ROLE_INFO.master.color, counts.master)}
          </div>
          <div className="flex flex-col items-end gap-1">
            {roles.length > 0 && (
              <button onClick={openAdd} aria-label="اضافة حساب" className="h-12 w-14 rounded text-3xl font-bold text-white" style={{ background: PINK_DARK }}>
                +
              </button>
            )}
            <span dir="ltr" className="text-xl font-bold">
              Total : [{list.length}]
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
