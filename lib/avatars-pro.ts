// مجموعة "فخمة" شبه واقعية (36 صورة): 18 رمز ذهبي + 18 صدر شخصية بتدرجات وإضاءة
// المعرّف: b0 ... b35  — كل صورة داخل ميدالية بإطار ذهبي
type Tone = [string, string, string]; // [فاتح, أساسي, ظل]

const SK: Record<string, Tone> = {
  pale: ["#fde8d6", "#f2c9aa", "#d99f7c"],
  olive: ["#f1cfa9", "#dcab80", "#b8805a"],
  tan: ["#e4b389", "#c78c60", "#9c6642"],
  brown: ["#bf8760", "#9c6746", "#744730"],
  dark: ["#936248", "#704530", "#4d2d1f"],
};
const HR: Record<string, Tone> = {
  brown: ["#9a6a4a", "#5e3a24", "#35190d"],
  blonde: ["#f7e1a0", "#dcb35e", "#a9802f"],
  black: ["#58506a", "#26222f", "#0c0b11"],
  red: ["#e08a60", "#aa4a22", "#6a2510"],
  grey: ["#f4f2f6", "#c8c4cd", "#8c8894"],
  dbrown: ["#725140", "#40291b", "#22130a"],
};

const BGS: [string, string][] = [
  ["#34457a", "#101830"],
  ["#7a2f4a", "#2a0f1c"],
  ["#1f6f6a", "#0b2a2e"],
  ["#4a3a6a", "#17102a"],
  ["#3b3b46", "#101015"],
  ["#7a5a1f", "#241808"],
];

const lin = (id: string, t: Tone, x2 = 1, y2 = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${t[0]}"/><stop offset=".5" stop-color="${t[1]}"/><stop offset="1" stop-color="${t[2]}"/></linearGradient>`;

const baseDefs = (u: string, bg: number, skin?: Tone, hair?: Tone) => {
  const [b1, b2] = BGS[bg % BGS.length];
  return `<defs>
    <radialGradient id="${u}bg" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="${b1}"/><stop offset="1" stop-color="${b2}"/></radialGradient>
    <linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".45" stop-color="#f3c54b"/><stop offset="1" stop-color="#a8731a"/></linearGradient>
    <linearGradient id="${u}gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".5" stop-color="#e2ad34"/><stop offset="1" stop-color="#8a5a12"/></linearGradient>
    <clipPath id="${u}c"><circle cx="32" cy="32" r="29.2"/></clipPath>
    ${skin ? `<radialGradient id="${u}s" cx=".38" cy=".32" r=".85"><stop offset="0" stop-color="${skin[0]}"/><stop offset=".55" stop-color="${skin[1]}"/><stop offset="1" stop-color="${skin[2]}"/></radialGradient>
    <linearGradient id="${u}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skin[2]}"/><stop offset="1" stop-color="${skin[1]}"/></linearGradient>` : ""}
    ${hair ? lin(`${u}h`, hair) : ""}
    <linearGradient id="${u}gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a8a98"/><stop offset=".5" stop-color="#1a1a22"/><stop offset="1" stop-color="#050508"/></linearGradient>
  </defs>`;
};

const frame = (u: string, body: string) =>
  `<circle cx="32" cy="32" r="31" fill="url(#${u}bg)"/><g clip-path="url(#${u}c)">${body}</g><circle cx="32" cy="32" r="30.2" fill="none" stroke="url(#${u}gr)" stroke-width="1.7"/><circle cx="32" cy="32" r="29" fill="none" stroke="#000" stroke-opacity=".25" stroke-width=".6"/>`;

const gem = (u: string, id: string, c1: string, c2: string) =>
  `<radialGradient id="${u}${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`;

/* ----------------------------- الرموز الذهبية ----------------------------- */
const emblem = (n: number, u: string): string => {
  const d = (extra = "", bg = n) => baseDefs(u, bg).replace("</defs>", `${extra}</defs>`);
  const G = `url(#${u}g)`;
  switch (n) {
    case 0: // تاج
      return d(gem(u, "r", "#ff8a8a", "#a0121f") + gem(u, "b", "#9fd4ff", "#1c4fa0") + gem(u, "e", "#9ff0c0", "#0f7a45")) +
        frame(u, `<path d="M10 44 L8 20 L21 31 L32 12 L43 31 L56 20 L54 44Z" fill="${G}" stroke="#7a4f0e" stroke-width=".8" stroke-linejoin="round"/>
        <path d="M10 44 L8 20 L21 31 L32 12" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>
        <rect x="10" y="44" width="44" height="8" rx="1.5" fill="${G}" stroke="#7a4f0e" stroke-width=".8"/>
        <circle cx="8" cy="19" r="3" fill="url(#${u}r)"/><circle cx="32" cy="11.5" r="3.4" fill="url(#${u}b)"/><circle cx="56" cy="19" r="3" fill="url(#${u}r)"/>
        <circle cx="20" cy="48" r="2.2" fill="url(#${u}e)"/><circle cx="32" cy="48" r="2.6" fill="url(#${u}b)"/><circle cx="44" cy="48" r="2.2" fill="url(#${u}e)"/>`);
    case 1: // ألماس
      return d() + frame(u, `<polygon points="18,24 46,24 54,32 32,56 10,32" fill="#7cc4ee"/>
        <polygon points="18,24 32,24 22,32 10,32" fill="#b7e4fb"/><polygon points="32,24 46,24 54,32 42,32" fill="#9bd5f3"/>
        <polygon points="22,32 42,32 32,56" fill="#3b86c4"/><polygon points="10,32 22,32 32,56" fill="#5aa6dc"/><polygon points="54,32 42,32 32,56" fill="#2f74b0"/>
        <polygon points="32,24 42,32 22,32" fill="#d9f2ff"/>
        <path d="M18 24 L46 24 L54 32 L32 56 L10 32Z M10 32 H54 M22 32 L32 24 L42 32 M22 32 L32 56 L42 32" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".7" stroke-linejoin="round"/>
        <path d="M20 18 l1 -4 l1 4 l4 1 l-4 1 l-1 4 l-1 -4 l-4 -1Z" fill="#fff"/>`);
    case 2: // وردة
      return d(`<radialGradient id="${u}p" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ff6a7a"/><stop offset="1" stop-color="#8e0f26"/></radialGradient>`) +
        frame(u, `<path d="M32 36 C32 46 30 52 26 60" stroke="#2a7a3a" stroke-width="2.6" fill="none"/>
        <path d="M30 48 C22 46 20 40 22 38 C28 38 30 42 30 48Z" fill="#2f9a48"/>
        <circle cx="32" cy="26" r="15" fill="url(#${u}p)"/>
        <path d="M20 22 C22 12 42 12 44 22 C40 18 24 18 20 22Z" fill="#c61c3a"/>
        <path d="M22 30 C22 40 42 40 42 30 C38 35 26 35 22 30Z" fill="#a3122c"/>
        <path d="M32 14 C24 16 22 26 30 28 C34 28 36 24 33 22 C31 21 29 23 31 24" fill="none" stroke="#ffb3bd" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M27 18 C30 15 36 15 38 18" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" fill="none" stroke-linecap="round"/>`);
    case 3: { // أسد
      const mane = Array.from({ length: 14 }, (_, i) => {
        const a = (i * 360) / 14;
        return `<ellipse cx="32" cy="12" rx="6.2" ry="10" transform="rotate(${a} 32 32)" fill="url(#${u}mn)"/>`;
      }).join("");
      return d(`<linearGradient id="${u}mn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4a12"/><stop offset="1" stop-color="#c98a2a"/></linearGradient>` + lin(`${u}f`, ["#f6d9a0", "#e0aa5e", "#b57a35"])) +
        frame(u, `${mane}<circle cx="32" cy="32" r="14" fill="url(#${u}f)"/>
        <ellipse cx="32" cy="38" rx="7.5" ry="6" fill="#f7e3bf"/>
        <path d="M28.5 34.5 H35.5 L32 38.5Z" fill="#3a2418"/>
        <path d="M32 38.5 V41 M28 42 Q32 44.5 36 42" stroke="#3a2418" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        <ellipse cx="26.5" cy="29" rx="2.2" ry="1.7" fill="#fff"/><ellipse cx="37.5" cy="29" rx="2.2" ry="1.7" fill="#fff"/>
        <circle cx="26.8" cy="29" r="1.3" fill="#7a4a12"/><circle cx="37.2" cy="29" r="1.3" fill="#7a4a12"/><circle cx="26.5" cy="28.5" r=".45" fill="#fff"/><circle cx="36.9" cy="28.5" r=".45" fill="#fff"/>
        <path d="M23 26 L29 28 M41 26 L35 28" stroke="#6a3c10" stroke-width="1.3" stroke-linecap="round"/>`);
    }
    case 4: // صقر
      return d(lin(`${u}f`, ["#ffffff", "#e8e4de", "#b9b2a8"]) + lin(`${u}k`, ["#ffe58a", "#f2b82a", "#b27812"]) + lin(`${u}w`, ["#8a6a4a", "#4e3622", "#2a190d"])) +
        frame(u, `<path d="M6 56 C8 36 18 24 32 22 C46 24 56 36 58 56Z" fill="url(#${u}w)"/>
        <path d="M18 34 C16 20 26 12 32 12 C38 12 48 20 46 34 C44 44 38 50 32 50 C26 50 20 44 18 34Z" fill="url(#${u}f)"/>
        <path d="M22 18 C26 14 38 14 42 18 C38 17 26 17 22 18Z" fill="#6a4a2a"/>
        <path d="M32 27 C25 27 24 36 28 42 L32 52 L36 42 C40 36 39 27 32 27Z" fill="url(#${u}k)"/>
        <path d="M32 27 C30 33 31 40 32 52" stroke="#a36d0f" stroke-width=".8" fill="none"/>
        <circle cx="25" cy="26" r="3.4" fill="#f2b82a"/><circle cx="39" cy="26" r="3.4" fill="#f2b82a"/>
        <circle cx="25.4" cy="26" r="1.7" fill="#111"/><circle cx="38.6" cy="26" r="1.7" fill="#111"/><circle cx="25" cy="25.4" r=".55" fill="#fff"/><circle cx="38.2" cy="25.4" r=".55" fill="#fff"/>
        <path d="M19 22 L28 25 M45 22 L36 25" stroke="#3a2412" stroke-width="1.8" stroke-linecap="round"/>`);
    case 5: // ذئب
      return d(lin(`${u}f`, ["#d6d8de", "#9498a4", "#5a5d6a"])) +
        frame(u, `<path d="M10 14 L24 22 L40 22 L54 14 L52 38 C50 50 40 58 32 58 C24 58 14 50 12 38Z" fill="url(#${u}f)"/>
        <path d="M10 14 L22 22 L14 34Z" fill="#6a6d7a"/><path d="M54 14 L42 22 L50 34Z" fill="#6a6d7a"/>
        <path d="M24 44 C24 52 40 52 40 44 C38 48 26 48 24 44Z" fill="#eceef2"/>
        <path d="M32 38 C28 38 26 41 28 44 L32 47 L36 44 C38 41 36 38 32 38Z" fill="#2a2a32"/>
        <path d="M32 47 V52" stroke="#2a2a32" stroke-width="1.2"/>
        <path d="M19 30 Q24 27 29 31 Q24 34 19 30Z M45 30 Q40 27 35 31 Q40 34 45 30Z" fill="#f4d34a"/>
        <circle cx="25" cy="30.4" r="1.3" fill="#111"/><circle cx="39" cy="30.4" r="1.3" fill="#111"/>
        <path d="M19 26 L28 29.5 M45 26 L36 29.5" stroke="#2a2a32" stroke-width="1.4" stroke-linecap="round"/>`);
    case 6: // فهد أسود
      return d(lin(`${u}f`, ["#4a4a58", "#1d1d26", "#08080c"])) +
        frame(u, `<circle cx="16" cy="18" r="7" fill="#15151c"/><circle cx="48" cy="18" r="7" fill="#15151c"/><circle cx="16" cy="18" r="3.6" fill="#5a3a4a"/><circle cx="48" cy="18" r="3.6" fill="#5a3a4a"/>
        <ellipse cx="32" cy="34" rx="20" ry="19" fill="url(#${u}f)"/>
        <ellipse cx="32" cy="43" rx="9" ry="6.5" fill="#34343e"/>
        <path d="M28 38 H36 L32 42.5Z" fill="#c8607a"/><path d="M32 42.5 V46 M27.5 46.5 Q32 49.5 36.5 46.5" stroke="#0a0a0e" stroke-width="1.1" fill="none"/>
        <path d="M18 30 Q24 26 30 31 Q24 35 18 30Z M46 30 Q40 26 34 31 Q40 35 46 30Z" fill="#7de08a"/>
        <ellipse cx="24.5" cy="30.6" rx=".9" ry="2.4" fill="#000"/><ellipse cx="39.5" cy="30.6" rx=".9" ry="2.4" fill="#000"/><circle cx="23.5" cy="29.5" r=".5" fill="#fff"/><circle cx="38.5" cy="29.5" r=".5" fill="#fff"/>
        <path d="M6 40 L19 42 M6 46 L19 45 M58 40 L45 42 M58 46 L45 45" stroke="#cfd0dc" stroke-opacity=".7" stroke-width=".7" stroke-linecap="round"/>`);
    case 7: // خاتم ألماس
      return d(gem(u, "d", "#e6f7ff", "#3f95d0")) +
        frame(u, `<ellipse cx="32" cy="40" rx="17" ry="15" fill="none" stroke="#6b430c" stroke-width="7.5"/>
        <ellipse cx="32" cy="40" rx="17" ry="15" fill="none" stroke="${`url(#${u}g)`}" stroke-width="5.4"/>
        <ellipse cx="32" cy="40" rx="17" ry="15" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1" stroke-dasharray="14 40" stroke-dashoffset="-6"/>
        <polygon points="23,13 41,13 46,19 32,31 18,19" fill="url(#${u}d)"/>
        <path d="M18 19 H46 M26 13 L32 31 L38 13 M23 13 L32 19 L41 13" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width=".7" stroke-linejoin="round"/>
        <path d="M32 4 l1.3 4 l4 1.3 l-4 1.3 l-1.3 4 l-1.3 -4 l-4 -1.3 l4 -1.3Z" fill="#fff"/>`);
    case 8: // درع بتاج
      return d(lin(`${u}sh`, ["#5a6a9a", "#2c3a6a", "#141c3a"])) +
        frame(u, `<path d="M32 8 L52 14 V32 C52 44 43 52 32 58 C21 52 12 44 12 32 V14Z" fill="${G}" stroke="#7a4f0e" stroke-width=".8"/>
        <path d="M32 12 L48 17 V32 C48 42 41 48 32 53 C23 48 16 42 16 32 V17Z" fill="url(#${u}sh)"/>
        <path d="M22 36 L20 24 L27 29 L32 20 L37 29 L44 24 L42 36Z" fill="${G}" stroke="#7a4f0e" stroke-width=".6" stroke-linejoin="round"/>
        <rect x="22" y="36" width="20" height="4" rx="1" fill="${G}" stroke="#7a4f0e" stroke-width=".6"/>
        <circle cx="32" cy="19.5" r="1.8" fill="#ff6a7a"/>
        <path d="M18 18 L30 15" stroke="#fff" stroke-opacity=".4" stroke-width="1.2" stroke-linecap="round"/>`);
    case 9: // قطعة شطرنج (ملك)
      return d() + frame(u, `<path d="M32 8 V16 M28 12 H36" stroke="${G}" stroke-width="3" stroke-linecap="round"/>
        <path d="M24 50 C24 40 28 38 28 32 C22 28 24 20 32 20 C40 20 42 28 36 32 C36 38 40 40 40 50Z" fill="${G}" stroke="#7a4f0e" stroke-width=".8" stroke-linejoin="round"/>
        <path d="M28 24 C28 28 29 30 29 34" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        <rect x="19" y="50" width="26" height="5" rx="2" fill="${G}" stroke="#7a4f0e" stroke-width=".8"/>
        <rect x="16" y="55" width="32" height="3.5" rx="1.5" fill="url(#${u}gr)" stroke="#7a4f0e" stroke-width=".6"/>`);
    case 10: { // ساعة فاخرة
      const marks = Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const r1 = i % 3 === 0 ? 14 : 15.5;
        return `<line x1="${(32 + r1 * Math.sin(a)).toFixed(1)}" y1="${(32 - r1 * Math.cos(a)).toFixed(1)}" x2="${(32 + 17.5 * Math.sin(a)).toFixed(1)}" y2="${(32 - 17.5 * Math.cos(a)).toFixed(1)}" stroke="#f3d27a" stroke-width="${i % 3 === 0 ? 1.8 : 1}" stroke-linecap="round"/>`;
      }).join("");
      return d(lin(`${u}dl`, ["#2c3550", "#10162a", "#05070f"])) +
        frame(u, `<circle cx="32" cy="32" r="23" fill="${G}"/><circle cx="32" cy="32" r="20" fill="url(#${u}gr)"/><circle cx="32" cy="32" r="19" fill="url(#${u}dl)"/>
        ${marks}
        <path d="M32 32 L32 19" stroke="#f3d27a" stroke-width="2" stroke-linecap="round"/><path d="M32 32 L42 36" stroke="#f3d27a" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="32" cy="32" r="2" fill="#f3d27a"/>
        <path d="M18 24 C22 16 36 14 44 18" stroke="#fff" stroke-opacity=".28" stroke-width="2" fill="none" stroke-linecap="round"/>`);
    }
    case 11: // هلال ونجمة
      return d() + frame(u, `<path d="M40 9 C22 10 11 24 13 38 C15 51 29 58 44 53 C31 50 24 40 27 28 C29 19 34 13 40 9Z" fill="${G}" stroke="#7a4f0e" stroke-width=".8"/>
        <polygon points="46,16 48.4,22.4 55,22.8 50,27 51.6,33.6 46,30 40.4,33.6 42,27 37,22.8 43.6,22.4" fill="${G}" stroke="#7a4f0e" stroke-width=".7" stroke-linejoin="round"/>
        <path d="M17 36 C17 26 23 18 32 13" stroke="#fff" stroke-opacity=".5" stroke-width="1.3" fill="none" stroke-linecap="round"/>`);
    case 12: // فراشة لامعة
      return d(`<linearGradient id="${u}w1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7ee0ff"/><stop offset=".55" stop-color="#4a6af0"/><stop offset="1" stop-color="#8a2fc9"/></linearGradient><linearGradient id="${u}w2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b78bff"/><stop offset="1" stop-color="#4a2a9a"/></linearGradient>`) +
        frame(u, `<path d="M31 30 C20 8 4 14 8 30 C10 38 22 40 31 34Z" fill="url(#${u}w1)"/><path d="M31 35 C22 40 10 46 17 55 C25 60 31 47 31 40Z" fill="url(#${u}w2)"/>
        <path d="M33 30 C44 8 60 14 56 30 C54 38 42 40 33 34Z" fill="url(#${u}w1)"/><path d="M33 35 C42 40 54 46 47 55 C39 60 33 47 33 40Z" fill="url(#${u}w2)"/>
        <circle cx="19" cy="27" r="3.6" fill="#fff" fill-opacity=".35"/><circle cx="45" cy="27" r="3.6" fill="#fff" fill-opacity=".35"/>
        <rect x="30.2" y="20" width="3.6" height="32" rx="1.8" fill="#2a2038"/>
        <path d="M31 20 C29 13 25 11 23 9 M33 20 C35 13 39 11 41 9" stroke="#e8d6ff" stroke-width="1.2" fill="none" stroke-linecap="round"/>`);
    case 13: // ريشة طاووس
      return d(`<radialGradient id="${u}e1" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#14306a"/><stop offset=".35" stop-color="#1b8aa8"/><stop offset=".6" stop-color="#2fb25a"/><stop offset="1" stop-color="#d9b13a"/></radialGradient>`) +
        frame(u, `<path d="M32 62 C30 48 31 38 32 28" stroke="#3a9a5a" stroke-width="1.8" fill="none"/>
        ${Array.from({ length: 16 }, (_, i) => `<path d="M32 40 L${(32 + 22 * Math.sin(((i - 7.5) * 8 * Math.PI) / 180)).toFixed(1)} ${(40 - 22 * Math.cos(((i - 7.5) * 8 * Math.PI) / 180)).toFixed(1)}" stroke="#2fb25a" stroke-width=".8" opacity=".7"/>`).join("")}
        <ellipse cx="32" cy="24" rx="13" ry="16" fill="url(#${u}e1)"/><ellipse cx="32" cy="24" rx="7" ry="9" fill="#127a9a"/><ellipse cx="32" cy="24" rx="3.6" ry="5.2" fill="#10285e"/><ellipse cx="31" cy="22" rx="1.2" ry="1.8" fill="#9fd4ff" opacity=".8"/>`);
    case 14: // قلب ياقوت بأجنحة
      return d(`<radialGradient id="${u}h" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ff8a9a"/><stop offset=".6" stop-color="#d0183a"/><stop offset="1" stop-color="#6a0818"/></radialGradient>`) +
        frame(u, `<path d="M28 34 C16 24 6 26 4 34 C10 32 14 34 14 38 C18 36 20 38 20 42 C24 40 28 40 28 34Z" fill="${G}" stroke="#7a4f0e" stroke-width=".6"/>
        <path d="M36 34 C48 24 58 26 60 34 C54 32 50 34 50 38 C46 36 44 38 44 42 C40 40 36 40 36 34Z" fill="${G}" stroke="#7a4f0e" stroke-width=".6"/>
        <path d="M32 54 C10 40 12 18 25 18 C29 18 32 21 32 24 C32 21 35 18 39 18 C52 18 54 40 32 54Z" fill="url(#${u}h)" stroke="#5a0412" stroke-width=".8"/>
        <path d="M18 26 C19 22 23 21 25 22" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
    case 15: // جمجمة بتاج
      return d(lin(`${u}sk`, ["#ffffff", "#e6e2dc", "#a9a39a"])) +
        frame(u, `<path d="M32 22 C20 22 16 32 19 40 C20 43 23 44 23 48 H41 C41 44 44 43 45 40 C48 32 44 22 32 22Z" fill="url(#${u}sk)"/>
        <rect x="24" y="47" width="16" height="7" rx="2" fill="url(#${u}sk)"/>
        <ellipse cx="26" cy="35" rx="4.2" ry="4.6" fill="#15121c"/><ellipse cx="38" cy="35" rx="4.2" ry="4.6" fill="#15121c"/>
        <path d="M32 40 L29.6 44 H34.4Z" fill="#15121c"/><path d="M28 48 V53 M32 48 V53 M36 48 V53" stroke="#8c867c" stroke-width="1"/>
        <path d="M20 22 L19 11 L26 17 L32 8 L38 17 L45 11 L44 22Z" fill="${G}" stroke="#7a4f0e" stroke-width=".7" stroke-linejoin="round"/>
        <circle cx="32" cy="9" r="2" fill="#ff6a7a"/>`);
    case 16: // شعلة
      return d(`<linearGradient id="${u}f1" x1=".5" y1="1" x2=".5" y2="0"><stop offset="0" stop-color="#ffe45a"/><stop offset=".45" stop-color="#ff8a1f"/><stop offset="1" stop-color="#d4231a"/></linearGradient>`) +
        frame(u, `<path d="M32 6 C34 18 48 22 48 38 C48 50 40 58 32 58 C24 58 16 50 16 40 C16 32 22 28 22 20 C26 24 28 26 30 24 C32 20 30 12 32 6Z" fill="url(#${u}f1)"/>
        <path d="M32 28 C34 36 40 38 40 46 C40 52 36 56 32 56 C28 56 24 52 24 46 C24 40 30 36 32 28Z" fill="#ffd25a"/>
        <path d="M32 40 C33 45 36 46 36 50 C36 53 34 55 32 55 C30 55 28 53 28 50 C28 46 31 45 32 40Z" fill="#fff6c4"/>`);
    default: // 17 صاعقة
      return d() + frame(u, `<path d="M36 5 L14 36 H27 L22 59 L50 24 H35Z" fill="${G}" stroke="#7a4f0e" stroke-width=".9" stroke-linejoin="round"/>
        <path d="M34 9 L19 33" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round"/>`);
  }
};

/* ----------------------------- الصدور (شخصيات) ----------------------------- */
type Bust = {
  skin: keyof typeof SK;
  hair?: keyof typeof HR;
  style: "long" | "wavy" | "bob" | "hijab" | "short" | "afro" | "ghutra" | "shemagh" | "cap" | "bald" | "swept";
  cloth: "suit" | "thobe" | "blazer" | "dress" | "casual";
  color?: string; // لون الملابس/الحجاب
  beard?: boolean;
  glasses?: boolean;
  female?: boolean;
  iris?: string;
  lip?: string;
  bg: number;
  old?: boolean;
};

const busts: Bust[] = [
  { skin: "pale", hair: "brown", style: "long", cloth: "blazer", color: "#2c3350", female: true, iris: "#6a8a4a", lip: "#c4566a", bg: 0 },
  { skin: "pale", hair: "blonde", style: "wavy", cloth: "dress", color: "#8a2f4a", female: true, iris: "#4a86c8", lip: "#d0485e", bg: 1 },
  { skin: "olive", hair: "black", style: "long", cloth: "blazer", color: "#e8e2da", female: true, iris: "#4a2e1a", lip: "#b8485a", bg: 2 },
  { skin: "pale", hair: "red", style: "swept", cloth: "dress", color: "#1f6a5a", female: true, iris: "#3a7a5a", lip: "#c0485a", bg: 4 },
  { skin: "olive", style: "hijab", cloth: "dress", color: "#20202c", female: true, iris: "#4a2e1a", lip: "#b8566a", bg: 3 },
  { skin: "pale", style: "hijab", cloth: "dress", color: "#27365e", female: true, iris: "#5a7a4a", lip: "#c4566a", bg: 0 },
  { skin: "tan", style: "hijab", cloth: "dress", color: "#c97a8f", female: true, iris: "#4a2e1a", lip: "#b8485a", bg: 1 },
  { skin: "brown", hair: "black", style: "bob", cloth: "blazer", color: "#7a2f4a", female: true, iris: "#2a1a10", lip: "#a8384a", bg: 5 },
  { skin: "pale", hair: "brown", style: "short", cloth: "suit", color: "#c2263a", iris: "#5a4a2a", bg: 0, beard: false },
  { skin: "olive", hair: "black", style: "swept", cloth: "suit", color: "#2a5ac8", iris: "#2a1a10", bg: 4 },
  { skin: "tan", hair: "dbrown", style: "short", cloth: "suit", color: "#d4a32a", iris: "#3a2414", bg: 3, beard: true },
  { skin: "olive", style: "ghutra", cloth: "thobe", iris: "#2a1a10", bg: 2, beard: true },
  { skin: "tan", style: "shemagh", cloth: "thobe", iris: "#2a1a10", bg: 5 },
  { skin: "olive", hair: "black", style: "short", cloth: "suit", color: "#222", iris: "#2a1a10", bg: 4, glasses: true, beard: true },
  { skin: "dark", hair: "black", style: "afro", cloth: "casual", color: "#e8c04a", iris: "#1a0e08", bg: 1 },
  { skin: "pale", hair: "grey", style: "swept", cloth: "suit", color: "#5a2a8a", iris: "#6a86a8", bg: 0, beard: true, old: true },
  { skin: "tan", hair: "dbrown", style: "cap", cloth: "casual", color: "#2a5ac8", iris: "#3a2414", bg: 2 },
  { skin: "brown", style: "bald", cloth: "suit", color: "#222", iris: "#2a1a10", bg: 3, beard: true },
];

function hairBack(b: Bust, u: string): string {
  const H = `url(#${u}h)`;
  switch (b.style) {
    case "long":
      return `<path d="M17 30 C14 6 50 6 47 30 L51 64 L13 64Z" fill="${H}"/>`;
    case "wavy":
      return `<path d="M16 28 C13 5 51 5 48 28 C52 38 48 44 52 52 C54 58 50 62 54 64 L10 64 C14 62 10 58 12 52 C16 44 12 38 16 28Z" fill="${H}"/>`;
    case "bob":
      return `<path d="M16 30 C13 7 51 7 48 30 L49 46 C44 50 20 50 15 46Z" fill="${H}"/>`;
    case "afro":
      return `<circle cx="32" cy="17" r="15.5" fill="${H}"/><circle cx="20" cy="22" r="8" fill="${H}"/><circle cx="44" cy="22" r="8" fill="${H}"/>`;
    case "ghutra":
    case "shemagh":
      return `<path d="M13 30 C11 4 53 4 51 30 L58 64 L6 64Z" fill="${b.style === "ghutra" ? "#f4f1ec" : `url(#${u}shp)`}"/>
              <path d="M13 30 L8 64 M51 30 L56 64 M20 40 L16 64 M44 40 L48 64" stroke="#000" stroke-opacity=".12" stroke-width="1"/>`;
    default:
      return "";
  }
}

function hairFront(b: Bust, u: string): string {
  const H = `url(#${u}h)`;
  const hi = `<path d="M24 14 C30 11 38 12 41 16" stroke="#fff" stroke-opacity=".28" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  switch (b.style) {
    case "long":
    case "wavy":
    case "swept":
      return `<path d="M19.5 29 C19 12 45 10 44.5 29 C42 21 34 17 27 20 C23 22 21 25 19.5 29Z" fill="${H}"/>${hi}`;
    case "bob":
      return `<path d="M19.5 28 C19 12 45 10 44.5 28 C41 20 25 19 19.5 28Z" fill="${H}"/>${hi}`;
    case "short":
      return `<path d="M19.5 27 C18 9 46 9 44.5 27 C43.5 21 40 17 32 17.5 C25 17 21 21 19.5 27Z" fill="${H}"/>${hi}`;
    case "afro":
      return `<path d="M20 25 C22 17 42 17 44 25 C40 21 24 21 20 25Z" fill="${H}"/>`;
    case "cap":
      return `<path d="M19.5 24 C19 22 21 19 25 18 L39 18 C43 19 45 22 44.5 24 C42 20 22 20 19.5 24Z" fill="${H}"/>
        <path d="M18.5 22 C18 4 46 4 45.5 22Z" fill="${b.color}"/>
        <path d="M18 22 H46 C51 22.5 52 25.5 46.5 26 H19Z" fill="${b.color}" stroke="#000" stroke-opacity=".25" stroke-width=".6"/>
        <path d="M24 9 C30 6 38 7 41 10" stroke="#fff" stroke-opacity=".3" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    case "ghutra":
      return `<path d="M17 27 C15 5 49 5 47 27 C43 19 21 19 17 27Z" fill="#f4f1ec"/>
              <path d="M22 12 C28 9 38 9 43 13" stroke="#000" stroke-opacity=".08" stroke-width="1.4" fill="none"/>
              <ellipse cx="32" cy="15.2" rx="14.6" ry="3.5" fill="none" stroke="#17171d" stroke-width="3"/>`;
    case "shemagh":
      return `<path d="M17 27 C15 5 49 5 47 27 C43 19 21 19 17 27Z" fill="url(#${u}shp)"/>
              <ellipse cx="32" cy="15.2" rx="14.6" ry="3.5" fill="none" stroke="#17171d" stroke-width="3"/>`;
    case "hijab":
      return `<path d="M16.5 32 C13 6 51 6 47.5 32 C48.5 40 46 47 42 51 C45 44 44 36 44 30 C42 20 22 20 20 30 C20 36 19 44 22 51 C18 47 15.5 40 16.5 32Z" fill="${b.color}"/>
              <path d="M22 14 C28 10 38 10 43 15" stroke="#fff" stroke-opacity=".18" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    default:
      return "";
  }
}

function clothes(b: Bust, u: string): string {
  const c = b.color ?? "#222";
  const neckShade = `<path d="M26 40 L26 49 C29 52 35 52 38 49 L38 40Z" fill="url(#${u}n)"/>`;
  const shoulders = `M3 64 C5 50 18 46 32 47 C46 46 59 50 61 64Z`;
  switch (b.cloth) {
    case "suit":
      return `${neckShade}<path d="${shoulders}" fill="${b.style === "ghutra" ? "#f4f1ec" : "#1c2234"}"/>
        <path d="M26 47.4 L32 58 L38 47.4 C35 49.6 29 49.6 26 47.4Z" fill="#f4f4f6"/>
        <path d="M31 49.5 L33 49.5 L34.4 59 L32 63 L29.6 59Z" fill="${c}"/><path d="M26 47 L20 64 M38 47 L44 64" stroke="#000" stroke-opacity=".4" stroke-width="1.2"/>
        <path d="M8 56 C14 50 20 49 24 49" stroke="#fff" stroke-opacity=".1" stroke-width="2" fill="none"/>`;
    case "thobe":
      return `${neckShade}<path d="${shoulders}" fill="#f6f3ee"/><path d="M26 47.2 C29 51 35 51 38 47.2 L36 58 L28 58Z" fill="#e6e1d8"/>
        <path d="M32 50 V62" stroke="#c9c2b6" stroke-width="1"/><circle cx="32" cy="53" r=".9" fill="#c9a24a"/>`;
    case "blazer":
      return `${neckShade}<path d="${shoulders}" fill="${c}"/><path d="M25 47.4 C28 55 36 55 39 47.4 L38 64 H26Z" fill="${b.skin === "olive" ? "#2a2a38" : "#f2e8e0"}"/>
        <path d="M25 47.4 L19 64 M39 47.4 L45 64" stroke="#000" stroke-opacity=".3" stroke-width="1.1"/>
        <path d="M26.5 50.5 C29 53 35 53 37.5 50.5" fill="none" stroke="url(#${u}g)" stroke-width=".9"/>`;
    case "dress":
      return `${neckShade}<path d="${shoulders}" fill="${c}"/><path d="M24 47.4 C28 54 36 54 40 47.4 C36 50.6 28 50.6 24 47.4Z" fill="${SK[b.skin][1]}"/>
        <path d="M26 51 C29 56 35 56 38 51" fill="none" stroke="url(#${u}g)" stroke-width="1.1"/><circle cx="32" cy="56" r="1.6" fill="url(#${u}g)"/>`;
    default:
      return `${neckShade}<path d="${shoulders}" fill="${c}"/><path d="M26 47.4 C29 52 35 52 38 47.4" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.2"/>`;
  }
}

function bustSvg(i: number): string {
  const b = busts[i];
  const u = `p${i + 18}`;
  const skin = SK[b.skin];
  const hairTone = b.hair ? HR[b.hair] : HR.black;
  const hair = b.hair ? `url(#${u}h)` : "";
  const hairTop = hairTone[2];
  const shp = `<pattern id="${u}shp" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#f4f1ec"/><rect width="2" height="4" fill="#c2263a" opacity=".85"/><rect y="2" width="4" height="2" fill="#c2263a" opacity=".55"/></pattern>`;
  const defs = baseDefs(u, b.bg, skin, hairTone).replace("</defs>", `${shp}</defs>`);

  const ex = [27, 37];
  const ey = 29;
  const iris = b.iris ?? "#3a2414";
  const browW = b.female ? 1.1 : 1.7;
  const browC = b.hair ? hairTone[1] : "#2a1a12";
  const eyes = ex
    .map(
      (x) => `<path d="M${x - 3.3} ${ey} Q${x} ${ey - 2.9} ${x + 3.3} ${ey} Q${x} ${ey + 2.5} ${x - 3.3} ${ey}Z" fill="#f8f5f2"/>
      <circle cx="${x}" cy="${ey}" r="1.95" fill="${iris}"/><circle cx="${x}" cy="${ey}" r=".95" fill="#0c0806"/><circle cx="${x + 0.65}" cy="${ey - 0.6}" r=".5" fill="#fff"/>
      <path d="M${x - 3.4} ${ey} Q${x} ${ey - 3.0} ${x + 3.4} ${ey}" fill="none" stroke="#1d1210" stroke-width="${b.female ? 1.05 : 0.9}" stroke-linecap="round"/>
      ${b.female ? `<path d="M${x + 3.4} ${ey} l.9 -.8" stroke="#1d1210" stroke-width=".6" stroke-linecap="round"/>` : ""}`
    )
    .join("");
  const brows = `<path d="M23.3 ${ey - 4.2} Q27 ${ey - 6.2} 30.4 ${ey - 4.4}" stroke="${browC}" stroke-width="${browW}" fill="none" stroke-linecap="round"/>
    <path d="M33.6 ${ey - 4.4} Q37 ${ey - 6.2} 40.7 ${ey - 4.2}" stroke="${browC}" stroke-width="${browW}" fill="none" stroke-linecap="round"/>`;
  const lip = b.lip ?? "#b9605a";
  const lips = b.beard
    ? `<path d="M28.4 38.6 Q32 37.2 35.6 38.6 Q32 40.6 28.4 38.6Z" fill="#7a3a34"/><path d="M29 39.4 Q32 41 35 39.4" stroke="#fff" stroke-opacity=".5" stroke-width=".6" fill="none"/>`
    : `<path d="M28.2 38.6 Q30.2 37.4 32 38 Q33.8 37.4 35.8 38.6 Q32 39.8 28.2 38.6Z" fill="${lip}"/>
       <path d="M28.4 38.8 Q32 43 35.6 38.8 Q32 40 28.4 38.8Z" fill="${lip}" opacity=".85"/><path d="M30 40.6 Q32 41.4 34 40.6" stroke="#fff" stroke-opacity=".35" stroke-width=".6" fill="none"/>`;
  const nose = `<path d="M32 28.6 Q30.8 33 29.4 35.2 Q32 36.8 34.6 35.2 Q33.2 33 32 28.6" fill="${skin[2]}" fill-opacity=".22"/>
    <path d="M29.4 35.4 Q32 37 34.6 35.4" stroke="${skin[2]}" stroke-width=".9" fill="none" stroke-linecap="round"/><circle cx="30.4" cy="35.6" r=".55" fill="#3a2018" opacity=".6"/><circle cx="33.6" cy="35.6" r=".55" fill="#3a2018" opacity=".6"/>`;
  const blush = b.female
    ? `<ellipse cx="22.6" cy="35" rx="3" ry="2" fill="#ff7a8a" opacity=".22"/><ellipse cx="41.4" cy="35" rx="3" ry="2" fill="#ff7a8a" opacity=".22"/>`
    : "";
  const wrinkles = b.old
    ? `<path d="M23 25 Q27 23.8 30 25 M34 25 Q37 23.8 41 25" stroke="${skin[2]}" stroke-width=".7" fill="none" opacity=".6"/><path d="M24 34 Q23 37 25 39 M40 34 Q41 37 39 39" stroke="${skin[2]}" stroke-width=".6" fill="none" opacity=".5"/>`
    : "";
  const ears = b.style === "hijab" || b.style === "afro"
    ? ""
    : `<ellipse cx="19.6" cy="31" rx="2.1" ry="3.4" fill="${skin[1]}"/><ellipse cx="44.4" cy="31" rx="2.1" ry="3.4" fill="${skin[1]}"/>`;
  const jaw = `<path d="M20.5 34 C20.5 46 26 47.4 32 47.4 C38 47.4 43.5 46 43.5 34 C41 42 36 44 32 44 C28 44 23 42 20.5 34Z" fill="${skin[2]}" opacity=".18"/>`;
  const beard = b.beard
    ? `<path d="M20 31 C19 47 25 52 32 52 C39 52 45 47 44 31 C44 38 41 42.5 37 42.8 C35 40.6 29 40.6 27 42.8 C23 42.5 20 38 20 31Z" fill="url(#${u}h)"/>
       <path d="M24 44 C27 49 37 49 40 44" stroke="#fff" stroke-opacity=".12" stroke-width="1.2" fill="none"/>`
    : "";
  const stache = b.beard
    ? `<path d="M27.4 36.8 Q30 35 32 36.2 Q34 35 36.6 36.8 Q34 38.2 32 37.6 Q30 38.2 27.4 36.8Z" fill="url(#${u}h)"/>`
    : "";
  const glasses = b.glasses
    ? `<path d="M21.5 26.8 H31.5 V31 C31.5 33 29.5 33.8 26.5 33.8 C23.5 33.8 21.5 33 21.5 31Z M32.5 26.8 H42.5 V31 C42.5 33 40.5 33.8 37.5 33.8 C34.5 33.8 32.5 33 32.5 31Z" fill="url(#${u}gl)"/>
       <path d="M31.5 27.8 H32.5 M21.5 27.2 L19.5 26.4 M42.5 27.2 L44.5 26.4" stroke="#111" stroke-width="1"/><path d="M23 28.4 L27 27.6" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>`
    : "";

  const head = `<ellipse cx="32" cy="29" rx="12.3" ry="15.3" fill="url(#${u}s)"/>`;
  const body = [
    hairBack(b, u),
    b.style === "hijab"
      ? `<path d="M10 64 C12 48 22 46 32 50 C42 46 52 48 54 64Z" fill="${b.color}"/><path d="M32 50 V64 M22 52 L18 64 M42 52 L46 64" stroke="#000" stroke-opacity=".18" stroke-width="1"/>`
      : "",
    clothes(b, u),
    ears,
    head,
    jaw,
    blush,
    eyes,
    brows,
    nose,
    wrinkles,
    lips,
    beard,
    stache,
    glasses,
    hairFront(b, u),
  ].join("");
  void hair;
  void hairTop;
  return defs + frame(u, body);
}

const EMBLEM_COUNT = 18;
export const PRO_COUNT = EMBLEM_COUNT + busts.length; // 36
export const PRO_AVATARS: string[] = Array.from({ length: PRO_COUNT }, (_, i) => `b${i}`);

/** محتوى SVG لمجموعة الفخمة (viewBox 0 0 64 64) */
export function proAvatarSvg(id: string): string | null {
  const m = /^b(\d{1,2})$/.exec(id);
  if (!m) return null;
  const n = Number(m[1]);
  if (n < EMBLEM_COUNT) return emblem(n, `p${n}`);
  if (n < PRO_COUNT) return bustSvg(n - EMBLEM_COUNT);
  return null;
}
