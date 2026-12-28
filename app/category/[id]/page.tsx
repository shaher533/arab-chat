import { notFound } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import AppHeader from "@/components/AppHeader";
import AutoRefresh from "@/components/AutoRefresh";
import RoomRow from "@/components/RoomRow";
import TotalsBar from "@/components/TotalsBar";
import { getLang } from "@/lib/lang-server";
import { translate } from "@/lib/i18n";
import { applyOrder, loadRoomOrder } from "@/lib/room-order";
import type { Category, Room } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CategoryPage({ params }: { params: { id: string } }) {
  const lang = getLang();
  const t = (k: string) => translate(lang, k);
  const supabase = createClient();

  const { data: cat } = await supabase.from("category_stats").select("*").eq("id", params.id).maybeSingle();
  if (!cat) notFound();

  const [{ data }, order] = await Promise.all([
    supabase.from("rooms_with_counts").select("*").eq("category_id", params.id),
    loadRoomOrder(supabase),
  ]);

  // ترتيب الغرف اللي الماستر ظبطه من لوحة الأونر (sort_order) وبعده أبجدي
  const rooms = applyOrder((data ?? []) as Room[], order);
  const category = cat as Category;

  return (
    <main className="ac-page ac-page-pad">
      <AppHeader title={category.name} backHref="/" />
      <AutoRefresh seconds={15} />

      <div className="ac-list">
        {rooms.length === 0 ? (
          <div className="py-10 text-center text-gray-400">{t("noRoomsInCategory")}</div>
        ) : (
          rooms.map((r) => <RoomRow key={r.id} room={r} />)
        )}
      </div>

      <TotalsBar users={category.users_count} rooms={category.rooms_count} />
    </main>
  );
}
