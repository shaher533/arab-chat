"use client";

import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import RoomRow from "@/components/RoomRow";
import { useI18n } from "@/components/LangProvider";
import { createClient } from "@/utils/supabase/client";
import { getFavorites } from "@/lib/storage";
import { applyOrder, loadRoomOrder } from "@/lib/room-order";
import type { Room } from "@/lib/types";

export default function FavoritesPage() {
  const { t } = useI18n();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ids = getFavorites();
    if (ids.length === 0) {
      setLoading(false);
      return;
    }
    const supabase = createClient();
    Promise.all([
      supabase.from("rooms_with_counts").select("*").in("id", ids),
      loadRoomOrder(supabase),
    ]).then(([{ data }, order]) => {
      setRooms(applyOrder((data ?? []) as Room[], order));
      setLoading(false);
    });
  }, []);

  return (
    <main className="ac-page ac-page-pad-nav">
      <AppHeader title={t("favorites")} />
      <div className="ac-list">
        {loading ? (
          <div className="py-10 text-center text-gray-400">{t("loading")}</div>
        ) : rooms.length === 0 ? (
          <div className="px-6 py-16 text-center text-gray-400">
            {t("noFavRooms")}
            <br />
            {t("favHint")}
          </div>
        ) : (
          rooms.map((r) => <RoomRow key={r.id} room={r} />)
        )}
      </div>
    </main>
  );
}
