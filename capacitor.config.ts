import type { CapacitorConfig } from "@capacitor/cli";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * رابط الموقع اللي التطبيق بيحمّله.
 * مش مكتوب هنا — بيتقرا من ملف «server-url.txt» في نفس الفولدر.
 * عشان تغيّره: افتح server-url.txt بأي محرر (Notepad) وامسح السطر وحطّ رابط موقعك،
 * وبعدها شغّل «npx cap sync android» وابني الـ APK تاني. مفيش كود تتلمسه.
 */
function readServerUrl(): string {
  try {
    const raw = readFileSync(join(__dirname, "server-url.txt"), "utf8").trim();
    if (raw) return raw.replace(/\/+$/, "");
  } catch {
    // الملف مش موجود — هيستخدم القيمة الافتراضية اللي تحت
  }
  return "https://arab-chat.vercel.app";
}

const SERVER_URL = readServerUrl();

const config: CapacitorConfig = {
  appId: "com.shaher.arabshat",
  appName: "عرب شات",
  webDir: "capacitor-www",
  server: {
    url: SERVER_URL,
    cleartext: false,
    androidScheme: "https",
    errorPath: "offline.html",
  },
  android: {
    allowMixedContent: false,
    backgroundColor: "#C86D98",
  },
};

export default config;
