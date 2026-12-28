import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

// بيسجّل IP المتصل والدولة اللي فاتح منها على الجلسة (من السيرفر مش من المتصفح)
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const token = typeof body?.token === "string" ? body.token : "";
  if (!token) return NextResponse.json({ ok: false }, { status: 400 });

  const h = req.headers;
  const ip =
    (h.get("x-forwarded-for") || "").split(",")[0].trim() ||
    h.get("x-real-ip") ||
    "";
  const country = (h.get("x-vercel-ip-country") || "").toUpperCase() || "";
  const region = (h.get("x-vercel-ip-country-region") || "").toUpperCase() || "";

  const { error } = await createClient().rpc("set_session_net", {
    p_token: token,
    p_ip: ip,
    p_country: country || null,
    p_region: region || null,
  });

  return NextResponse.json({ ok: !error, ip, country });
}
