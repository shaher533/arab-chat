import Link from "next/link";
import { createClient } from "@/utils/supabase/server";
import AppHeader from "@/components/AppHeader";
import AutoRefresh from "@/components/AutoRefresh";
import CategoryIcon from "@/components/CategoryIcon";
import TotalsBar from "@/components/TotalsBar";
import type { Category } from "@/lib/types";

export const dynamic = "force-dynamic";

// الأقسام والدول (زي شاشة الدول في لقانا)
export default async function CategoriesPage() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("category_stats")
    .select("*")
    .order("sort_order");

  const categories = (data ?? []) as Category[];
  const totalUsers = categories.reduce((n, c) => n + c.users_count, 0);
  const totalRooms = categories.reduce((n, c) => n + c.rooms_count, 0);

  return (
    <main className="pb-24">
      <AppHeader title="الأقسام" backHref="/" />
      <AutoRefresh seconds={20} />

      {error ? (
        <div className="p-6 text-center text-red-600">
          تعذر تحميل الأقسام. تأكد من تشغيل ملف supabase/schema.sql في Supabase.
          <div className="mt-2 text-xs text-gray-500" dir="ltr">
            {error.message}
          </div>
        </div>
      ) : categories.length === 0 ? (
        <div className="py-10 text-center text-gray-400">لا توجد أقسام بعد</div>
      ) : (
        categories.map((c) => (
          <Link
            key={c.id}
            href={`/category/${c.id}`}
            className="flex items-center gap-3 border-b border-[#ededed] bg-white px-3 py-2 active:bg-gray-100"
          >
            <CategoryIcon cat={c} />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-xl font-extrabold text-black">{c.name}</div>
              <div className="flex items-center gap-2 text-base font-bold text-gray-500">
                <span>{c.users_count} مستخدم</span>
                <span className="grayscale opacity-60">👥</span>
                <span>{c.rooms_count} غرفة</span>
                <span className="grayscale opacity-60">💬</span>
              </div>
            </div>
          </Link>
        ))
      )}

      <TotalsBar users={totalUsers} rooms={totalRooms} />
    </main>
  );
}
