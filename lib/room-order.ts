// ترتيب الغرف — الترتيب اللي الماستر بيظبطه من لوحة الأونر (عمود sort_order).
// بنقرأه من الفيو rooms_order (بيتقرأ للزوار) ولو مش موجود بنجرّب جدول rooms.
export type OrderMap = Record<string, number>;

// ترتيب صفوف الغرف: sort_order الأول وبعده أبجدي
export function applyOrder<T extends { id: string; name: string }>(rows: T[], order: OrderMap): T[] {
  return [...rows].sort(
    (a, b) => (order[a.id] ?? 9999) - (order[b.id] ?? 9999) || a.name.localeCompare(b.name, "ar")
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
