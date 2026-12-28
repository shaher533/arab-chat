import { cookies } from "next/headers";
import { isLang, type Lang } from "./i18n";

// لغة الواجهة على السيرفر (نفس اللي محفوظة في الكوكيز من اللغة المختارة)
export function getLang(): Lang {
  const v = cookies().get("ac_lang")?.value;
  return isLang(v) ? v : "ar";
}
