import { createClient } from "@/utils/supabase/server";

export type SessionInfo = {
  room_id: string;
  username: string;
  role: string;
  avatar: string;
  allow_guest_mic: boolean;
  mic_seats: number;
  can_drop: boolean;
  muted?: boolean;
};

export const STAFF = ["master", "master_f", "s_admin", "admin"];

export const lkConfig = () => {
  const url = process.env.NEXT_PUBLIC_LIVEKIT_URL;
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  return url && key && secret ? { url, key, secret } : null;
};

// يسجّل حالة المايك في قاعدة البيانات (للعداد) — لا يفشل الطلب لو تعذّر
export async function micRpc(fn: string, token: string): Promise<unknown> {
  const { data } = await createClient().rpc(fn, { p_token: token });
  return data;
}

export const lkRoomName = (roomId: string) => `room-${roomId}`;

// يتحقق من توكن جلسة الدردشة ويرجع بيانات المستخدم (أو null)
export async function getSessionInfo(token: unknown): Promise<SessionInfo | null> {
  if (typeof token !== "string" || !/^[0-9a-f-]{36}$/i.test(token)) return null;
  const { data } = await createClient().rpc("session_info", { p_token: token });
  return (data as SessionInfo | null) ?? null;
}
