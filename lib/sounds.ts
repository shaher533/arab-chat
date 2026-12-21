// أصوات الغرفة (مولَّدة بالكود، بدون ملفات)
import { getPref, setPref } from "./storage";

let ctx: AudioContext | null = null;

const getCtx = (): AudioContext | null => {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
};

export const soundsOn = () => getPref("sounds") !== "off";
export const setSoundsOn = (on: boolean) => setPref("sounds", on ? "on" : "off");

// نغمة قصيرة (نقرة): تردد يبدأ ويتحرك للتردد الثاني
const blip = (c: AudioContext, at: number, from: number, to: number, dur = 0.09, vol = 0.18, type: OscillatorType = "sine") => {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(c.destination);
  o.start(at);
  o.stop(at + dur + 0.02);
};

type Kind = "join" | "leave" | "micTake" | "micDrop";

export function playSound(kind: Kind) {
  if (!soundsOn()) return;
  const c = getCtx();
  if (!c) return;
  const t = c.currentTime + 0.01;
  switch (kind) {
    case "join": // نقرتان صاعدتان
      blip(c, t, 880, 1100, 0.07, 0.2, "triangle");
      blip(c, t + 0.1, 1175, 1480, 0.09, 0.2, "triangle");
      break;
    case "leave": // نقرتان هابطتان
      blip(c, t, 700, 520, 0.08, 0.2, "triangle");
      blip(c, t + 0.1, 520, 380, 0.1, 0.2, "triangle");
      break;
    case "micTake": // صوت استلام المايك: صعود سريع
      blip(c, t, 520, 780, 0.1, 0.22, "sine");
      blip(c, t + 0.1, 780, 1170, 0.14, 0.22, "sine");
      break;
    case "micDrop": // صوت النزول من المايك: هبوط
      blip(c, t, 900, 600, 0.1, 0.22, "sine");
      blip(c, t + 0.1, 600, 330, 0.16, 0.22, "sine");
      break;
  }
}

// يُنادى بعد أي ضغطة مستخدم لفك قفل الصوت في المتصفح
export const unlockSounds = () => {
  getCtx();
};
