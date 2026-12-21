import type { Session } from "./types";

const P = "arabchat:";

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(P + key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string) => {
  try {
    localStorage.setItem(P + key, value);
  } catch {
    /* ignore */
  }
};

const parseList = (raw: string | null): string[] => {
  try {
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

// ---- الجلسة لكل غرفة ----
export const getSession = (roomId: string): Session | null => {
  try {
    const raw = read(`session:${roomId}`);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
};
export const setSession = (roomId: string, s: Session) =>
  write(`session:${roomId}`, JSON.stringify(s));
export const clearSession = (roomId: string) => {
  try {
    localStorage.removeItem(P + `session:${roomId}`);
  } catch {
    /* ignore */
  }
};

// ---- المفضلة ----
export const getFavorites = (): string[] => parseList(read("favorites"));
export const toggleFavorite = (roomId: string): string[] => {
  const list = getFavorites();
  const next = list.includes(roomId)
    ? list.filter((id) => id !== roomId)
    : [...list, roomId];
  write("favorites", JSON.stringify(next));
  return next;
};

// ---- الأسماء المحفوظة (اسم المستخدم فقط، لا نخزن كلمات المرور) ----
export const getSavedNames = (): string[] => parseList(read("names"));
export const saveName = (name: string) => {
  const list = [name, ...getSavedNames().filter((n) => n !== name)].slice(0, 8);
  write("names", JSON.stringify(list));
};

// ---- جلسة المالك ----
export const getOwnerToken = (): string | null => read("owner");
export const setOwnerToken = (t: string) => write("owner", t);
export const clearOwnerToken = () => {
  try {
    localStorage.removeItem(P + "owner");
  } catch {
    /* ignore */
  }
};

export const getPref =(key: string) => read(`pref:${key}`);
export const setPref = (key: string, value: string) => write(`pref:${key}`, value);

export const clearAll = () => {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(P))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
};

// ---- بصمة الجهاز (للحظر وقفل الجهاز) ----
export const getDeviceId = (): string => {
  let id = read("device");
  if (!id) {
    try {
      id = crypto.randomUUID();
    } catch {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2);
    }
    write("device", id);
  }
  return id;
};

// ---- المتجاهَلون ----
export const getIgnored = (): string[] => parseList(read("ignored"));
export const toggleIgnored = (name: string): string[] => {
  const list = getIgnored();
  const next = list.includes(name) ? list.filter((n) => n !== name) : [...list, name];
  write("ignored", JSON.stringify(next));
  return next;
};
