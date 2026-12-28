"use client";

import Avatar from "./Avatar";

// صور الأفاتار الحقيقية (منسوخة من فيديو لقانا)
export const REAL_AVATARS = ["default", "face", "butterfly", "butterfly2", "star"];

// إيموجي النظام — بنفس ترتيب شيت لقانا: إيموجي الأول وبعدين الوشوش
export const EMOJI_AVATARS: string[] = [
  "🌸", "❤️", "💖", "⭐", "👑", "👽", "🐷", "🧐", "💍",
  "💎", "💀", "🎵", "🐰", "☕", "🍵", "🦋", "🐱", "🌹",
  "👧", "👦", "🧒", "👩", "👱‍♀️", "👨", "👩‍🦰", "👦‍🦱", "👧",
  "🧕", "🧕", "👦", "👨", "👦", "👳‍♂️", "🧕", "🧕", "🧕",
  "👵", "👴", "👴", "👨‍🦳", "🕶️", "🧔", "👨‍🦱", "👨‍🎤", "👩‍🦱",
];

// شيت اختيار الصورة: ٩ أعمدة، scroll جوه الشيت، والاختيار بيقفل الشيت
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
        {REAL_AVATARS.map((a) => (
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
