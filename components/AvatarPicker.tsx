"use client";

import Avatar from "./Avatar";

// كل الشبكة صور مقصوصة من شيت لقانا نفسه — مفيش إيموجي نظام
// i1..i18 = صفوف الإيموجي (i1 = الأفاتار الافتراضي "بدون صورة")
// p1..p27 = صفوف الوجوه
// c1..c6 = أعلام/شعارات في آخر الشيت: الأهلي، الزمالك، ريال، برشلونة، عقرب، أسد
export const ICON_AVATARS: string[] = Array.from({ length: 18 }, (_, i) => `i${i + 1}`);
export const FACE_AVATARS: string[] = Array.from({ length: 27 }, (_, i) => `p${i + 1}`);
export const CLUB_AVATARS: string[] = ["c1", "c2", "c3", "c4", "c5", "c6"];

// شيت اختيار الصورة: ٨ أعمدة × ٧ صفوف = ٥١ خانة، scroll جوه الشيت، والاختيار بيقفل الشيت
export default function AvatarPicker({
  value,
  onPick,
}: {
  value: string;
  onPick: (v: string) => void;
}) {
  const cell = (selected: boolean) =>
    `flex aspect-square w-full items-center justify-center overflow-hidden rounded ${
      selected ? "ring-2 ring-[#cc709d]" : ""
    }`;

  return (
    <div className="mx-3 mt-2 max-h-[40dvh] overflow-y-auto border border-[#e2e2e2] bg-white p-1.5">
      {/* dir=ltr عشان الترتيب يمشي شمال→يمين زي شيت لقانا بالحرف */}
      <div dir="ltr" className="grid grid-cols-8 gap-1">
        {[...ICON_AVATARS, ...FACE_AVATARS, ...CLUB_AVATARS].map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => onPick(a)}
            aria-label="اختيار صورة"
            className={cell(a === value)}
          >
            <Avatar id={a} className="ac-av-full" />
          </button>
        ))}
      </div>
    </div>
  );
}
