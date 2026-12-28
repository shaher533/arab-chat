// إعدادات المستخدم (الخط + الرسائل الخاصة + عام) — محفوظة في pref:msgsettings
import { getPref, setPref } from "./storage";

export type PmPolicy = "none" | "members" | "all";

export type MsgSettings = {
  color: string;
  bold: boolean;
  size: number;        // 0 صغير ← 100 كبير
  pm: PmPolicy;
  phoneStatus: boolean;  // تحويل الحالة لـ هاتف أثناء المكالمات
  phoneDropMic: boolean; // عند وجود مكالمة هاتفية اسحب مني المايك
  oldText: boolean;      // استخدام تصميم النص القديم
  notifSound: boolean;   // الغاء التنبيهات الصوتية
  notifWhileMuted: boolean; // الغاء التنبيهات الصوتية أثناء المحدث
};

export const DEFAULT_SETTINGS: MsgSettings = {
  color: "#000000",
  bold: false,
  size: 60,
  pm: "all",
  phoneStatus: false,
  phoneDropMic: false,
  oldText: false,
  notifSound: false,
  notifWhileMuted: false,
};

export function loadSettings(): MsgSettings {
  try {
    const raw = getPref("msgsettings");
    if (!raw) return { ...DEFAULT_SETTINGS };
    const v = JSON.parse(raw) as Partial<MsgSettings>;
    return { ...DEFAULT_SETTINGS, ...v };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: MsgSettings) {
  setPref("msgsettings", JSON.stringify(s));
}

/** حجم خط الرسالة بالسنتيمترات النسبية: من 0.8rem لـ 1.5rem حسب السلايدر */
export const textSizeOf = (size: number) => 0.8 + (Math.min(100, Math.max(0, size)) / 100) * 0.7;
