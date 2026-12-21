"use client";

import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import RoomRow from "@/components/RoomRow";
import { createClient } from "@/utils/supabase/client";
import type { Room } from "@/lib/types";

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const term = q.trim().replace(/[%,()]/g, "");
    if (term.length < 2) {
      setRooms([]);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      const { data } = await createClient()
        .from("rooms_with_counts")
        .select("*")
        .ilike("name", `%${term}%`)
        .order("online_users", { ascending: false })
        .limit(40);
      setRooms((data ?? []) as Room[]);
      setLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <main className="pb-20">
      <AppHeader title="بحث" />
      <div className="border-b bg-white p-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث عن غرفة..."
          className="h-11 w-full rounded-full border border-gray-300 px-4 text-lg outline-none focus:border-[#C86D98]"
        />
      </div>
      {loading ? (
        <div className="py-8 text-center text-gray-400">جاري البحث...</div>
      ) : q.trim().length >= 2 && rooms.length === 0 ? (
        <div className="py-8 text-center text-gray-400">لا توجد نتائج</div>
      ) : (
        rooms.map((r) => <RoomRow key={r.id} room={r} />)
      )}
    </main>
  );
}
