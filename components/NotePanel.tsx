"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { BRAND } from "@/lib/constants";
import type { Session } from "@/lib/types";

// رتبة «نوت» — برتقالية وبصلاحيات الماستر، بتتدار من هنا (للماستر بس)
type NoteRow = { id: string; username: string; room_id: string; room_name: string; is_locked: boolean };
type RoomOpt = { id: string; name: string };

export default function NotePanel({ session }: { session: Session | null }) {
  const supabase = createClient();
  const [allowed, setAllowed] = useState(false);
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<NoteRow[]>([]);
  const [rooms, setRooms] = useState<RoomOpt[]>([]);
  const [name, setName] = useState("");
  const [pass, setPass] = useState("");
  const [room, setRoom] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!session) return;
    supabase.rpc("my_permissions", { p_token: session.token }).then(({ data }) => {
      const p = data as { role?: string; is_main?: boolean; perms?: Record<string, boolean> } | null;
      const ok =
        !!p &&
        (p.is_main === true ||
          !!p.perms?.manage_master ||
          p.role === "master" ||
          p.role === "master_f");
      setAllowed(ok);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  const load = useCallback(async () => {
    if (!session) return;
    const { data, error } = await supabase.rpc("note_list", { p_token: session.token });
    if (error) {
      setMsg(error.message);
      return;
    }
    if (Array.isArray(data)) setRows(data as NoteRow[]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  useEffect(() => {
    if (!allowed) return;
    load();
    supabase
      .from("rooms")
      .select("id,name")
      .order("name")
      .then(({ data }) => {
        if (Array.isArray(data)) setRooms(data as RoomOpt[]);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed]);

  if (!allowed) return null;

  const create = async () => {
    if (!session) return;
    setMsg("");
    setBusy(true);
    const { data, error } = await supabase.rpc("note_save", {
      p_token: session.token,
      p_username: name.trim(),
      p_password: pass,
      p_room: room || null,
    });
    setBusy(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    if (Array.isArray(data)) setRows(data as NoteRow[]);
    setName("");
    setPass("");
    setMsg("تم إنشاء النوت");
  };

  const move = async (row: NoteRow, toRoom: string) => {
    if (!session || !toRoom || toRoom === row.room_id) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("note_save", {
      p_token: session.token,
      p_username: row.username,
      p_room: toRoom,
      p_id: row.id,
    });
    setBusy(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    if (Array.isArray(data)) setRows(data as NoteRow[]);
    setMsg("تم النقل");
  };

  const remove = async (row: NoteRow) => {
    if (!session) return;
    if (!window.confirm(`مسح النوت «${row.username}» نهائي؟`)) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("note_delete", { p_token: session.token, p_id: row.id });
    setBusy(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    if (Array.isArray(data)) setRows(data as NoteRow[]);
    setMsg("تم المسح");
  };

  return (
    <div dir="rtl" className="mt-3 border-t-4 border-[#F09010] bg-white">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2.5 text-start"
      >
        <span className="text-[19px] font-extrabold" style={{ color: "#F09010" }}>
          نوت — رتبة برتقالية بصلاحيات الماستر
        </span>
        <span className="text-[18px] font-bold text-gray-500">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="px-3 pb-3">
          {msg && <div className="mb-2 bg-[#f4f4f4] px-2 py-1 text-[15px] font-bold text-[#333]">{msg}</div>}

          <div className="mb-2 space-y-2 border border-[#e2e2e2] p-2">
            <div className="text-[16px] font-extrabold">نوت جديد</div>
            <input
              dir="auto"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="اسم النوت"
              className="w-full border border-[#d5dde3] px-2 py-1.5 text-[16px] font-bold"
            />
            <input
              dir="ltr"
              type="password"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              placeholder="كلمة المرور (تكتبها بنفسك)"
              className="w-full border border-[#d5dde3] px-2 py-1.5 text-[16px] font-bold"
            />
            <select
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              className="w-full border border-[#d5dde3] bg-white px-2 py-1.5 text-[16px] font-bold"
            >
              <option value="">الغرفة الحالية</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <button
              onClick={create}
              disabled={busy || name.trim().length < 2 || pass.length < 4}
              className="w-full py-2 text-[17px] font-extrabold text-white disabled:opacity-50"
              style={{ background: "#F09010" }}
            >
              {busy ? "..." : "إنشاء نوت"}
            </button>
          </div>

          {rows.length === 0 ? (
            <div className="py-2 text-center text-[15px] font-bold text-gray-400">مفيش نوتات لسه</div>
          ) : (
            rows.map((row) => (
              <div key={row.id} className="mb-2 border border-[#e2e2e2] p-2">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: "#F09010" }} />
                  <span dir="auto" className="min-w-0 flex-1 truncate text-[17px] font-extrabold">
                    {row.username}
                  </span>
                  <span dir="auto" className="shrink-0 text-[14px] font-bold text-gray-500">
                    {row.room_name}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      move(row, e.target.value);
                      e.target.value = "";
                    }}
                    className="min-w-0 flex-1 border border-[#d5dde3] bg-white px-1 py-1 text-[15px] font-bold"
                  >
                    <option value="">نقل لغرفة...</option>
                    {rooms
                      .filter((r) => r.id !== row.room_id)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                  </select>
                  <button
                    onClick={() => remove(row)}
                    disabled={busy}
                    className="shrink-0 px-3 py-1 text-[15px] font-extrabold text-white disabled:opacity-50"
                    style={{ background: "#cc0000" }}
                  >
                    مسح
                  </button>
                </div>
              </div>
            ))
          )}

          <div className="mt-1 text-[13px] font-bold leading-relaxed text-gray-500">
            النوت بيدخل من شاشة الدخول باسمه وكلمة المرور اللي كتبتها، وجوه الغرفة عنده صلاحيات
            الماستر (طرد، حظر، مسح المحادثة...). مسحه هنا نهائي ومش بيرجع.
          </div>
          <div className="mt-1 text-[13px] font-bold" style={{ color: BRAND }}>
            لون الاسم في الغرفة برتقالي.
          </div>
        </div>
      )}
    </div>
  );
}
