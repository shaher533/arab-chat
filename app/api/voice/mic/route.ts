import { NextRequest, NextResponse } from "next/server";
import { RoomServiceClient } from "livekit-server-sdk";
import { getSessionInfo, lkConfig, lkRoomName, micRpc } from "@/lib/voice-server";

export const dynamic = "force-dynamic";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

// أخذ المايك / تركه / إنزال شخص من المايك (للإدارة)
export async function POST(req: NextRequest) {
  const cfg = lkConfig();
  if (!cfg) return fail("الصوت غير مُعدّ على السيرفر", 503);

  const body = await req.json().catch(() => ({}));
  const info = await getSessionInfo(body?.token);
  if (!info) return fail("انتهت الجلسة، سجّل الدخول من جديد", 401);

  const action = body?.action;
  const svc = new RoomServiceClient(cfg.url, cfg.key, cfg.secret);
  const room = lkRoomName(info.room_id);

  const setPublish = (identity: string, canPublish: boolean) =>
    svc.updateParticipant(room, identity, undefined, {
      canPublish,
      canSubscribe: true,
      canPublishData: false,
    } as never);

  try {
    if (action === "take") {
      if (info.muted) return fail("أنت موقوف مؤقتاً", 403);
      if (info.role === "guest" && !info.allow_guest_mic) {
        return fail("المايك غير متاح للزوار في هذه الغرفة", 403);
      }
      const list = await svc.listParticipants(room);
      if (!list.some((p) => p.identity === info.username)) {
        return fail("اتصل بالصوت أولاً", 409);
      }
      const holders = list.filter((p) => p.permission?.canPublish && p.identity !== info.username);
      if (holders.length >= (info.mic_seats || 1)) {
        return fail("المايكات ممتلئة، انتظر حتى يتفرغ مايك", 409);
      }
      await setPublish(info.username, true);
      await micRpc("mic_taken", body.token);
    } else if (action === "release") {
      await setPublish(info.username, false);
      await micRpc("mic_released", body.token);
    } else if (action === "drop") {
      if (!info.can_drop) return fail("لا تملك صلاحية التحكم بالمايك", 403);
      if (typeof body?.target !== "string" || !body.target) return fail("المستخدم غير محدد", 400);
      await setPublish(body.target, false);
      await micRpc("mic_clear", body.token);
    } else if (action === "expire") {
      // انتهى وقت المايك: أي عميل يلاحظ ذلك ينادي هنا، والسيرفر يتأكد من قاعدة البيانات
      const holder = await micRpc("mic_expired", body.token);
      if (typeof holder === "string" && holder) await setPublish(holder, false);
    } else {
      return fail("إجراء غير معروف", 400);
    }
    return NextResponse.json({ ok: true });
  } catch {
    return fail("تعذر تنفيذ الطلب، حاول مرة أخرى", 500);
  }
}
