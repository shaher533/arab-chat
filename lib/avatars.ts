// أفاتارات أصلية مرسومة بالكود (SVG) — 45 صورة: 18 رمز + 27 وجه
// المعرّف: a0 ... a44
import { PRO_AVATARS, proAvatarSvg } from "./avatars-pro";

const O = "#4a3848"; // لون الحدود
const S = `stroke="${O}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;

const g = (inner: string) => inner;

/* ----------------------------- الرموز ----------------------------- */
const objects: string[] = [
  // 0 شارة شخص
  g(`<circle cx="32" cy="32" r="26" fill="#5fb8a8" ${S}/>
     <circle cx="32" cy="26" r="8.5" fill="#f3d7c3" ${S}/>
     <path d="M15 51 C17 38 47 38 49 51 C42 58 22 58 15 51Z" fill="#6a4a8a" ${S}/>`),
  // 1 وردة
  g(`<path d="M32 38 V58" ${S} fill="none"/>
     <path d="M32 50 C24 48 22 42 24 40 C29 40 32 44 32 50Z" fill="#6cc070" ${S}/>
     ${[0, 1, 2, 3, 4, 5]
       .map((i) => {
         const a = (i * 60 * Math.PI) / 180;
         return `<circle cx="${(32 + 13 * Math.cos(a)).toFixed(1)}" cy="${(28 + 13 * Math.sin(a)).toFixed(1)}" r="8.5" fill="#ef6f8e" ${S}/>`;
       })
       .join("")}
     <circle cx="32" cy="28" r="7" fill="#f7d34a" ${S}/>`),
  // 2 قلب
  g(`<path d="M32 55 C6 38 8 12 24 12 C29 12 32 16 32 19 C32 16 35 12 40 12 C56 12 58 38 32 55Z" fill="#e8505b" ${S}/>
     <path d="M17 22 C18 18 22 17 24 18" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>`),
  // 3 قلب مكسور
  g(`<path d="M32 55 C6 38 8 12 24 12 C29 12 32 16 32 19 C32 16 35 12 40 12 C56 12 58 38 32 55Z" fill="#ef6f7a" ${S}/>
     <path d="M33 14 L27 27 L37 33 L29 45 L32 54" stroke="${O}" stroke-width="3" fill="none" stroke-linejoin="round"/>
     <rect x="22" y="26" width="20" height="9" rx="3" transform="rotate(-35 32 30)" fill="#fbe3c8" ${S}/>`),
  // 4 نجمة
  g(`<polygon points="32,7 39,24 57,25 43,36 48,54 32,44 16,54 21,36 7,25 25,24" fill="#f5c518" ${S}/>
     <path d="M32 15 L36 25" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`),
  // 5 تاج
  g(`<path d="M9 46 L7 19 L22 31 L32 12 L42 31 L57 19 L55 46Z" fill="#f5c518" ${S}/>
     <rect x="9" y="46" width="46" height="9" rx="2" fill="#e08a1e" ${S}/>
     <circle cx="7" cy="18" r="3.5" fill="#e8505b" ${S}/><circle cx="32" cy="11" r="3.5" fill="#4a90d9" ${S}/><circle cx="57" cy="18" r="3.5" fill="#e8505b" ${S}/>`),
  // 6 دبدوب
  g(`<circle cx="15" cy="17" r="8" fill="#c98a5a" ${S}/><circle cx="49" cy="17" r="8" fill="#c98a5a" ${S}/>
     <circle cx="32" cy="35" r="22" fill="#d9a06c" ${S}/>
     <ellipse cx="32" cy="42" rx="10" ry="8" fill="#f3d7b5" ${S}/>
     <circle cx="24" cy="31" r="2.6" fill="${O}"/><circle cx="40" cy="31" r="2.6" fill="${O}"/>
     <ellipse cx="32" cy="39" rx="3.6" ry="2.6" fill="${O}"/>
     <path d="M32 42 V45 M27 46 Q32 50 37 46" stroke="${O}" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  // 7 عصفور أحمر
  g(`<path d="M24 12 L28 20 L33 11 L38 20 L42 12" fill="#e8505b" ${S}/>
     <circle cx="32" cy="36" r="21" fill="#e8505b" ${S}/>
     <circle cx="24" cy="32" r="6.5" fill="#fff" ${S}/><circle cx="40" cy="32" r="6.5" fill="#fff" ${S}/>
     <circle cx="25" cy="33" r="2.6" fill="${O}"/><circle cx="39" cy="33" r="2.6" fill="${O}"/>
     <path d="M26 42 L38 42 L32 52Z" fill="#f7c948" ${S}/>`),
  // 8 خاتم
  g(`<circle cx="32" cy="38" r="17" fill="none" stroke="${O}" stroke-width="11"/>
     <circle cx="32" cy="38" r="17" fill="none" stroke="#f5c518" stroke-width="7"/>
     <circle cx="32" cy="16" r="8" fill="#e8505b" ${S}/><path d="M28 14 L31 12" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`),
  // 9 خاتم ألماس
  g(`<circle cx="32" cy="40" r="16" fill="none" stroke="${O}" stroke-width="11"/>
     <circle cx="32" cy="40" r="16" fill="none" stroke="#f5c518" stroke-width="7"/>
     <polygon points="22,16 42,16 47,23 32,34 17,23" fill="#6cc8f0" ${S}/>
     <path d="M17 23 H47 M26 16 L32 34 L38 16" stroke="${O}" stroke-width="1.8" fill="none" stroke-linejoin="round"/>`),
  // 10 جمجمة
  g(`<path d="M10 52 L54 36 M10 36 L54 52" stroke="${O}" stroke-width="5" stroke-linecap="round"/>
     <path d="M10 52 L54 36 M10 36 L54 52" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
     <path d="M32 6 C16 6 12 18 15 28 C16 32 20 33 20 38 H44 C44 33 48 32 49 28 C52 18 48 6 32 6Z" fill="#fff" ${S}/>
     <rect x="21" y="38" width="22" height="9" rx="3" fill="#fff" ${S}/>
     <circle cx="24" cy="25" r="5.5" fill="${O}"/><circle cx="40" cy="25" r="5.5" fill="${O}"/>
     <path d="M32 31 L29 36 H35Z" fill="${O}"/>
     <path d="M27 39 V46 M32 39 V46 M37 39 V46" stroke="${O}" stroke-width="1.8"/>`),
  // 11 نوتة موسيقية
  g(`<path d="M24 46 V14 L50 8 V40" stroke="${O}" stroke-width="9" fill="none" stroke-linejoin="round"/>
     <path d="M24 46 V14 L50 8 V40" stroke="#4fb3a5" stroke-width="5" fill="none" stroke-linejoin="round"/>
     <ellipse cx="17" cy="47" rx="9" ry="7" fill="#4fb3a5" ${S}/><ellipse cx="43" cy="41" rx="9" ry="7" fill="#4fb3a5" ${S}/>`),
  // 12 أرنب
  g(`<ellipse cx="22" cy="16" rx="6" ry="14" fill="#e9e3ee" ${S}/><ellipse cx="42" cy="16" rx="6" ry="14" fill="#e9e3ee" ${S}/>
     <ellipse cx="22" cy="17" rx="2.6" ry="9" fill="#f4a9bd"/><ellipse cx="42" cy="17" rx="2.6" ry="9" fill="#f4a9bd"/>
     <circle cx="32" cy="42" r="19" fill="#f2eef5" ${S}/>
     <circle cx="25" cy="39" r="2.4" fill="${O}"/><circle cx="39" cy="39" r="2.4" fill="${O}"/>
     <ellipse cx="32" cy="45" rx="3" ry="2.2" fill="#f08aa6" ${S}/>
     <path d="M32 47 V50 M28 51 Q32 54 36 51" stroke="${O}" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  // 13 فنجان
  g(`<path d="M24 6 C20 11 28 12 24 18 M33 6 C29 11 37 12 33 18 M42 6 C38 11 46 12 42 18" stroke="${O}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
     <path d="M14 26 H48 V38 C48 48 42 53 31 53 C20 53 14 48 14 38Z" fill="#fff" ${S}/>
     <path d="M48 29 H53 C58 29 58 40 50 41" fill="none" ${S}/>
     <ellipse cx="31" cy="26" rx="17" ry="4" fill="#c98a5a" ${S}/>
     <ellipse cx="31" cy="57" rx="22" ry="4" fill="#fff" ${S}/>`),
  // 14 كوب سفري
  g(`<rect x="19" y="8" width="26" height="8" rx="3" fill="#6a4a3a" ${S}/>
     <path d="M16 16 H48 L44 56 H20Z" fill="#fff" ${S}/>
     <path d="M17.5 28 H46.5 L45.5 42 H18.5Z" fill="#4fb3a5" ${S}/>
     <circle cx="32" cy="35" r="3.5" fill="#fff"/>`),
  // 15 فراشة
  g(`<path d="M32 30 C20 6 4 14 8 30 C10 38 22 40 32 34Z" fill="#f4a9bd" ${S}/>
     <path d="M32 34 C22 40 10 48 18 56 C26 60 32 46 32 40Z" fill="#f08aa6" ${S}/>
     <path d="M32 30 C44 6 60 14 56 30 C54 38 42 40 32 34Z" fill="#f4a9bd" ${S}/>
     <path d="M32 34 C42 40 54 48 46 56 C38 60 32 46 32 40Z" fill="#f08aa6" ${S}/>
     <rect x="29" y="20" width="6" height="30" rx="3" fill="#7a5a7a" ${S}/>
     <path d="M30 20 C28 12 24 10 22 8 M34 20 C36 12 40 10 42 8" stroke="${O}" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  // 16 قطة
  g(`<path d="M10 28 L12 6 L28 17Z" fill="#e5b7c8" ${S}/><path d="M54 28 L52 6 L36 17Z" fill="#e5b7c8" ${S}/>
     <ellipse cx="32" cy="38" rx="23" ry="19" fill="#eec9d6" ${S}/>
     <circle cx="23" cy="34" r="4.4" fill="#fff" ${S}/><circle cx="41" cy="34" r="4.4" fill="#fff" ${S}/>
     <circle cx="23" cy="35" r="2" fill="${O}"/><circle cx="41" cy="35" r="2" fill="${O}"/>
     <path d="M29 42 H35 L32 46Z" fill="#e8505b" ${S}/>
     <path d="M4 38 L18 41 M4 46 L18 45 M60 38 L46 41 M60 46 L46 45" stroke="${O}" stroke-width="2" stroke-linecap="round"/>`),
  // 17 هلال
  g(`<path d="M42 6 C22 8 10 22 12 38 C14 52 30 60 46 54 C32 52 24 40 28 26 C30 16 36 10 42 6Z" fill="#f5c518" ${S}/>
     <polygon points="48,16 50.5,22 57,22.5 52,27 53.5,33.5 48,30 42.5,33.5 44,27 39,22.5 45.5,22" fill="#f5c518" ${S}/>`),
];

/* ----------------------------- الوجوه ----------------------------- */
type Style =
  | "long" | "bob" | "pigtails" | "short" | "cap" | "turban" | "ghutra"
  | "hijab" | "oldw" | "oldm" | "ninja" | "devil" | "zombie" | "curly";

type FaceCfg = {
  skin: string;
  style: Style;
  hair?: string;
  accent?: string;
  beard?: string;
  mustache?: boolean;
  glasses?: "g" | "s";
  blush?: boolean;
  male?: boolean;
};

const skins = {
  fair: "#f6d6bd",
  tan: "#dba67d",
  brown: "#b9764f",
  dark: "#8a5638",
  light: "#f9e0cc",
};

const faces: FaceCfg[] = [
  { skin: skins.fair, style: "long", hair: "#8b7b86", blush: true },
  { skin: skins.tan, style: "long", hair: "#4a3140", blush: true },
  { skin: skins.fair, style: "long", hair: "#b0663f", blush: true },
  { skin: skins.dark, style: "long", hair: "#2f2430", blush: true },
  { skin: skins.tan, style: "pigtails", hair: "#7a4a35", blush: true },
  { skin: skins.brown, style: "pigtails", hair: "#2f2430", blush: true },
  { skin: skins.light, style: "long", hair: "#f0c75a", blush: true },
  { skin: skins.tan, style: "bob", hair: "#3b2a38", blush: true },
  { skin: skins.fair, style: "hijab", accent: "#4fa6b5", blush: true },
  { skin: skins.tan, style: "hijab", accent: "#8a6aa8", blush: true },
  { skin: skins.fair, style: "hijab", accent: "#c79a8f", blush: true },
  { skin: skins.fair, style: "short", hair: "#9b6a45", male: true },
  { skin: skins.tan, style: "short", hair: "#2f2430", male: true },
  { skin: skins.dark, style: "short", hair: "#241a24", male: true, mustache: true },
  { skin: skins.fair, style: "cap", accent: "#4a7fc0", hair: "#6a4a35", male: true },
  { skin: skins.tan, style: "cap", accent: "#f2eef5", hair: "#2f2430", male: true },
  { skin: skins.tan, style: "turban", male: true },
  { skin: skins.brown, style: "turban", male: true, beard: "#2f2430" },
  { skin: skins.tan, style: "ghutra", male: true },
  { skin: skins.fair, style: "ghutra", male: true, beard: "#2f2430", mustache: true },
  { skin: skins.fair, style: "oldw", hair: "#cfcad2", blush: true },
  { skin: skins.tan, style: "oldm", hair: "#e9e5ec", male: true, glasses: "g" },
  { skin: skins.fair, style: "oldm", hair: "#e9e5ec", male: true, beard: "#d7d2da", mustache: true },
  { skin: skins.brown, style: "curly", hair: "#241a24", male: true, glasses: "s" },
  { skin: skins.fair, style: "ninja" },
];
// آخر 3: ninja موجود، نضيف الشيطان والزومبي
faces.push({ skin: "#e24a4a", style: "devil" });
faces.push({ skin: "#86c9b4", style: "zombie" });

const cheeks = (blush?: boolean) =>
  blush
    ? `<ellipse cx="21" cy="43.5" rx="3.6" ry="2.4" fill="#f08aa6" opacity=".45"/><ellipse cx="43" cy="43.5" rx="3.6" ry="2.4" fill="#f08aa6" opacity=".45"/>`
    : "";

const eyes = (angry = false) => `
  <ellipse cx="25.5" cy="36" rx="3.2" ry="3.6" fill="#fff" stroke="${O}" stroke-width="1.6"/>
  <ellipse cx="38.5" cy="36" rx="3.2" ry="3.6" fill="#fff" stroke="${O}" stroke-width="1.6"/>
  <circle cx="26" cy="36.6" r="1.7" fill="${O}"/><circle cx="38" cy="36.6" r="1.7" fill="${O}"/>
  ${
    angry
      ? `<path d="M21 30 L29 33 M43 30 L35 33" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>`
      : ""
  }`;

const brows = (c: string) =>
  `<path d="M22 30.5 Q25.5 28.5 29 30.2 M35 30.2 Q38.5 28.5 42 30.5" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round"/>`;

const nose = `<path d="M32 38.5 Q30.5 42.5 33.5 43" stroke="${O}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".55"/>`;
const mouth = (old = false) =>
  `<path d="M${old ? 28.5 : 27.5} 48 Q32 ${old ? 50 : 52} ${old ? 35.5 : 36.5} 48" stroke="${O}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;

function back(f: FaceCfg): string {
  const h = f.hair ?? "#333";
  switch (f.style) {
    case "long":
      return `<path d="M13 36 C11 10 53 10 51 36 L54 60 L10 60Z" fill="${h}" ${S}/>`;
    case "bob":
      return `<path d="M13 36 C11 10 53 10 51 36 L51 50 L13 50Z" fill="${h}" ${S}/>`;
    case "pigtails":
      return `<circle cx="11.5" cy="36" r="7" fill="${h}" ${S}/><circle cx="52.5" cy="36" r="7" fill="${h}" ${S}/>`;
    case "hijab":
      return `<ellipse cx="32" cy="38" rx="23" ry="26" fill="${f.accent}" ${S}/>
              <path d="M11 50 C18 64 46 64 53 50 L54 62 L10 62Z" fill="${f.accent}" ${S}/>`;
    case "ghutra":
      return `<path d="M9 32 C8 6 56 6 55 32 L58 58 L6 58Z" fill="#fff" ${S}/>`;
    case "oldw":
      return `<circle cx="32" cy="10" r="6.5" fill="${h}" ${S}/><path d="M14 36 C12 14 52 14 50 36 L50 48 L14 48Z" fill="${h}" ${S}/>`;
    case "oldm":
      return `<circle cx="14.5" cy="33" r="6" fill="${h}" ${S}/><circle cx="49.5" cy="33" r="6" fill="${h}" ${S}/>`;
    case "curly":
      return [14, 22, 32, 42, 50]
        .map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 17 : 20}" r="8.5" fill="${h}" ${S}/>`)
        .join("");
    default:
      return "";
  }
}

function front(f: FaceCfg): string {
  const h = f.hair ?? "#333";
  switch (f.style) {
    case "long":
    case "bob":
    case "pigtails":
      return `<path d="M15.5 34 C16 15 48 15 48.5 34 C44 25 33 22 24 25 C20 27 17 30 15.5 34Z" fill="${h}" ${S}/>`;
    case "short":
      return `<path d="M15 33 C13 12 51 12 49 33 C47 27 42 22 32 24 C23 22 17 27 15 33Z" fill="${h}" ${S}/>`;
    case "curly":
      return `<path d="M17 28 C20 22 44 22 47 28 C42 25 22 25 17 28Z" fill="${h}" ${S}/>`;
    case "cap": {
      const a = f.accent ?? "#4a7fc0";
      return `<path d="M15 31 C14 25 18 23 24 24 C30 22 40 22 46 24 C50 23 51 26 49 31Z" fill="${h}" ${S}/>
              <path d="M14 28 C14 9 50 9 50 28Z" fill="${a}" ${S}/>
              <path d="M9 29 H55 Q58 34 48 35 H11Z" fill="${a}" ${S}/>
              <path d="M32 9 V14" stroke="${O}" stroke-width="2"/>`;
    }
    case "turban":
      return `<path d="M13 30 C10 6 54 6 51 30 C44 24 20 24 13 30Z" fill="#fff" ${S}/>
              <path d="M15 22 C26 14 40 14 49 22 M13 27 C26 20 40 20 51 27" stroke="${O}" stroke-width="1.8" fill="none"/>
              <circle cx="32" cy="16" r="3.2" fill="#e8505b" ${S}/>`;
    case "ghutra":
      return `<path d="M14 30 C14 20 50 20 50 30 C44 25 20 25 14 30Z" fill="#fff" ${S}/>
              <ellipse cx="32" cy="17" rx="19" ry="5.5" fill="none" stroke="#2a2430" stroke-width="4.4"/>`;
    case "hijab":
      return `<path d="M15.5 36 C14 14 50 14 48.5 36 C45 27 40 24 32 24 C24 24 19 27 15.5 36Z" fill="${f.accent}" ${S}/>`;
    case "oldw":
      return `<path d="M16 32 C18 17 46 17 48 32 C42 25 22 25 16 32Z" fill="${h}" ${S}/>`;
    case "oldm":
      return `<path d="M25 21 C28 18 36 18 39 21" stroke="${O}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".5"/>`;
    default:
      return "";
  }
}

function faceSvg(f: FaceCfg): string {
  // شخصيات خاصة
  if (f.style === "ninja") {
    return `
      <ellipse cx="32" cy="36" rx="17.5" ry="19.5" fill="#2b2b3a" ${S}/>
      <path d="M15 31 C20 27 44 27 49 31 L49 42 C44 46 20 46 15 42Z" fill="${f.skin}" ${S}/>
      <path d="M21 36 Q25.5 33 30 36 Q25.5 39 21 36Z M34 36 Q38.5 33 43 36 Q38.5 39 34 36Z" fill="#fff" ${S}/>
      <circle cx="26" cy="36" r="1.6" fill="${O}"/><circle cx="39" cy="36" r="1.6" fill="${O}"/>
      <path d="M47 24 C56 22 60 30 58 36 C54 30 50 28 47 28Z" fill="#e8505b" ${S}/>`;
  }
  if (f.style === "devil") {
    return `
      <path d="M14 26 L12 6 L28 18Z" fill="#b83232" ${S}/><path d="M50 26 L52 6 L36 18Z" fill="#b83232" ${S}/>
      <ellipse cx="16" cy="37" rx="3.4" ry="4.6" fill="${f.skin}" ${S}/><ellipse cx="48" cy="37" rx="3.4" ry="4.6" fill="${f.skin}" ${S}/>
      <ellipse cx="32" cy="36" rx="16.5" ry="18.5" fill="${f.skin}" ${S}/>
      ${eyes(true)}
      <path d="M32 39 Q30.5 42 33 42.5" stroke="${O}" stroke-width="1.6" fill="none"/>
      <path d="M23 47 Q32 55 41 47Z" fill="#fff" ${S}/>
      <path d="M26 48 V51 M32 48 V53 M38 48 V51" stroke="${O}" stroke-width="1.4"/>`;
  }
  if (f.style === "zombie") {
    return `
      <ellipse cx="15.5" cy="37" rx="3.2" ry="4.4" fill="${f.skin}" ${S}/><ellipse cx="48.5" cy="37" rx="3.2" ry="4.4" fill="${f.skin}" ${S}/>
      <ellipse cx="32" cy="36" rx="16.5" ry="18.5" fill="${f.skin}" ${S}/>
      <path d="M19 24 H45" stroke="${O}" stroke-width="2"/><path d="M24 21.5 V26.5 M30 21.5 V26.5 M36 21.5 V26.5 M42 21.5 V26.5" stroke="${O}" stroke-width="1.8"/>
      <ellipse cx="25" cy="35" rx="4.2" ry="4.6" fill="#fff" stroke="${O}" stroke-width="1.6"/><circle cx="25.4" cy="35.6" r="1.8" fill="${O}"/>
      <ellipse cx="39" cy="36" rx="3" ry="3.2" fill="#fff" stroke="${O}" stroke-width="1.6"/><circle cx="38.6" cy="36.4" r="1.4" fill="${O}"/>
      <path d="M23 47 L27 45 L31 48 L35 45 L39 48 L42 46" stroke="${O}" stroke-width="2.2" fill="none" stroke-linejoin="round"/>
      <path d="M44 40 L48 44 M48 40 L44 44" stroke="${O}" stroke-width="1.6"/>`;
  }

  const hasBeard = !!f.beard;
  const old = f.style === "oldw" || f.style === "oldm";
  const browColor = f.hair && f.male ? f.hair : O;
  const eyeBrows = f.male || old ? brows(f.style === "oldm" ? "#9a949c" : browColor) : "";

  let out = back(f);
  // أذنين
  if (f.style !== "hijab") {
    out += `<ellipse cx="15.5" cy="38" rx="3" ry="4.2" fill="${f.skin}" ${S}/><ellipse cx="48.5" cy="38" rx="3" ry="4.2" fill="${f.skin}" ${S}/>`;
  }
  out += `<ellipse cx="32" cy="36" rx="16.5" ry="18.5" fill="${f.skin}" ${S}/>`;
  if (hasBeard) {
    out += `<path d="M16 41 C16 62 48 62 48 41 C45 50 38 52 32 52 C26 52 19 50 16 41Z" fill="${f.beard}" ${S}/>`;
  }
  out += cheeks(f.blush) + eyes() + eyeBrows + nose;
  if (f.mustache) {
    out += `<path d="M24 44.5 Q28 41.5 32 44 Q36 41.5 40 44.5 Q36 47.5 32 45.5 Q28 47.5 24 44.5Z" fill="${f.beard ?? f.hair ?? "#2f2430"}" ${S}/>`;
  }
  out += mouth(old);
  if (f.style === "oldw" || f.style === "oldm") {
    out += `<path d="M21 28.5 H27 M37 28.5 H43" stroke="${O}" stroke-width="1.2" opacity=".35"/>`;
  }
  if (f.glasses === "g") {
    out += `<circle cx="25.5" cy="36" r="6" fill="#bfe6f5" fill-opacity=".35" ${S} stroke-width="2"/><circle cx="38.5" cy="36" r="6" fill="#bfe6f5" fill-opacity=".35" ${S} stroke-width="2"/><path d="M31.5 35.5 H32.5" stroke="${O}" stroke-width="2"/>`;
  } else if (f.glasses === "s") {
    out += `<path d="M18 32 H46 V37 C46 41 41 42 38.5 42 C35.5 42 33.5 40 32 37 C30.5 40 28.5 42 25.5 42 C23 42 18 41 18 37Z" fill="#22202a" ${S}/><path d="M22 34.5 L26 33.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>`;
  }
  out += front(f);
  return out;
}

const all: string[] = [...objects, ...faces.map(faceSvg)];

export const AVATAR_COUNT = all.length; // 45 (كرتونية)
export const CLASSIC_AVATARS: string[] = all.map((_, i) => `a${i}`);
export { PRO_AVATARS };
/** كل الأفاتارات: الكرتونية (a) ثم الفخمة (b) */
export const AVATARS: string[] = [...CLASSIC_AVATARS, ...PRO_AVATARS];

/** يرجع محتوى SVG (viewBox 0 0 64 64) أو null لو المعرّف مش أفاتار */
export function avatarSvg(id: string | null | undefined): string | null {
  if (!id) return null;
  if (/^b\d{1,2}$/.test(id)) return proAvatarSvg(id);
  if (!/^a\d{1,2}$/.test(id)) return null;
  return all[Number(id.slice(1))] ?? null;
}
