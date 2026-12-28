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

// الأقسام والدول (زي شاشة الدول في لقانا)
export default async function CategoriesPage() {
  const lang = getLang();
  const t = (k: string, v?: Record<string, string | number>) => translate(lang, k, v);
  const supabase = createClient();
  const { data, error } = await supabase.from("category_stats").select("*").order("sort_order");

  const categories = (data ?? []) as Category[];
  const totalUsers = categories.reduce((n, c) => n + c.users_count, 0);
  const totalRooms = categories.reduce((n, c) => n + c.rooms_count, 0);

  return (
    <main className="ac-page ac-page-pad">
      <AppHeader title={t("categories")} backHref="/" />
      <AutoRefresh seconds={20} />

      <div className="ac-list">
        {error ? (
          <div className="p-6 text-center text-red-600">
            {t("loadFailed")}
            <div className="mt-2 text-xs text-gray-500" dir="ltr">
              {error.message}
            </div>
          </div>
        ) : categories.length === 0 ? (
          <div className="py-10 text-center text-gray-400">{t("noCategories")}</div>
        ) : (
          categories.map((c) => (
            <Link
              key={c.id}
              href={`/category/${c.id}`}
              className="ac-room-row gap-3"
              style={{ paddingBlock: 6 }}
            >
              <CategoryIcon cat={c} size={44} />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-xl font-extrabold text-black">{c.name}</div>
                <div className="flex items-center gap-2 text-base font-bold text-gray-500">
                  <span>{t("usersCount", { n: c.users_count })}</span>
                  <span>{t("roomsCount", { n: c.rooms_count })}</span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>

      <TotalsBar users={totalUsers} rooms={totalRooms} />
    </main>
  );
}
