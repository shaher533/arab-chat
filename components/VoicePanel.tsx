"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Room as LkRoom, Participant } from "livekit-client";
import type { Room, Session } from "@/lib/types";

type Seat = { identity: string; avatar: string; speaking: boolean; muted: boolean; me: boolean };
type Status = "connecting" | "on" | "off" | "unavailable";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const avatarOf = (p: Participant): string => {
  try {
    return JSON.parse(p.metadata || "{}").avatar || "👤";
  } catch {
    return "👤";
  }
};

async function api(path: string, body: object) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "حدث خطأ") as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data;
}

export default function VoicePanel({
  room,
  session,
  isStaff,
}: {
  room: Room;
  session: Session;
  isStaff: boolean;
}) {
  const lkRef = useRef<LkRoom | null>(null);
  const audioBox = useRef<HTMLDivElement>(null);
  const deafRef = useRef(false);

  const [status, setStatus] = useState<Status>("connecting");
  const [seats, setSeats] = useState<Seat[]>([]);
  const [onMic, setOnMic] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [deaf, setDeaf] = useState(false);
  const [needAudio, setNeedAudio] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const totalSeats = room.mic_seats || 4;

  const refresh = useCallback(() => {
    const r = lkRef.current;
    if (!r) return;
    const all = [r.localParticipant, ...Array.from(r.remoteParticipants.values())];
    setSeats(
      all
        .filter((p) => p.permissions?.canPublish)
        .map((p) => ({
          identity: p.identity,
          avatar: avatarOf(p),
          speaking: p.isSpeaking,
          muted: !p.isMicrophoneEnabled,
          me: p === r.localParticipant,
        }))
    );
    setOnMic(!!r.localParticipant.permissions?.canPublish);
    setMicMuted(!r.localParticipant.isMicrophoneEnabled);
    setNeedAudio(!r.canPlaybackAudio);
  }, []);

  // الاتصال بغرفة الصوت (استماع فقط حتى يأخذ المستخدم المايك)
  useEffect(() => {
    let cancelled = false;
    let lkRoom: LkRoom | null = null;
    const box = audioBox.current;

    (async () => {
      try {
        const lk = await import("livekit-client");
        const data = await api("/api/voice/token", { token: session.token });
        if (cancelled) return;

        lkRoom = new lk.Room({
          adaptiveStream: false,
          dynacast: false,
          // التقاط نقي: إلغاء الصدى + تقليل الضوضاء + ضبط مستوى الصوت تلقائياً
          audioCaptureDefaults: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
          },
          // إرسال Opus بجودة 48kbps + توفير النطاق وقت الصمت + تعويض فقدان الحزم
          publishDefaults: {
            audioPreset: lk.AudioPresets.music,
            dtx: true,
            red: true,
          },
        });
        lkRef.current = lkRoom;

        const ev = lk.RoomEvent;
        [
          ev.ParticipantConnected,
          ev.ParticipantDisconnected,
          ev.ParticipantPermissionsChanged,
          ev.ParticipantMetadataChanged,
          ev.ActiveSpeakersChanged,
          ev.TrackMuted,
          ev.TrackUnmuted,
          ev.LocalTrackPublished,
          ev.LocalTrackUnpublished,
          ev.AudioPlaybackStatusChanged,
        ].forEach((e) => lkRoom!.on(e as never, refresh as never));

        lkRoom.on(ev.TrackSubscribed, (track) => {
          if (track.kind === lk.Track.Kind.Audio) {
            const el = track.attach();
            el.muted = deafRef.current;
            audioBox.current?.appendChild(el);
          }
        });
        lkRoom.on(ev.TrackUnsubscribed, (track) => {
          track.detach().forEach((el) => el.remove());
        });
        lkRoom.on(ev.Disconnected, () => {
          if (!cancelled) setStatus("off");
        });

        await lkRoom.connect(data.url, data.token);
        if (cancelled) {
          lkRoom.disconnect();
          return;
        }
        setStatus("on");
        refresh();
        lkRoom.startAudio().catch(() => setNeedAudio(true));
      } catch (e) {
        if (cancelled) return;
        const status = (e as { status?: number }).status;
        setStatus(status === 503 ? "unavailable" : "off");
      }
    })();

    return () => {
      cancelled = true;
      lkRoom?.disconnect();
      lkRef.current = null;
      if (box) box.innerHTML = "";
    };
  }, [session.token, refresh]);

  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      const err = e as Error;
      setError(err.name === "NotAllowedError" ? "اسمح للمتصفح باستخدام المايك من إعدادات الموقع" : err.message || "تعذر تنفيذ الطلب");
    } finally {
      setBusy(false);
      refresh();
    }
  };

  const takeMic = () =>
    run(async () => {
      const r = lkRef.current;
      if (!r) throw new Error("الصوت غير متصل");
      await api("/api/voice/mic", { token: session.token, action: "take" });
      // ننتظر وصول صلاحية النشر للمتصفح قبل فتح المايك
      const t0 = Date.now();
      while (!r.localParticipant.permissions?.canPublish && Date.now() - t0 < 4000) await sleep(100);
      try {
        await r.localParticipant.setMicrophoneEnabled(true);
      } catch (e) {
        await api("/api/voice/mic", { token: session.token, action: "release" }).catch(() => {});
        throw e;
      }
    });

  const releaseMic = () =>
    run(async () => {
      const r = lkRef.current;
      await r?.localParticipant.setMicrophoneEnabled(false).catch(() => {});
      await api("/api/voice/mic", { token: session.token, action: "release" });
    });

  const toggleMute = () =>
    run(async () => {
      const r = lkRef.current;
      if (r) await r.localParticipant.setMicrophoneEnabled(micMuted);
    });

  const toggleDeaf = () => {
    const next = !deaf;
    deafRef.current = next;
    setDeaf(next);
    audioBox.current?.querySelectorAll("audio").forEach((a) => (a.muted = next));
  };

  const dropUser = (identity: string) =>
    run(async () => {
      await api("/api/voice/mic", { token: session.token, action: "drop", target: identity });
    });

  const enableAudio = async () => {
    try {
      await lkRef.current?.startAudio();
    } finally {
      refresh();
    }
  };

  if (status === "unavailable") return null;

  const empty = Math.max(0, totalSeats - seats.length);

  return (
    <div className="shrink-0 border-b border-pink-200 bg-[#fbeaf2] px-3 py-2">
      <div ref={audioBox} className="hidden" />

      {/* الكراسي (المايكات) */}
      <div className="flex items-start gap-3 overflow-x-auto pb-1">
        {seats.map((s) => (
          <div key={s.identity} className="relative flex w-14 shrink-0 flex-col items-center">
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl transition-all ${
                s.speaking ? "ring-4 ring-green-400" : "ring-2 ring-pink-200"
              }`}
            >
              {s.avatar}
            </span>
            {s.muted && <span className="absolute right-0 top-8 text-xs">🔇</span>}
            {isStaff && !s.me && (
              <button
                onClick={() => dropUser(s.identity)}
                aria-label="إنزال من المايك"
                className="absolute -top-1 left-0 h-5 w-5 rounded-full bg-red-500 text-xs font-bold text-white"
              >
                ✕
              </button>
            )}
            <span className="mt-0.5 w-full truncate text-center text-[11px] font-bold text-gray-700">
              {s.me ? "أنا" : s.identity}
            </span>
          </div>
        ))}
        {Array.from({ length: empty }).map((_, i) => (
          <div key={`e${i}`} className="flex w-14 shrink-0 flex-col items-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-pink-300 text-xl text-pink-300">
              🎤
            </span>
            <span className="mt-0.5 text-[11px] text-gray-400">فارغ</span>
          </div>
        ))}
      </div>

      {/* أزرار التحكم */}
      <div className="mt-1 flex items-center gap-2">
        {status !== "on" ? (
          <span className="text-sm font-bold text-gray-500">
            {status === "connecting" ? "جاري الاتصال بالصوت..." : "انقطع الاتصال بالصوت"}
          </span>
        ) : onMic ? (
          <>
            <button
              onClick={toggleMute}
              disabled={busy}
              className={`h-9 rounded-full px-4 text-sm font-bold text-white ${micMuted ? "bg-gray-500" : "bg-green-600"}`}
            >
              {micMuted ? "🔇 المايك مكتوم" : "🎙️ المايك مفتوح"}
            </button>
            <button
              onClick={releaseMic}
              disabled={busy}
              className="h-9 rounded-full bg-red-500 px-4 text-sm font-bold text-white"
            >
              إنزل
            </button>
          </>
        ) : (
          <button
            onClick={takeMic}
            disabled={busy}
            className="h-9 rounded-full bg-[#C86D98] px-4 text-sm font-bold text-white disabled:opacity-50"
          >
            🎤 خذ المايك
          </button>
        )}

        <span className="flex-1" />

        {needAudio && status === "on" && (
          <button onClick={enableAudio} className="h-9 rounded-full bg-amber-400 px-3 text-sm font-bold">
            فعّل الصوت
          </button>
        )}
        <button
          onClick={toggleDeaf}
          aria-label={deaf ? "تشغيل صوت الغرفة" : "كتم صوت الغرفة"}
          className="h-9 w-9 rounded-full bg-white text-lg shadow"
        >
          {deaf ? "🔇" : "🔊"}
        </button>
      </div>

      {error && <p className="mt-1 text-xs font-bold text-red-600">{error}</p>}
    </div>
  );
}
