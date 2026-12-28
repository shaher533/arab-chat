/* eslint-disable @next/next/no-img-element */
// أفاتار المستخدم: صور PNG جاهزة من public/avatars (زي الفيديو بالظبط).
// لو القيمة رابط صورة (رفعها المستخدم) بنعرضها هي، وإلا بنختار أقرب صورة جاهزة.
const DEFAULT_SRC = "/avatars/avatar_default.png";

const FILES: { [k: string]: string } = {
  default: DEFAULT_SRC,
  face: "/avatars/avatar_face.png",
  monkey: "/avatars/avatar_face.png",
  butterfly: "/avatars/avatar_butterfly.png",
  butterfly2: "/avatars/avatar_butterfly2.png",
  star: "/avatars/avatar_star.png",
};

const CYCLE = [FILES.default, FILES.face, FILES.butterfly, FILES.butterfly2, FILES.star];

function fileFor(id?: string | null): string {
  const v = (id || "").trim();
  if (!v) return DEFAULT_SRC;
  if (v.startsWith("http") || v.startsWith("/") || v.startsWith("data:")) return v;
  const low = v.toLowerCase();
  if (v.includes("🐵") || v.includes("🐒") || low === "monkey") return FILES.monkey;
  if (v.includes("🦋") || low === "butterfly") return FILES.butterfly;
  if (low === "butterfly2") return FILES.butterfly2;
  if (low === "face" || v.includes("🙂")) return FILES.face;
  if (v.includes("⭐") || v.includes("🌟") || low === "star") return FILES.star;
  // معرّفات قديمة a0..a44 / b0..b17 -> صور حقيقية بالتناوب
  const m = /^([ab])(\d{1,2})$/.exec(low);
  if (m) return CYCLE[parseInt(m[2], 10) % CYCLE.length];
  return DEFAULT_SRC;
}

export default function Avatar({
  id,
  size,
  className = "",
}: {
  id?: string | null;
  size?: number;
  className?: string;
}) {
  const src = fileFor(id);
  const photo = src.startsWith("http") || src.startsWith("/uploads") || src.startsWith("data:");
  const style = size ? { width: size, height: size } : undefined;
  return (
    <span
      className={`ac-av${photo ? " ac-av-photo" : ""} ${className}`}
      style={style}
      aria-hidden="true"
    >
      <img src={src} alt="" draggable={false} />
    </span>
  );
}
