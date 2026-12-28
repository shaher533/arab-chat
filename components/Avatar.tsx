/* eslint-disable @next/next/no-img-element */
// أفاتار المستخدم: صور PNG جاهزة من public/avatars (زي الفيديو بالظبط).
// لو القيمة رابط صورة (رفعها المستخدم) بنعرضها هي، وإلا بنختار أقرب صورة جاهزة.
const DEFAULT_SRC = "/avatars/avatar_default.png";

const FILES: { [k: string]: string } = {
  default: DEFAULT_SRC,
  monkey: "/avatars/avatar_monkey.png",
  butterfly: "/avatars/avatar_butterfly.png",
  star: "/avatars/avatar_star.png",
};

function fileFor(id?: string | null): string {
  const v = (id || "").trim();
  if (!v) return DEFAULT_SRC;
  if (v.startsWith("http") || v.startsWith("/") || v.startsWith("data:")) return v;
  const low = v.toLowerCase();
  if (v.includes("🐵") || v.includes("🐒") || low === "monkey") return FILES.monkey;
  if (v.includes("🦋") || low === "butterfly") return FILES.butterfly;
  if (v.includes("⭐") || v.includes("🌟") || low === "star") return FILES.star;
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
