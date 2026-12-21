import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

// عميل Supabase للسيرفر (Server Components و Route Handlers)
export function createClient() {
  const cookieStore = cookies();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // يتجاهل الخطأ لو اتنادى من Server Component (مش مسموح يكتب كوكيز)
        }
      },
    },
  });
}
