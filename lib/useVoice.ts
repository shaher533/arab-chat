"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Room as LkRoom, Participant } from "livekit-client";
import type { Session } from "@/lib/types";

export type MicHolder = { identity: string; avatar: string; speaking: boolean; muted: boolean; me: boolean };
export type VoiceStatus = "connecting" | "on" | "off" | "unavailable";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const avatarOf = (p: Participant): string => {
  try {
    return JSON.parse(p.metadata || "{}").avatar || "a0";
  } catch {
    return "a0";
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

// الصوت: مايك واحد فقط في الغرفة (LiveKit)
export function useVoice(session: Session | null) {
  const lkRef = useRef<LkRoom | null>(null);
  const audioBox = useRef<HTMLDivElement | null>(null);
  const deafRef = useRef(false);

  const [status, setStatus] = useState<VoiceStatus>("connecting");
  const [holder, setHolder] = useState<MicHolder | null>(null);
  const [onMic, setOnMic] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [deaf, setDeaf] = useState(false);
  const [needAudio, setNeedAudio] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(() => {
    const r = lkRef.current;
    if (!r) return;
    const all = [r.localParticipant, ...Array.from(r.remoteParticipants.values())];
    const p = all.find((x) => x.permissions?.canPublish);
    setHolder(
      p
        ? {
            identity: p.identity,
            avatar: avatarOf(p),
            speaking: p.isSpeaking,
            muted: !p.isMicrophoneEnabled,
            me: p === r.localParticipant,
          }
        : null
    );
    setOnMic(!!r.localParticipant.permissions?.canPublish);
    setMicMuted(!r.localParticipant.isMicrophoneEnabled);
    setNeedAudio(!r.canPlaybackAudio);
  }, []);

  const token = session?.token;

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    let lkRoom: LkRoom | null = null;
    const box = audioBox.current;

    (async () => {
      try {
        const lk = await import("livekit-client");
        const data = await api("/api/voice/token", { token });
        if (cancelled) return;

        lkRoom = new lk.Room({
          adaptiveStream: false,
          dynacast: false,
          // التقاط نقي: إلغاء الصدى + تقليل الضوضاء + ضبط المستوى
          audioCaptureDefaults: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
          },
          publishDefaults: { audioPreset: lk.AudioPresets.music, dtx: true, red: true },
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
        setStatus((e as { status?: number }).status === 503 ? "unavailable" : "off");
      }
    })();

    return () => {
      cancelled = true;
      lkRoom?.disconnect();
      lkRef.current = null;
      if (box) box.innerHTML = "";
    };
  }, [token, refresh]);

  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      const err = e as Error;
      setError(
        err.name === "NotAllowedError"
          ? "اسمح للمتصفح باستخدام المايك من إعدادات الموقع"
          : err.message || "تعذر تنفيذ الطلب"
      );
    } finally {
      setBusy(false);
      refresh();
    }
  };

  const take = () =>
    run(async () => {
      const r = lkRef.current;
      if (!r || !token) throw new Error("الصوت غير متصل");
      await api("/api/voice/mic", { token, action: "take" });
      const t0 = Date.now();
      while (!r.localParticipant.permissions?.canPublish && Date.now() - t0 < 4000) await sleep(100);
      try {
        await r.localParticipant.setMicrophoneEnabled(true);
      } catch (e) {
        await api("/api/voice/mic", { token, action: "release" }).catch(() => {});
        throw e;
      }
    });

  const release = () =>
    run(async () => {
      await lkRef.current?.localParticipant.setMicrophoneEnabled(false).catch(() => {});
      if (token) await api("/api/voice/mic", { token, action: "release" });
    });

  const toggleMute = () =>
    run(async () => {
      const r = lkRef.current;
      if (r) await r.localParticipant.setMicrophoneEnabled(micMuted);
    });

  const toggleDeaf = () => {
    const next = !deafRef.current;
    deafRef.current = next;
    setDeaf(next);
    audioBox.current?.querySelectorAll("audio").forEach((a) => (a.muted = next));
  };

  const drop = (identity: string) =>
    run(async () => {
      if (token) await api("/api/voice/mic", { token, action: "drop", target: identity });
    });

  const enableAudio = async () => {
    try {
      await lkRef.current?.startAudio();
    } finally {
      refresh();
    }
  };

  return {
    audioBox,
    status,
    holder,
    onMic,
    micMuted,
    deaf,
    needAudio,
    busy,
    error,
    take,
    release,
    toggleMute,
    toggleDeaf,
    drop,
    enableAudio,
  };
}
