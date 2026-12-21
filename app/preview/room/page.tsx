"use client";

import RoomClient from "@/components/RoomClient";
import type { Message, OnlineUser, Room, Session } from "@/lib/types";

// معاينة شاشة الغرفة ببيانات تجريبية (من غير قاعدة بيانات)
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

const demoSession: Session = {
  token: "demo-token",
  username: "شاهر",
  role: "master",
  avatar: "a0",
};

const demoOnline: OnlineUser[] = [
  { username: "One Million", role: "master", avatar: "a3" },
  { username: "ÁrMaDa", role: "s_admin", avatar: "a7" },
  { username: "رمــوشــه", role: "master_f", avatar: "b2" },
  { username: "الموظف", role: "admin", avatar: "a11" },
  { username: "ninaw", role: "registered", avatar: "b8" },
  { username: "محمود", role: "registered", avatar: "a5" },
  { username: "won’t", role: "member", avatar: "b12" },
  { username: "Don’t", role: "member", avatar: "a9" },
  { username: "GPO", role: "member", avatar: "b5" },
  { username: "Bana", role: "guest", avatar: "a1" },
];

const now = Date.now();
const at = (i: number) => new Date(now - (10 - i) * 60000).toISOString();

const demoMessages: Message[] = [
  { id: "d0", room_id: demoRoom.id, sender_name: "قرنفل", sender_role: "system_join", sender_avatar: "", content: "قرنفل انضم الى الغرفة", text_color: "#1b5e20", created_at: at(0) },
  { id: "d1", room_id: demoRoom.id, sender_name: "One Million", sender_role: "master", sender_avatar: "a3", content: "كتاب أوفي من بعض البشر", text_color: "#111111", created_at: at(1) },
  { id: "d2", room_id: demoRoom.id, sender_name: "»•¹·ÁrMaDa·²•«", sender_role: "s_admin", sender_avatar: "a7", content: "مساء الخير للجميع", text_color: "#111111", created_at: at(2) },
  { id: "d3", room_id: demoRoom.id, sender_name: "رمــوشــه", sender_role: "master_f", sender_avatar: "b2", content: "اجمل من القمر", text_color: "#c2185b", created_at: at(3) },
  { id: "d4", room_id: demoRoom.id, sender_name: "عـــزالــي الــوزّاغ", sender_role: "member", sender_avatar: "b5", content: "هههههه الله يسعدك", text_color: "#ef6c00", created_at: at(4) },
  { id: "d5", room_id: demoRoom.id, sender_name: "••الموظف••", sender_role: "admin", sender_avatar: "a11", content: "منورين الغرفة", text_color: "#111111", created_at: at(5) },
  { id: "d6", room_id: demoRoom.id, sender_name: "ninaw", sender_role: "registered", sender_avatar: "b8", content: "أهلاً بيكم", text_color: "#ef6c00", created_at: at(6) },
  { id: "d7", room_id: demoRoom.id, sender_name: "محمود", sender_role: "registered", sender_avatar: "a5", content: "تسلم ايدك يا كبير", text_color: "#2e7d32", created_at: at(7) },
  { id: "d8", room_id: demoRoom.id, sender_name: "won’t", sender_role: "member", sender_avatar: "b12", content: "Absolutely STUNNING", text_color: "#303f9f", created_at: at(8) },
  { id: "d9", room_id: demoRoom.id, sender_name: "Don’t", sender_role: "member", sender_avatar: "a9", content: "Don’t mention it", text_color: "#d32f2f", created_at: at(9) },
];

export default function PreviewRoomPage({ searchParams }: { searchParams?: { panel?: string } }) {
  const panel = searchParams?.panel === "users" ? ("users" as const) : undefined;
  return <RoomClient room={demoRoom} demo={{ session: demoSession, messages: demoMessages, online: demoOnline, panel }} />;
}
