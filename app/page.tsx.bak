import Link from "next/link";
import { createClient } from "@/utils/supabase/server";
import AppHeader from "@/components/AppHeader";
import AutoRefresh from "@/components/AutoRefresh";
import CategoryIcon from "@/components/CategoryIcon";
import TotalsBar from "@/components/TotalsBar";
import { getLang } from "@/lib/lang-server";
import { translate } from "@/lib/i18n";
import type { Category } from "@/lib/types";

export const dynamic = "force-dynamic";

// الشاشة الأولى: الغرف المميزة + الأقسام والدول (زي لقانا)
export default async function Page() {
  const lang = getLang();
  const t = (k: string, v?: Record<string, string | number>) => translate(lang, k, v);
  const supabase = createClient();

  const [catsRes, vipRes] = await Promise.all([
    supabase.from("category_stats").select("*").order("sort_order"),
    supabase.from("rooms_with_counts").select("id,online_users").eq("is_vip", true).limit(500),
  ]);

  const categories = (catsRes.data ?? []) as Category[];
  const vipRooms = (vipRes.data ?? []) as { id: string; online_users: number }[];
  const vipUsers = vipRooms.reduce((n, r) => n + (r.online_users ?? 0), 0);

  const totalUsers = categories.reduce((n, c) => n + c.users_count, 0) || vipUsers;
  const totalRooms = categories.reduce((n, c) => n + c.rooms_count, 0) || vipRooms.length;

  return (
    <main className="ac-page ac-page-pad">
      <AppHeader />
      <AutoRefresh seconds={20} />

      <div className="ac-list">
        {catsRes.error ? (
          <div className="p-6 text-center text-red-600">
            {t("loadFailed")}
            <div className="mt-2 text-xs text-gray-500" dir="ltr">
              {catsRes.error.message}
            </div>
          </div>
        ) : (
          <>
            {/* الغرف المميزة */}
            <Link href="/featured" className="ac-room-row" style={{ paddingBlock: 6 }}>
              <span aria-hidden className="ac-room-badge gold">
                <svg viewBox="0 0 24 24" fill="#fff">
                  <path d="M12 2.6l2.9 6.1 6.7.95-4.9 4.65 1.2 6.6L12 17.6l-5.9 3.3 1.2-6.6L2.4 9.65l6.7-.95z" />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-lg font-extrabold text-[#111]">{t("featuredRooms")}</div>
                <div className="flex items-center gap-2 text-sm font-bold text-gray-500">
                  <span>{t("roomsCount", { n: vipRooms.length })}</span>
                  <span>{t("usersCount", { n: vipUsers })}</span>
                </div>
              </div>
              <span className="shrink-0 text-2xl leading-none text-gray-400">‹</span>
            </Link>

            {/* الأقسام والدول */}
            {categories.map((c) => (
              <Link key={c.id} href={`/category/${c.id}`} className="ac-room-row" style={{ paddingBlock: 6 }}>
                <CategoryIcon cat={c} size={34} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-lg font-extrabold text-[#111]">{c.name}</div>
                  <div className="flex items-center gap-2 text-sm font-bold text-gray-500">
                    <span>{t("roomsCount", { n: c.rooms_count })}</span>
                    <span>{t("usersCount", { n: c.users_count })}</span>
                  </div>
                </div>
                <span className="shrink-0 text-2xl leading-none text-gray-400">‹</span>
              </Link>
            ))}

            {categories.length === 0 && (
              <div className="py-10 text-center text-gray-400">{t("noCategories")}</div>
            )}
          </>
        )}
      </div>

      <TotalsBar users={totalUsers} rooms={totalRooms} />
    </main>
  );
}
