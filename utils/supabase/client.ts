import { createBrowserClient } from "@supabase/ssr";

// عميل Supabase للمتصفح — نسخة واحدة مشتركة لكل الصفحات
let browserClient: ReturnType<typeof createBrowserClient> | null = null;

// هل متغيرات البيئة موجودة؟ (بتنقرأ وقت البناء لأنها NEXT_PUBLIC)
export const hasSupabaseEnv = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
);

// قيم بديلة ساكنة: بتخلي البناء يعدي من غير متغيرات بيئة،
// وأي طلب حقيقي من غير متغيرات هيفشل لوحده (مش هيبني بيانات غلط).
const FALLBACK_URL = "https://placeholder.supabase.co";
const FALLBACK_KEY = "placeholder-anon-key";

export function createClient() {
  if (browserClient) return browserClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || FALLBACK_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    FALLBACK_KEY;

  if (!hasSupabaseEnv && typeof window !== "undefined") {
    console.warn(
      "[عرب شات] متغيرات Supabase مش موجودة — أضف NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY في .env.local"
    );
  }

  browserClient = createBrowserClient(url, key);
  return browserClient;
}
