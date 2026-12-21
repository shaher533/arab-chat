import { notFound } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import AppHeader from "@/components/AppHeader";
import AutoRefresh from "@/components/AutoRefresh";
import RoomRow from "@/components/RoomRow";
import TotalsBar from "@/components/TotalsBar";
import type { Category, Room } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CategoryPage({ params }: { params: { id: string } }) {
  const supabase = createClient();

  const { data: cat } = await supabase
    .from("category_stats")
    .select("*")
    .eq("id", params.id)
    .maybeSingle();
  if (!cat) notFound();

  const { data } = await supabase
    .from("rooms_with_counts")
    .select("*")
    .eq("category_id", params.id)
    .order("online_users", { ascending: false })
    .order("name");

  const rooms = (data ?? []) as Room[];
  const category = cat as Category;

  return (
    <main className="pb-24">
      <AppHeader title={category.name} backHref="/" />
      <AutoRefresh seconds={15} />

      {rooms.length === 0 ? (
        <div className="py-10 text-center text-gray-400">لا توجد غرف في هذا القسم</div>
      ) : (
        rooms.map((r) => <RoomRow key={r.id} room={r} />)
      )}

      <TotalsBar users={category.users_count} rooms={category.rooms_count} />
    </main>
  );
}
