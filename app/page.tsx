import { createClient } from "@/utils/supabase/server";
import AppHeader from "@/components/AppHeader";
import AutoRefresh from "@/components/AutoRefresh";
import RoomRow from "@/components/RoomRow";
import TotalsBar from "@/components/TotalsBar";
import type { Room } from "@/lib/types";

export const dynamic = "force-dynamic";

// الشاشة الأولى: قايمة الغرف — نفس شكل برنامج لقانا
export default async function Page() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("rooms_with_counts")
    .select("*")
    .order("online_users", { ascending: false })
    .order("name")
    .limit(200);

  const rooms = (data ?? []) as Room[];
  const totalUsers = rooms.reduce((n, r) => n + (r.online_users ?? 0), 0);

  return (
    <main className="pb-24">
      <AppHeader />
      <AutoRefresh seconds={20} />

      {error ? (
        <div className="p-6 text-center text-red-600">
          تعذر تحميل الغرف. تأكد من تشغيل ملف supabase/schema.sql في Supabase.
          <div className="mt-2 text-xs text-gray-500" dir="ltr">
            {error.message}
          </div>
        </div>
      ) : rooms.length === 0 ? (
        <div className="py-10 text-center text-gray-400">لا توجد غرف بعد</div>
      ) : (
        rooms.map((r) => <RoomRow key={r.id} room={r} />)
      )}

      <TotalsBar users={totalUsers} rooms={rooms.length} />
    </main>
  );
}
