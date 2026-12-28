"use client";

import { useEffect, useRef, useState } from "react";
import AppHeader from "@/components/AppHeader";
import RoomRow from "@/components/RoomRow";
import { useI18n } from "@/components/LangProvider";
import { createClient } from "@/utils/supabase/client";
import { applyOrder, loadRoomOrder } from "@/lib/room-order";
import type { Room } from "@/lib/types";

export default function SearchPage() {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(false);
  // ترتيب الغرف اللي الماستر ظبطه (sort_order) — بيتحمّل مرة واحدة
  const ordRef = useRef<Record<string, number>>({});

  useEffect(() => {
    loadRoomOrder(createClient()).then((map) => {
      ordRef.current = map;
    });
  }, []);

  useEffect(() => {
    const term = q.trim().replace(/[%,()]/g, "");
    if (term.length < 2) {
      setRooms([]);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      const { data } = await createClient()
        .from("rooms_with_counts")
        .select("*")
        .ilike("name", `%${term}%`)
        .limit(40);
      setRooms(applyOrder((data ?? []) as Room[], ordRef.current));
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);

  return (
    <main className="ac-page ac-page-pad-nav">
      <AppHeader title={t("search")} />
      <div className="border-b bg-white p-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("searchRoom")}
          className="h-11 w-full rounded-full border border-gray-300 px-4 text-lg outline-none focus:border-[#CA6D9C]"
        />
      </div>
      <div className="ac-list">
        {loading ? (
          <div className="py-8 text-center text-gray-400">{t("searching")}</div>
        ) : q.trim().length >= 2 && rooms.length === 0 ? (
          <div className="py-8 text-center text-gray-400">{t("noResults")}</div>
        ) : (
          rooms.map((r) => <RoomRow key={r.id} room={r} />)
        )}
      </div>
    </main>
  );
}
