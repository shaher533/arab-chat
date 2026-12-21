"use client";

import AppHeader from "@/components/AppHeader";
import RoomRow from "@/components/RoomRow";
import TotalsBar from "@/components/TotalsBar";
import type { Room } from "@/lib/types";

// صفحة معاينة: شكل قايمة الغرف ببيانات تجريبية (نفس ترتيب الغرف في برنامج لقانا)
const mk = (id: string, name: string, online: number, vip: boolean, stars: number): Room => ({
  id,
  category_id: "c",
  name,
  is_vip: vip,
  max_users: 100,
  allow_guest_mic: false,
  allow_guest_chat: true,
  mic_seats: 1,
  online_users: online,
  stars,
});

const sample: Room[] = [
  mk("p1", "«»¤آلـيـــام وعــدت«¤»", 12, true, 1),
  mk("p2", "الحــــيــاه حــــلوه", 11, true, 0),
  mk("p3", "اسـ*ـمـه ايـ*ـه", 8, true, 1),
  mk("p4", "◕‿↺ حـكـايـات الـعـرب ↺‿◕", 13, true, 1),
  mk("p5", "Igana . شباب و صبايا لقانا", 12, false, 0),
  mk("p6", "♪ همـس المـطـر ♪", 16, true, 1),
  mk("p7", "HAMAST_70B", 4, true, 1),
  mk("p8", "❤️ حـكـايـتـنـا سـر لـلـمـتـعـه ❤️", 10, true, 1),
  mk("p9", "لـقـاء الـحـبـايـب", 9, false, 0),
  mk("p10", "❤️ كوكب العظماء ❤️", 3, true, 0),
  mk("p11", "❤️ ما أجمل إلقاء ❤️", 3, true, 0),
  mk("p12", "Ladies and modys", 4, true, 0),
  mk("p13", "وعد العيون", 2, true, 0),
  mk("p14", "قـلـوب مـنـسـيـه", 2, true, 1),
  mk("p15", "روم لاكس CLASSIC", 6, false, 1),
];

export default function PreviewPage() {
  return (
    <main className="pb-24">
      <AppHeader />
      {sample.map((r) => (
        <RoomRow key={r.id} room={r} />
      ))}
      <TotalsBar users={2271} rooms={219} />
    </main>
  );
}
