"use client";

import Link from "next/link";
import type { Room } from "@/lib/types";

// صف الغرفة — مطابق لبرنامج لقانا:
// يمين: الغرف المميزة دايرة ذهبية فيها فقاعة كلام · الغرف العادية دايرة بمبي فيها رمز شخصين
// النص: اسم الغرفة — شمال: نجمة (ذهبية لو الغرفة مفعّلة، رمادية لو لأ) + الرقم
export default function RoomRow({ room }: { room: Room }) {
  const featured = !!room.is_vip;
  const rated = (room.stars ?? 0) > 0;

  return (
    <div className="flex h-[46px] items-center border-b border-[#f0f0f0] bg-white px-2">
      <Link href={`/room/${room.id}`} className="flex min-w-0 flex-1 items-center gap-2">
        <span
          aria-hidden
          className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full ${
            featured ? "bg-[#e8b21f]" : "bg-[#c2749a]"
          }`}
        >
          {featured ? (
            // فقاعة كلام — الغرفة المميزة
            <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] text-white" fill="currentColor">
              <path d="M4 3.5h16a1.2 1.2 0 0 1 1.2 1.2v10.1a1.2 1.2 0 0 1-1.2 1.2H9.7l-4.3 3.5a.6.6 0 0 1-1-.47V4.7A1.2 1.2 0 0 1 4 3.5z" />
              <g fill="#e8b21f">
                <circle cx="8.3" cy="9.4" r="1.25" />
                <circle cx="12" cy="9.4" r="1.25" />
                <circle cx="15.7" cy="9.4" r="1.25" />
              </g>
            </svg>
          ) : (
            // رمز شخصين — الغرفة العادية
            <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] text-white" fill="currentColor">
              <circle cx="9" cy="7.6" r="3.1" />
              <path d="M2.8 18.4c0-3.1 2.7-5.1 6.2-5.1s6.2 2 6.2 5.1v.9H2.8v-.9z" />
              <circle cx="17.1" cy="8.4" r="2.4" />
              <path d="M16.6 13.3c2.6.2 4.6 2 4.6 4.5v1.5h-4.2v-.9c0-1.9-.6-3.5-1.6-4.6l1.2-.5z" />
            </svg>
          )}
        </span>

        <span className="min-w-0 flex-1 truncate text-center text-[17px] font-extrabold text-[#111]">
          {room.name}
        </span>

        <span className="flex shrink-0 items-center gap-1">
          <svg
            viewBox="0 0 24 24"
            className={`h-[19px] w-[19px] ${rated ? "text-[#f5b301]" : "text-[#c9c9c9]"}`}
            fill={rated ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth={rated ? 0 : 1.7}
          >
            <path d="M12 3.2l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.6l6.1-.9L12 3.2z" />
          </svg>
          <span className="w-[16px] text-center text-[15px] font-bold text-[#111]">
            {room.online_users}
          </span>
        </span>
      </Link>
    </div>
  );
}
