"use client";

import { useI18n } from "./LangProvider";
import type { VideoApi } from "@/lib/useVideo";

// شبكة الكاميرات: كل واحد ليه فريم باسمه، وأزرار قبول/رفض لصاحب الكاميرا
export default function VideoPanel({ video }: { video: VideoApi }) {
  const { t } = useI18n();
  const tiles: { key: string; label: string; stream: MediaStream; mine: boolean }[] = [];

  if (video.streams.me) tiles.push({ key: "me", label: t("cameraOn"), stream: video.streams.me, mine: true });
  Object.keys(video.streams).forEach((owner) => {
    if (owner === "me") return;
    tiles.push({ key: owner, label: owner, stream: video.streams[owner], mine: false });
  });

  const others = video.live.filter((o) => o.toLowerCase() !== "me" && !video.streams[o]);

  if (tiles.length === 0 && video.incoming.length === 0 && others.length === 0) return null;

  return (
    <div className="flex flex-col gap-1">
      {video.incoming.length > 0 && (
        <div className="bg-[#fff7e6] px-2 py-1">
          <div className="mb-1 text-sm font-extrabold text-[#8a5a00]">{t("watchRequests")}</div>
          {video.incoming.map((r) => (
            <div key={r.viewer} className="flex items-center gap-2 border-b border-[#f0e2c8] py-1 last:border-b-0">
              <span className="min-w-0 flex-1 truncate text-base font-bold">{r.viewer}</span>
              <button
                onClick={() => video.respond(r.viewer, true)}
                className="rounded bg-[#2E9E5B] px-2 py-0.5 text-sm font-bold text-white"
              >
                {t("accept")}
              </button>
              <button
                onClick={() => video.respond(r.viewer, false)}
                className="rounded bg-[#c0392b] px-2 py-0.5 text-sm font-bold text-white"
              >
                {t("reject")}
              </button>
            </div>
          ))}
        </div>
      )}

      {tiles.length > 0 && (
        <div className="ac-video-strip">
          {tiles.map((tile) => (
            <div key={tile.key} className="ac-video-tile">
              <video
                autoPlay
                playsInline
                muted={tile.mine}
                ref={(el) => {
                  if (el && el.srcObject !== tile.stream) el.srcObject = tile.stream;
                }}
              />
              <span className="vdot" />
              <span className="vname">{tile.label}</span>
              {!tile.mine && (
                <button
                  onClick={() => video.stopWatch(tile.key)}
                  aria-label={t("stopWatching")}
                  className="absolute inset-inline-end-1 top-1 rounded bg-black/60 px-1 text-[11px] font-bold text-white"
                  style={{ insetInlineEnd: 3, top: 3 }}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {others.length > 0 && (
        <div className="flex flex-wrap gap-1 bg-[#0f1720] px-2 py-1">
          {others.map((owner) => {
            const st = video.statuses[owner];
            return (
              <button
                key={owner}
                onClick={() => video.ask(owner)}
                disabled={st === "pending"}
                className="rounded bg-[#22303d] px-2 py-1 text-xs font-bold text-white disabled:opacity-60"
              >
                📹 {owner} · {st === "pending" ? t("requested") : t("requestWatch")}
              </button>
            );
          })}
        </div>
      )}

      {video.error && <div className="bg-red-100 px-2 py-1 text-xs font-bold text-red-700">{video.error}</div>}
    </div>
  );
}
