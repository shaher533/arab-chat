import { NextRequest, NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { getSessionInfo, lkConfig, lkRoomName } from "@/lib/voice-server";

export const dynamic = "force-dynamic";

// يعطي المستخدم توكن للدخول لغرفة الصوت (استماع فقط — المايك يُفتح من /api/voice/mic)
export async function POST(req: NextRequest) {
  const cfg = lkConfig();
  if (!cfg) {
    return NextResponse.json({ error: "الصوت غير مُعدّ على السيرفر" }, { status: 503 });
  }

  const body = await req.json().catch(() => ({}));
  const info = await getSessionInfo(body?.token);
  if (!info) {
    return NextResponse.json({ error: "انتهت الجلسة، سجّل الدخول من جديد" }, { status: 401 });
  }

  const at = new AccessToken(cfg.key, cfg.secret, {
    identity: info.username,
    name: info.username,
    metadata: JSON.stringify({ avatar: info.avatar, role: info.role }),
    ttl: "6h",
  });
  at.addGrant({
    roomJoin: true,
    room: lkRoomName(info.room_id),
    canSubscribe: true,
    canPublish: false,
    canPublishData: false,
  });

  return NextResponse.json({ url: cfg.url, token: await at.toJwt() });
}
