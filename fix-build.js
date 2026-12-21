/**
 * إصلاح بناء عرب شات: الصفحات اللي بتفشل وقت البناء لما متغيرات البيئة مش موجودة.
 * الاستخدام:  node fix-build.js   (من جوّه مجلد المشروع)
 * بيعدّل ملفين بس: utils/supabase/client.ts و app/owner/page.tsx
 */
const fs = require("fs");
const path = require("path");

const clientPath = path.join(__dirname, "utils", "supabase", "client.ts");
const ownerPath = path.join(__dirname, "app", "owner", "page.tsx");

const clientSrc = `import { createBrowserClient } from "@supabase/ssr";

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
`;

fs.mkdirSync(path.dirname(clientPath), { recursive: true });
fs.writeFileSync(clientPath, clientSrc, "utf8");
console.log("تم تعديل: utils/supabase/client.ts");

let owner = fs.readFileSync(ownerPath, "utf8");
if (owner.includes('export const dynamic = "force-dynamic";')) {
  console.log("app/owner/page.tsx معدّل بالفعل — مفيش تغيير");
} else {
  owner = owner.replace(
    'export const metadata: Metadata = {',
    'export const dynamic = "force-dynamic";\n\nexport const metadata: Metadata = {'
  );
  fs.writeFileSync(ownerPath, owner, "utf8");
  console.log("تم تعديل: app/owner/page.tsx");
}

console.log("خلص. شغّل: npm run build");
