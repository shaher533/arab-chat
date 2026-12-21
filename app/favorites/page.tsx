"use client";

import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import RoomRow from "@/components/RoomRow";
import { createClient } from "@/utils/supabase/client";
import { getFavorites } from "@/lib/storage";
import type { Room } from "@/lib/types";

export default function FavoritesPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ids = getFavorites();
    if (ids.length === 0) {
      setLoading(false);
      return;
    }
    createClient()
      .from("rooms_with_counts")
      .select("*")
      .in("id", ids)
      .then(({ data }) => {
        setRooms((data ?? []) as Room[]);
        setLoading(false);
      });
  }, []);

  return (
    <main className="pb-20">
      <AppHeader title="المفضلة" />
      {loading ? (
        <div className="py-10 text-center text-gray-400">جاري التحميل...</div>
      ) : rooms.length === 0 ? (
        <div className="px-6 py-16 text-center text-gray-400">
          لا توجد غرف مفضلة بعد.
          <br />
          اضغط على النجمة بجانب أي غرفة لإضافتها هنا.
        </div>
      ) : (
        rooms.map((r) => <RoomRow key={r.id} room={r} />)
      )}
    </main>
  );
}
