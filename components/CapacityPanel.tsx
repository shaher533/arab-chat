"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { Session } from "@/lib/types";

// حدود السعة والرتب لكل نوع غرفة (مميزة / ذهبية / فضية)
type Row = { role: string; label: string; quota: number | null; accounts: number; online: number };
type Limits = {
  tier: string;
  capacity: number;
  can_manage: boolean;
  total_online: number;
  roles: Row[];
};

const TIERS: { id: string; label: string; color: string }[] = [
  { id: "plain", label: "عادية", color: "#6E6E6E" },
  { id: "silver", label: "فضية", color: "#9AA3AB" },
  { id: "gold", label: "ذهبية", color: "#F0B000" },
  { id: "featured", label: "مميزة", color: "#C86D98" },
];

export default function CapacityPanel({ session }: { session: Session | null }) {
  const supabase = createClient();
  const [data, setData] = useState<Limits | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!session) return;
    const { data: d, error } = await supabase.rpc("room_limits", { p_token: session.token });
    if (error) return;
    if (d && typeof d === "object") setData(d as Limits);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  if (!data) return null;

  const tier = TIERS.find((t) => t.id === data.tier) ?? TIERS[0];

  const setTier = async (next: string) => {
    if (!session || next === data.tier) return;
    setBusy(true);
    setMsg("");
    const { data: d, error } = await supabase.rpc("room_set_tier", {
      p_token: session.token,
      p_tier: next,
    });
    setBusy(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    if (d && typeof d === "object") setData(d as Limits);
    setMsg("تم تغيير نوع الغرفة");
  };

  return (
    <div dir="rtl" className="mt-3 border-t-4 border-[#4a9fd4] bg-white">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2.5 text-start"
      >
        <span className="text-[19px] font-extrabold text-[#2b6f9e]">
          السعة والحدود — {tier.label}
          {data.capacity ? ` · ${data.total_online}/${data.capacity}` : ""}
        </span>
        <span className="text-[18px] font-bold text-gray-500">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="px-3 pb-3">
          {msg && <div className="mb-2 bg-[#f4f4f4] px-2 py-1 text-[15px] font-bold text-[#333]">{msg}</div>}

          {data.tier === "plain" ? (
            <div className="mb-2 text-[15px] font-bold text-gray-600">
              الغرفة عادية — من غير حدود رتب.
            </div>
          ) : (
            <div className="mb-2 text-[15px] font-bold text-gray-600">
              سعة الغرفة {data.capacity} · متصل دلوقتي {data.total_online}
            </div>
          )}

          {data.roles.map((r) => {
            const pct = r.quota ? Math.min(100, Math.round((r.accounts / r.quota) * 100)) : 0;
            const full = r.quota !== null && r.accounts >= r.quota;
            return (
              <div key={r.role} className="mb-2">
                <div className="flex items-center justify-between text-[15px] font-extrabold">
                  <span>{r.label}</span>
                  <span dir="ltr" className={full ? "text-[#cc0000]" : "text-[#333]"}>
                    {r.accounts}
                    {r.quota !== null ? ` / ${r.quota}` : " / بلا حد"}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full bg-[#ececec]">
                  <div
                    className="h-2"
                    style={{
                      width: `${r.quota ? pct : 0}%`,
                      background: full ? "#cc0000" : "#4a9fd4",
                    }}
                  />
                </div>
                <div className="mt-0.5 text-[13px] font-bold text-gray-500">
                  متصل دلوقتي: {r.online}
                </div>
              </div>
            );
          })}

          {data.can_manage && (
            <div className="mt-2">
              <div className="mb-1 text-[15px] font-extrabold">نوع الغرفة</div>
              <div className="flex flex-wrap gap-2">
                {TIERS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTier(t.id)}
                    disabled={busy || t.id === data.tier}
                    className="px-3 py-1 text-[15px] font-extrabold text-white disabled:opacity-40"
                    style={{ background: t.color }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
