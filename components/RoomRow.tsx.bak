"use client";

import Link from "next/link";
import type { Room } from "@/lib/types";

// صف الغرفة — مطابق لشكل لقانا:
// دايرة دهبي فيها نجمة للغرفة المميزة · دايرة ماڤ فيها رمز أشخاص للغرفة العادية
// الاسم في النص — النجمة والعدد على الشمال (في العربي)
export default function RoomRow({ room }: { room: Room }) {
  const featured = !!room.is_vip;
  const rated = (room.stars ?? 0) > 0;

  return (
    <div className="ac-room-row">
      <Link href={`/room/${room.id}`} className="flex min-w-0 flex-1 items-center gap-1.5">
        <span aria-hidden className={`ac-room-badge ${featured ? "gold" : "mauve"}`}>
          {featured ? (
            <svg viewBox="0 0 24 24" fill="#fff">
              <path d="M12 2.6l2.9 6.1 6.7.95-4.9 4.65 1.2 6.6L12 17.6l-5.9 3.3 1.2-6.6L2.4 9.65l6.7-.95z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="#fff">
              <circle cx="9" cy="7.6" r="3.1" />
              <path d="M2.8 18.4c0-3.1 2.7-5.1 6.2-5.1s6.2 2 6.2 5.1v.9H2.8v-.9z" />
              <circle cx="17.1" cy="8.4" r="2.4" />
              <path d="M16.6 13.3c2.6.2 4.6 2 4.6 4.5v1.5h-4.2v-.9c0-1.9-.6-3.5-1.6-4.6l1.2-.5z" />
            </svg>
          )}
        </span>

        <span className="ac-room-name">{room.name}</span>

        <span className="ac-room-side">
          <svg
            viewBox="0 0 24 24"
            className="ac-star"
            fill={rated ? "#FCBC00" : "none"}
            stroke={rated ? "#8A5A00" : "#4A5560"}
            strokeWidth={rated ? 1.2 : 1.6}
            strokeLinejoin="round"
          >
            <path d="M12 3.2l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.6l6.1-.9L12 3.2z" />
          </svg>
          <span className="ac-room-count">{room.online_users}</span>
        </span>
      </Link>
    </div>
  );
}
