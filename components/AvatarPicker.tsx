"use client";

import Avatar from "./Avatar";

// صفوف الإيموجي (ورد/قلوب/تاج/حيوانات) — إيموجي النظام زي ما هي
export const EMOJI_AVATARS: string[] = [
  "🌸", "❤️", "💖", "⭐", "👑", "👽", "🐷", "🧐", "💍",
  "💎", "💀", "🎵", "🐰", "☕", "🍵", "🦋", "🐱", "🌹",
];

// الوجوه: ٢٧ صورة مقصوصة من شيت لقانا نفسه (public/avatars/p_01..p_27)
export const FACE_AVATARS: string[] = Array.from({ length: 27 }, (_, i) => `p${i + 1}`);

// شيت اختيار الصورة: ٩ أعمدة (٥ صفوف زي لقانا)، scroll جوه الشيت، والاختيار بيقفل الشيت
export default function AvatarPicker({
  value,
  onPick,
}: {
  value: string;
  onPick: (v: string) => void;
}) {
  const cell = (selected: boolean) =>
    `flex aspect-square w-full items-center justify-center rounded ${
      selected ? "ring-2 ring-[#cc709d]" : ""
    }`;

  return (
    <div className="mx-3 mt-2 max-h-[40dvh] overflow-y-auto border border-[#e2e2e2] bg-white p-1.5">
      <div className="grid grid-cols-9 gap-1">
        {EMOJI_AVATARS.map((e, i) => (
          <button
            key={`${e}-${i}`}
            type="button"
            onClick={() => onPick(e)}
            aria-label="اختيار صورة"
            className={`${cell(e === value)} text-[26px] leading-none`}
          >
            <span>{e}</span>
          </button>
        ))}
        {FACE_AVATARS.map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => onPick(a)}
            aria-label="اختيار صورة"
            className={`${cell(a === value)} overflow-hidden`}
          >
            <Avatar id={a} className="ac-av-full" />
          </button>
        ))}
      </div>
    </div>
  );
}
