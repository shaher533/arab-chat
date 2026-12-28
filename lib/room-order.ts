// ترتيب الغرف — القاعدة (آخر تعليمات الماستر):
// ١) الغرف المميزة فوق أي غرفة عادية، دايمًا.
// ٢) بعد كده الأكثر مشغولية دلوقتي (online_users) فوق — جوه المميزة وجوه العادية بنفس القاعدة.
// ٣) لو عدد الموجودين متساوي، بيمشي ترتيب الأونر اليدوي (sort_order) اللي بيتحفظ في الفيو rooms_order.
// ٤) ولو مفيش ترتيب محفوظ، أبجدي بالعربي.
export type OrderMap = Record<string, number>;

type Sortable = { id: string; name: string; is_vip?: boolean | null; online_users?: number | null };

const isVip = (r: Sortable) => (r.is_vip ? 1 : 0);
const live = (r: Sortable) => (typeof r.online_users === "number" ? r.online_users : 0);

export function applyOrder<T extends Sortable>(rows: T[], order: OrderMap): T[] {
  return [...rows].sort(
    (a, b) =>
      isVip(b) - isVip(a) ||
      live(b) - live(a) ||
      (order[a.id] ?? 9999) - (order[b.id] ?? 9999) ||
      a.name.localeCompare(b.name, "ar")
  );
}

export async function loadRoomOrder(supabase: any): Promise<OrderMap> {
  for (const table of ["rooms_order", "rooms"]) {
    const { data, error } = await supabase.from(table).select("id, sort_order");
    if (!error && data && data.length) {
      const map: OrderMap = {};
      (data as { id: string; sort_order: number | null }[]).forEach((r) => {
        map[r.id] = r.sort_order ?? 9999;
      });
      return map;
    }
  }
  return {};
}
