import { createClient } from "@/utils/supabase/server";
import AppHeader from "@/components/AppHeader";
import AutoRefresh from "@/components/AutoRefresh";
import RoomRow from "@/components/RoomRow";
import { getLang } from "@/lib/lang-server";
import { translate } from "@/lib/i18n";
import { applyOrder, loadRoomOrder } from "@/lib/room-order";
import type { Room } from "@/lib/types";

export const dynamic = "force-dynamic";

// الغرف المميزة
export default async function FeaturedPage() {
  const lang = getLang();
  const t = (k: string) => translate(lang, k);
  const supabase = createClient();
  const [roomsRes, order] = await Promise.all([
    supabase.from("rooms_with_counts").select("*").eq("is_vip", true).limit(200),
    loadRoomOrder(supabase),
  ]);

  const rooms = applyOrder((roomsRes.data ?? []) as Room[], order);

  return (
    <main className="ac-page ac-page-pad-nav">
      <AppHeader title={t("featuredRooms")} backHref="/" />
      <AutoRefresh seconds={15} />

      <div className="ac-list">
        {rooms.length === 0 ? (
          <div className="py-10 text-center text-gray-400">{t("noRooms")}</div>
        ) : (
          rooms.map((r) => <RoomRow key={r.id} room={r} />)
        )}
      </div>
    </main>
  );
}
