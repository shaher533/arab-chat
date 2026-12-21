"use client";

import LoginSheet from "@/components/LoginSheet";
import type { Room } from "@/lib/types";

// معاينة شاشة الدخول للغرفة
const demoRoom: Room = {
  id: "preview-room",
  category_id: "c",
  name: "One Million Unlimited",
  is_vip: true,
  max_users: 100,
  allow_guest_mic: false,
  allow_guest_chat: true,
  mic_seats: 1,
  online_users: 4,
  stars: 5,
};

export default function PreviewLoginPage() {
  return (
    <div className="relative min-h-[100dvh] bg-[#8a8a8a]">
      <LoginSheet room={demoRoom} onSuccess={() => {}} onCancel={() => {}} />
    </div>
  );
}
