"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { getOwnerToken } from "@/lib/storage";
import type { Category } from "@/lib/types";

type RoomRow = { id: string; name: string; category: string | null; master: string | null; has_theme: boolean };

// لوحة الدعم: إنشاء غرفة + تحديد باسورد الماستر
export default function OwnerRoomsPage() {
  const supabase = createClient();
  const [token, setToken] = useState<string | null>(null);
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [catId, setCatId] = useState("");
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [editing, setEditing] = useState<{ room: string; name: string } | null>(null);

  const load = async (tk: string) => {
    const [r, c] = await Promise.all([
      supabase.rpc("owner_rooms_list", { p_token: tk }),
      supabase.from("categories").select("*").order("sort_order"),
    ]);
    if (Array.isArray(r.data)) setRooms(r.data as RoomRow[]);
    if (Array.isArray(c.data)) {
      const list = c.data as Category[];
      setCats(list);
      if (!catId && list[0]) setCatId(list[0].id);
    }
  };

  useEffect(() => {
    const tk = getOwnerToken();
    setToken(tk);
    if (tk) load(tk);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const create = async () => {
    if (!token) return;
    setBusy(true);
    setErr("");
    setMsg("");
    const { error } = await supabase.rpc("owner_create_room", {
      p_token: token,
      p_category: catId,
      p_name: name.trim(),
      p_master_password: pass,
      p_master_name: "master",
    });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setMsg(`تم إنشاء الغرفة «${name.trim()}» — الماستر: master`);
    setName("");
    setPass("");
    load(token);
  };

  const setPassword = async () => {
    if (!token || !editing) return;
    setBusy(true);
    setErr("");
    setMsg("");
    const { error } = await supabase.rpc("owner_set_master_password", {
      p_token: token,
      p_room: editing.room,
      p_password: editing.name,
      p_master_name: "master",
    });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setMsg("تم تغيير كلمة سر الماستر");
    setEditing(null);
  };

  return (
    <main className="ac-page" style={{ background: "#F2F2F2", paddingBottom: 40 }}>
      <header className="ac-header">
        <Link
          href="/owner"
          aria-label="رجوع"
          className="absolute text-3xl leading-none"
          style={{ insetInlineStart: 10, top: "50%", transform: "translateY(-50%)" }}
        >
          ‹
        </Link>
        <h1 className="ac-title">الغرف والماستر</h1>
      </header>

      {!token ? (
        <div className="p-6 text-center font-bold text-gray-600">سجّل دخول الدعم الأول من /owner</div>
      ) : (
        <>
          <div className="ac-sec-label">غرفة جديدة</div>
          <div className="ac-card p-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="اسم الغرفة"
              className="mb-2 w-full rounded border border-gray-300 p-2 text-base font-bold outline-none"
            />
            <select
              value={catId}
              onChange={(e) => setCatId(e.target.value)}
              className="mb-2 w-full rounded border border-gray-300 p-2 text-base font-bold outline-none"
            >
              {cats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              placeholder="كلمة سر الماستر (6 أحرف على الأقل)"
              type="text"
              className="mb-2 w-full rounded border border-gray-300 p-2 text-base font-bold outline-none"
            />
            <p className="mb-2 text-xs font-bold text-gray-500">
              الماستر بيدخل باسم master وكلمة السر دي، وبعدها يظبط ألوان الغرفة من جواها.
            </p>
            <button
              onClick={create}
              disabled={busy || !name.trim() || pass.length < 6 || !catId}
              className="w-full rounded bg-[#A63A6E] py-2 text-base font-extrabold text-white disabled:opacity-50"
            >
              {busy ? "..." : "إنشاء الغرفة"}
            </button>
          </div>

          {msg && <p className="py-2 text-center text-sm font-bold text-green-700">{msg}</p>}
          {err && <p className="py-2 text-center text-sm font-bold text-red-700">{err}</p>}

          <div className="ac-sec-label">الغرف ({rooms.length})</div>
          <div className="ac-card">
            {rooms.map((r) => (
              <div key={r.id} className="ac-card-row">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-base font-extrabold">{r.name}</div>
                  <div className="text-xs font-bold text-gray-500">
                    {r.category ?? "—"} · master: {r.master ?? "—"} {r.has_theme ? "· لها تصميم" : ""}
                  </div>
                </div>
                <button
                  onClick={() => setEditing({ room: r.id, name: "" })}
                  className="shrink-0 rounded bg-[#CA6D9C] px-2 py-1 text-xs font-bold text-white"
                >
                  كلمة السر
                </button>
              </div>
            ))}
          </div>

          {editing && (
            <>
              <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setEditing(null)} />
              <div className="fixed left-1/2 top-1/3 z-50 w-[82%] max-w-[340px] -translate-x-1/2 rounded bg-white p-4 shadow-xl">
                <div className="mb-2 text-base font-extrabold">كلمة سر الماستر الجديدة</div>
                <input
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="mb-3 w-full rounded border border-gray-300 p-2 text-base font-bold outline-none"
                  placeholder="6 أحرف على الأقل"
                />
                <div className="flex gap-2">
                  <button onClick={() => setEditing(null)} className="flex-1 rounded bg-gray-200 py-2 font-bold">
                    إلغاء
                  </button>
                  <button
                    onClick={setPassword}
                    disabled={busy || editing.name.length < 6}
                    className="flex-1 rounded bg-[#A63A6E] py-2 font-bold text-white disabled:opacity-50"
                  >
                    حفظ
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}
