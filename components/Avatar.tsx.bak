/* eslint-disable @next/next/no-img-element */
// أفاتار المستخدم: صور PNG جاهزة من public/avatars (زي الفيديو بالظبط).
// لو القيمة رابط صورة (رفعها المستخدم) بنعرضها هي، وإلا بنختار أقرب صورة جاهزة.
const DEFAULT_SRC = "/avatars/avatar_default.png";

// إيموجي النظام (اللي بيتحفظ في البروفايل زي 🌸 أو 👧) بيتعرض نص مش صورة
const EMOJI_RE = /\p{Extended_Pictographic}/u;

const FILES: { [k: string]: string } = {
  default: DEFAULT_SRC,
  face: "/avatars/avatar_face.png",
  monkey: "/avatars/avatar_face.png",
  butterfly: "/avatars/avatar_butterfly.png",
  butterfly2: "/avatars/avatar_butterfly2.png",
  star: "/avatars/avatar_star.png",
};

// صور شيت لقانا المقصوصة من نفس الشيت:
// i1..i18 = صفوف الإيموجي (أول خانة i1 = الأفاتار الافتراضي "بدون صورة")
// p1..p27 = صفوف الوجوه
// c1..c6 = الأهلي، الزمالك، ريال، برشلونة، عقرب، أسد
const ICON_COUNT = 18;
for (let i = 1; i <= ICON_COUNT; i++) {
  FILES["i" + i] = "/avatars/i_" + String(i).padStart(2, "0") + ".png";
}
const FACE_COUNT = 27;
for (let i = 1; i <= FACE_COUNT; i++) {
  FILES["p" + i] = "/avatars/p_" + String(i).padStart(2, "0") + ".png";
}
FILES.c1 = "/avatars/c_01.png";
FILES.c2 = "/avatars/c_02.png";
FILES.c3 = "/avatars/c_03.png";
FILES.c4 = "/avatars/c_04.png";
FILES.c5 = "/avatars/c_05.png";
FILES.c6 = "/avatars/c_06.png";

const CYCLE = [FILES.default, FILES.face, FILES.butterfly, FILES.butterfly2, FILES.star];

function fileFor(id?: string | null): string {
  const v = (id || "").trim();
  if (!v) return DEFAULT_SRC;
  if (v.startsWith("http") || v.startsWith("/") || v.startsWith("data:")) return v;
  const low = v.toLowerCase();
  if (FILES[low]) return FILES[low];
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
  const raw = (id || "").trim();
  const style = size ? { width: size, height: size } : undefined;
  // إيموجي؟ نعرضه نص جوه المربع
  if (raw && raw.length <= 16 && EMOJI_RE.test(raw)) {
    return (
      <span className={`ac-av ac-av-emoji ${className}`} style={style} aria-hidden="true">
        <span
          className="ac-av-em"
          style={size ? { fontSize: Math.round(size * 0.62) } : undefined}
        >
          {raw}
        </span>
      </span>
    );
  }
  const src = fileFor(id);
  const photo = src.startsWith("http") || src.startsWith("/uploads") || src.startsWith("data:");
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
