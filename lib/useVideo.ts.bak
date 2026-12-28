"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Room, RoomEvent, Track, createLocalVideoTrack, type LocalVideoTrack, type RemoteTrack } from "livekit-client";
import { createClient } from "@/utils/supabase/client";
import type { Session } from "./types";

export type Facing = "user" | "environment";
type LiveRow = { owner: string; live: boolean };
type Inbox = { incoming: { viewer: string; status: string }[]; mine: { owner: string; status: string }[] };

export type VideoApi = {
  live: string[];                                   // أصحاب الكاميرات الشغالة
  mine: boolean;                                    // كاميرتي شغالة
  facing: Facing;
  busy: boolean;
  error: string;
  incoming: { viewer: string; status: string }[];   // طلبات جاية ليّا
  statuses: Record<string, string>;                 // حالتي مع كل صاحب كاميرا
  streams: Record<string, MediaStream>;             // owner => stream (أنا = "me")
  start: () => Promise<void>;
  stop: () => Promise<void>;
  flip: () => Promise<void>;
  ask: (owner: string) => Promise<void>;
  respond: (viewer: string, accept: boolean) => Promise<void>;
  stopWatch: (owner: string) => Promise<void>;
};

export function useVideo(session: Session | null, roomId: string): VideoApi {
  const supabase = createClient();
  const [live, setLive] = useState<string[]>([]);
  const [mine, setMine] = useState(false);
  const [facing, setFacing] = useState<Facing>("user");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [incoming, setIncoming] = useState<{ viewer: string; status: string }[]>([]);
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const [streams, setStreams] = useState<Record<string, MediaStream>>({});

  const pub = useRef<Room | null>(null);
  const localTrack = useRef<LocalVideoTrack | null>(null);
  const watchers = useRef<Record<string, Room>>({});
  const me = session?.username ?? "";

  // ---------- الطلبات والكاميرات ----------
  const poll = useCallback(async () => {
    if (!session) return;
    const [l, box] = await Promise.all([
      supabase.rpc("video_live_list", { p_token: session.token }),
      supabase.rpc("video_inbox", { p_token: session.token }),
    ]);
    if (Array.isArray(l.data)) {
      setLive((l.data as LiveRow[]).filter((r) => r.live).map((r) => r.owner));
    }
    if (box.data && typeof box.data === "object") {
      const b = box.data as Inbox;
      setIncoming(b.incoming ?? []);
      const map: Record<string, string> = {};
      (b.mine ?? []).forEach((r) => {
        map[r.owner] = r.status;
      });
      setStatuses(map);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  useEffect(() => {
    if (!session) return;
    poll();
    const t = setInterval(poll, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  // ---------- تشغيل الكاميرا ----------
  const publishLocal = useCallback(
    async (mode: Facing) => {
      if (!session) return;
      const res = await fetch("/api/video/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: session.token, owner: me, mode: "publish" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.token) throw new Error(data?.error || "تعذر تشغيل الكاميرا");

      const room = new Room({ adaptiveStream: true });
      await room.connect(data.url, data.token);
      const track = await createLocalVideoTrack({ facingMode: mode });
      await room.localParticipant.publishTrack(track);

      pub.current = room;
      localTrack.current = track;
      const ms = new MediaStream([track.mediaStreamTrack]);
      setStreams((s) => ({ ...s, me: ms }));
    },
    [session, me]
  );

  const start = useCallback(async () => {
    if (!session || busy) return;
    setBusy(true);
    setError("");
    try {
      await supabase.rpc("video_go_live", { p_token: session.token, p_live: true });
      await publishLocal(facing);
      setMine(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تشغيل الكاميرا");
      setMine(false);
    } finally {
      setBusy(false);
      poll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, busy, facing, publishLocal]);

  const stop = useCallback(async () => {
    if (!session) return;
    setBusy(true);
    try {
      localTrack.current?.stop();
      localTrack.current = null;
      if (pub.current) {
        pub.current.disconnect();
        pub.current = null;
      }
      setStreams((s) => {
        const next = { ...s };
        delete next.me;
        return next;
      });
      await supabase.rpc("video_go_live", { p_token: session.token, p_live: false });
    } finally {
      setMine(false);
      setBusy(false);
      poll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const flip = useCallback(async () => {
    if (!mine) {
      setFacing((f) => (f === "user" ? "environment" : "user"));
      return;
    }
    const next: Facing = facing === "user" ? "environment" : "user";
    setBusy(true);
    try {
      if (localTrack.current && pub.current) {
        await pub.current.localParticipant.unpublishTrack(localTrack.current);
        localTrack.current.stop();
      }
      const track = await createLocalVideoTrack({ facingMode: next });
      if (pub.current) await pub.current.localParticipant.publishTrack(track);
      localTrack.current = track;
      setFacing(next);
      setStreams((s) => ({ ...s, me: new MediaStream([track.mediaStreamTrack]) }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تبديل الكاميرا");
    } finally {
      setBusy(false);
    }
  }, [mine, facing]);

  // ---------- طلبات المشاهدة ----------
  const ask = useCallback(
    async (owner: string) => {
      if (!session) return;
      await supabase.rpc("video_ask", { p_token: session.token, p_owner: owner });
      poll();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session?.token]
  );

  const respond = useCallback(
    async (viewer: string, accept: boolean) => {
      if (!session) return;
      await supabase.rpc("video_respond", { p_token: session.token, p_viewer: viewer, p_accept: accept });
      poll();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session?.token]
  );

  const stopWatch = useCallback(
    async (owner: string) => {
      if (!session) return;
      const r = watchers.current[owner];
      if (r) {
        r.disconnect();
        delete watchers.current[owner];
      }
      setStreams((s) => {
        const next = { ...s };
        delete next[owner];
        return next;
      });
      await supabase.rpc("video_stop_watch", { p_token: session.token, p_owner: owner });
      poll();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session?.token]
  );

  // ---------- مشاهدة الكاميرات المقبول فيها ----------
  useEffect(() => {
    if (!session) return;
    const accepted = Object.keys(statuses).filter((o) => statuses[o] === "accepted");

    accepted.forEach(async (owner) => {
      if (watchers.current[owner]) return;
      try {
        const res = await fetch("/api/video/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: session.token, owner, mode: "watch" }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.token) return;

        const room = new Room({ adaptiveStream: true });
        watchers.current[owner] = room;
        room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
          if (track.kind !== Track.Kind.Video) return;
          setStreams((s) => ({ ...s, [owner]: new MediaStream([track.mediaStreamTrack]) }));
        });
        room.on(RoomEvent.TrackUnsubscribed, () => {
          setStreams((s) => {
            const next = { ...s };
            delete next[owner];
            return next;
          });
        });
        room.on(RoomEvent.Disconnected, () => {
          delete watchers.current[owner];
        });
        await room.connect(data.url, data.token);
      } catch {
        delete watchers.current[owner];
      }
    });

    Object.keys(watchers.current).forEach((owner) => {
      if (!accepted.includes(owner)) {
        watchers.current[owner].disconnect();
        delete watchers.current[owner];
        setStreams((s) => {
          const next = { ...s };
          delete next[owner];
          return next;
        });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(statuses), session?.token]);

  // ---------- تنظيف عند الخروج ----------
  useEffect(() => {
    return () => {
      localTrack.current?.stop();
      pub.current?.disconnect();
      Object.values(watchers.current).forEach((r) => r.disconnect());
      watchers.current = {};
    };
  }, [roomId]);

  return {
    live,
    mine,
    facing,
    busy,
    error,
    incoming,
    statuses,
    streams,
    start,
    stop,
    flip,
    ask,
    respond,
    stopWatch,
  };
}
