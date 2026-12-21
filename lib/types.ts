export type Category = {
  id: string;
  name: string;
  icon_type: string; // flag | star | book
  flag: string | null;
  flag_code: string | null;
  sort_order: number;
  rooms_count: number;
  users_count: number;
};

export type Room = {
  id: string;
  category_id: string;
  name: string;
  is_vip: boolean;
  max_users: number;
  allow_guest_mic: boolean;
  allow_guest_chat: boolean;
  mic_seats: number;
  online_users: number;
  stars?: number; // تقييم الغرفة من 0 لـ5 (اختياري)
};

export type Message = {
  id: string;
  room_id: string;
  sender_name: string;
  sender_role: string;
  sender_avatar: string;
  content: string;
  text_color: string;
  created_at: string;
};

export type Session = {
  token: string;
  username: string;
  role: string;
  avatar: string;
};

export type OnlineUser = {
  username: string;
  role: string;
  avatar: string;
  status?: string | null;
};

export type PrivateMsg = {
  id: string;
  from_name: string;
  content: string;
  created_at: string;
};
