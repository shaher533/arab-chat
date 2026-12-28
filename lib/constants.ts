export const BRAND = "#C86D98";

export { AVATARS } from "./avatars";

export const TEXT_COLORS = [
  "#000000", "#d32f2f", "#c2185b", "#7b1fa2", "#303f9f",
  "#0277bd", "#00796b", "#2e7d32", "#ef6c00", "#5d4037",
];

// ألوان الرتب مطابقة لشاشة "حد الحسابات" في لقانا
export const ROLE_INFO: Record<string, { label: string; color: string }> = {
  note: { label: "نوت", color: "#F09010" },
  master: { label: "ماستر", color: "#cc0000" },
  master_f: { label: "ماستر (بنت)", color: "#d81b60" },
  s_admin: { label: "سوبر أدمن", color: "#1b8f00" },
  admin: { label: "أدمن", color: "#1a1ab0" },
  member: { label: "ممبر", color: "#9b4fb3" },
  registered: { label: "مسجل", color: "#00796b" },
  guest: { label: "زائر", color: "#757575" },
};

// الرتب التي تظهر أسماؤها بلون خاص
export const COLORED_ROLES = ["master", "master_f", "s_admin", "admin", "member", "note"];

// كل الصلاحيات (المفاتيح تطابق دوال Supabase)
export const PERMS: { key: string; label: string; icon: string }[] = [
  { key: "ban", label: "حظر جهاز", icon: "🚫" },
  { key: "stop", label: "ايقاف", icon: "⏸" },
  { key: "kick", label: "طرد", icon: "✖" },
  { key: "mic_control", label: "دور المايك", icon: "🎤" },
  { key: "clear_chat", label: "مسح النص للجميع", icon: "🧹" },
  { key: "public_msg", label: "رسالة عامة", icon: "📢" },
  { key: "unban", label: "الغاء الحظر", icon: "↩" },
  { key: "exit_log", label: "سجل الخروج", icon: "🚪" },
  { key: "manage_accounts", label: "ادارة الحسابات", icon: "👥" },
  { key: "manage_member", label: "ادارة ممبر", icon: "●" },
  { key: "manage_admin", label: "ادارة ادمن", icon: "●" },
  { key: "manage_sadmin", label: "ادارة سوبر ادمن", icon: "●" },
  { key: "manage_master", label: "ادارة ماستر", icon: "●" },
  { key: "room_settings", label: "اعدادات الغرفة", icon: "⚙" },
  { key: "sup_reports", label: "تقارير المشرفين", icon: "☰" },
];

export const STAFF_ROLES = ["master", "master_f", "s_admin", "admin", "note"];
