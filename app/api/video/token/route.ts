import { NextRequest, NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { createClient } from "@/utils/supabase/server";
import { getSessionInfo, lkConfig, lkRoomName } from "@/lib/voice-server";

export const dynamic = "force-dynamic";

// كل كاميرا ليها غرفة LiveKit خاصة: غرفة الغرفة + اسم صاحب الكاميرا
// كده اللي مش مقبول ما يقدرش يدخل أصلاً (المنع على السيرفر مش في المتصفح)
const camRoom = (roomId: string, owner: string) =>
  `${lkRoomName(roomId)}-cam-${owner.toLowerCase().replace(/[^a-z0-9_-]/g, "_")}`;

export async function POST(req: NextRequest) {
  const cfg = lkConfig();
  if (!cfg) {
    return NextResponse.json({ error: "الفيديو غير مُعدّ على السيرفر" }, { status: 503 });
  }

  const body = await req.json().catch(() => ({}));
  const info = await getSessionInfo(body?.token);
  if (!info) {
    return NextResponse.json({ error: "انتهت الجلسة، سجّل الدخول من جديد" }, { status: 401 });
  }

  const owner = typeof body?.owner === "string" ? body.owner : "";
  const publish = body?.mode === "publish";
  if (!owner) return NextResponse.json({ error: "صاحب الكاميرا غير محدد" }, { status: 400 });

  if (publish && info.username.toLowerCase() !== owner.toLowerCase()) {
    return NextResponse.json({ error: "مش من حقك تشغّل كاميرا حد تاني" }, { status: 403 });
  }

  if (!publish) {
    const { data } = await createClient().rpc("video_can_watch", {
      p_token: body.token,
      p_owner: owner,
    });
    if (data !== true) {
      return NextResponse.json({ error: "لم يتم قبول طلب المشاهدة" }, { status: 403 });
    }
  }

  const at = new AccessToken(cfg.key, cfg.secret, {
    identity: info.username,
    name: info.username,
    metadata: JSON.stringify({ avatar: info.avatar, role: info.role }),
    ttl: "2h",
  });
  at.addGrant({
    roomJoin: true,
    room: camRoom(info.room_id, owner),
    canSubscribe: true,
    canPublish: publish,
    canPublishData: false,
  });

  return NextResponse.json({ url: cfg.url, token: await at.toJwt(), room: camRoom(info.room_id, owner) });
}
