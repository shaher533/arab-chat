"use client";
// AC_SETTINGS_V1
// AC_EMOJI_V1
// AC_MSG_AVATAR_V3

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import type { Message, OnlineUser, Room, Session } from "@/lib/types";
import { clearSession, getFavorites, getIgnored, getSession, setSession, toggleFavorite, toggleIgnored } from "@/lib/storage";
import { COLORED_ROLES, ROLE_INFO, STAFF_ROLES, TEXT_COLORS } from "@/lib/constants";
import { useVoice } from "@/lib/useVoice";
import { playSound, setSoundsOn, soundsOn, unlockSounds } from "@/lib/sounds";
import LoginSheet from "./LoginSheet";
import VideoPanel from "./VideoPanel";
import RoomThemePanel, { type RoomTheme } from "./RoomThemePanel";
import { useI18n } from "./LangProvider";
import { useVideo } from "@/lib/useVideo";
import { loadSettings, textSizeOf } from "@/lib/user-settings";
import Avatar from "./Avatar";
import { registerBack } from "@/lib/back";
import type { Perms } from "./AccountsManager";
import RoomAdmin from "./RoomAdmin";
import PrivateChat from "./PrivateChat";
import {
  BubbleIcon,
  DotsIcon,
  MenuIcon,
  MicIcon,
  SendIcon,
  SmileIcon,
  SpeakerIcon,
  UsersIcon,
} from "./RoomIcons";

// أقسام الوجوه بترتيب يونيكود (AC_EMOJI_V2)
const EMOJI_SECTIONS: { key: string; icon: string; title: string; list: string[] }[] = [
  { key: "smileys", icon: "😀", title: "وجوه", list: ["😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃", "😉", "😊", "😇", "🥰", "😍", "🤩", "😘", "😗", "😚", "😙", "🥲", "😋", "😛", "😜", "🤪", "😝", "🤑", "🤗", "🤭", "🤫", "🤔", "🤐", "🤨", "😐", "😑", "😶", "😏", "😒", "🙄", "😬", "🤥", "😌", "😔", "😪", "🤤", "😴", "😷", "🤒", "🤕", "🤢", "🤮", "🤧", "🥵", "🥶", "🥴", "😵", "🤯", "🤠", "🥳", "🥸", "😎", "🤓", "🧐", "😕", "😟", "🙁", "☹️", "😮", "😯", "😲", "😳", "🥺", "😦", "😧", "😨", "😰", "😥", "😢", "😭", "😱", "😖", "😣", "😞", "😓", "😩", "😫", "🥱", "😤", "😡", "😠", "🤬", "😈", "👿", "💀", "☠️", "💩", "🤡", "👹", "👺", "👻", "👽", "👾", "🤖", "😺", "😸", "😹", "😻", "😼", "😽", "🙀", "😿", "😾"] },
  { key: "hands", icon: "👋", title: "إيدين وناس", list: ["👋", "🤚", "🖐️", "✋", "🖖", "👌", "🤌", "🤏", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "🖕", "👇", "☝️", "👍", "👎", "✊", "👊", "🤛", "🤜", "👏", "🙌", "👐", "🤲", "🤝", "🙏", "✍️", "💅", "🤳", "💪", "🦾", "🦿", "🦵", "🦶", "👂", "🦻", "👃", "🧠", "🫀", "🫁", "🦷", "🦴", "👀", "👁️", "👅", "👄", "👶", "🧒", "👦", "👧", "🧑", "👱", "👨", "🧔", "👩", "🧓", "👴", "👵", "🙍", "🙎", "🙅", "🙆", "💁", "🙋", "🧏", "🙇", "🤦", "🤷", "👮", "🕵️", "💂", "👷", "🤴", "👸", "👳", "👲", "🧕", "🤵", "👰", "🤰", "🤱", "👼", "🎅", "🤶", "🦸", "🦹", "🧙", "🧚", "🧛", "🧜", "🧝", "🧞", "🧟", "💆", "💇", "🚶", "🧍", "🧎", "🏃", "💃", "🕺", "🕴", "👯", "🧖", "🧗", "🤺", "🏇", "⛷️", "🏂", "🏌️", "🏄", "🚣", "🏊", "⛹️", "🏋️", "🚴", "🚵", "🤸", "🤼", "🤽", "🤾", "🤹", "🧘", "🛀", "🛌", "👭", "👫", "👬", "💏", "💑", "👪"] },
  { key: "animals", icon: "🐱", title: "حيوانات", list: ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐽", "🐸", "🐵", "🙈", "🙉", "🙊", "🐒", "🐔", "🐧", "🐦", "🐤", "🐣", "🐥", "🦆", "🦅", "🦉", "🦇", "🐺", "🐗", "🐴", "🦄", "🐝", "🐛", "🦋", "🐌", "🐞", "🐜", "🪰", "🪱", "🦗", "🕷️", "🕸️", "🦂", "🐢", "🐍", "🦎", "🦖", "🦕", "🐙", "🦑", "🦐", "🦞", "🦀", "🐡", "🐠", "🐟", "🐬", "🐳", "🐋", "🦈", "🦭", "🐊", "🐅", "🐆", "🦓", "🦍", "🦧", "🐘", "🦛", "🦏", "🐪", "🐫", "🦒", "🦘", "🦬", "🐃", "🐂", "🐄", "🐎", "🐖", "🐏", "🐑", "🦙", "🐐", "🦌", "🐕", "🐩", "🦮", "🐈", "🐓", "🦃", "🦚", "🦜", "🦢", "🦩", "🕊️", "🐇", "🦝", "🦨", "🦡", "🦫", "🦦", "🦥", "🐁", "🐀", "🐿️", "🦔"] },
  { key: "food", icon: "🍔", title: "أكل وشرب", list: ["🍏", "🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍈", "🍒", "🍑", "🥭", "🍍", "🥥", "🥝", "🍅", "🍆", "🥑", "🥦", "🥬", "🥒", "🌶️", "🫑", "🌽", "🥕", "🫒", "🧄", "🧅", "🥔", "🍠", "🥐", "🥯", "🍞", "🥖", "🥨", "🧀", "🥚", "🍳", "🧈", "🥞", "🧇", "🥓", "🥩", "🍗", "🍖", "🌭", "🍔", "🍟", "🍕", "🫓", "🥪", "🥙", "🧆", "🌮", "🌯", "🫔", "🥗", "🥘", "🫕", "🥫", "🍝", "🍜", "🍲", "🍛", "🍣", "🍱", "🥟", "🦪", "🍤", "🍙", "🍚", "🍘", "🍥", "🥠", "🥮", "🍢", "🍡", "🍧", "🍨", "🍦", "🥧", "🧁", "🍰", "🎂", "🍮", "🍭", "🍬", "🍫", "🍿", "🍩", "🍪", "🌰", "🥜", "🍯", "🥛", "🍼", "🫖", "☕", "🍵", "🧃", "🥤", "🧋", "🍶", "🍺", "🍻", "🥂", "🍷", "🥃", "🍸", "🍹", "🧉", "🍾", "🧊", "🥄", "🍴", "🍽️", "🥣", "🥡", "🥢", "🧂"] },
  { key: "objects", icon: "💡", title: "أشياء", list: ["⌚", "📱", "📲", "💻", "⌨️", "🖥️", "🖨️", "🖱️", "🖲️", "🕹️", "💽", "💾", "💿", "📀", "📼", "📷", "📸", "📹", "🎥", "📽️", "🎞️", "📞", "📟", "📠", "📺", "📻", "🎙️", "🎚️", "🎛️", "🧭", "⏱️", "⏲️", "⏰", "🕰️", "⌛", "⏳", "📡", "🔋", "🔌", "💡", "🔦", "🕯️", "🪔", "🧯", "🛢️", "💸", "💵", "💴", "💶", "💷", "🪙", "💰", "💳", "💎", "⚖️", "🧰", "🪛", "🔧", "🔨", "⚒️", "🛠️", "⛏️", "🪚", "🔩", "⚙️", "🧱", "⛓️", "🧲", "🔫", "💣", "🧨", "🪓", "🔪", "🗡️", "⚔️", "🛡️", "🚬", "⚰️", "🪦", "⚱️", "🏺", "🔮", "📿", "🧿", "⚗️", "🔭", "🔬", "🕳️", "🩹", "🩺", "💊", "💉", "🩸", "🧬", "🦠", "🧫", "🧪", "🌡️", "🧹", "🧺", "🧻", "🚽", "🚰", "🚿", "🛁", "🧼", "🪥", "🪒", "🧽", "🪣", "🧴", "🛎️", "🔑", "🗝️", "🚪", "🪑", "🛋️", "🛏️", "🧸", "🪆", "🖼️", "🪞", "🪟", "🛍️", "🛒", "🎁", "🎈", "🎏", "🎀", "🪄", "🎊", "🎉", "🎎", "🏮", "🎐", "🧧", "✉️", "📩", "📨", "📧", "💌", "📥", "📤", "📦", "🏷️", "🪧", "📪", "📫", "📬", "📭", "📮", "📯", "📜", "📃", "📄", "📑", "🧾", "📊", "📈", "📉", "🗒️", "🗓️", "📆", "📅", "🗑️", "📇", "🗃️", "🗳️", "🗄️", "📋", "📁", "📂", "🗂️", "🗞️", "📰", "📓", "📔", "📒", "📕", "📗", "📘", "📙", "📚", "📖", "🔖", "🧷", "🔗", "📎", "🖇️", "📐", "📏", "🧮", "📌", "📍", "✂️", "🖊️", "🖋️", "✒️", "🖌️", "🖍️", "📝", "✏️", "🔍", "🔎", "🔏", "🔐", "🔒", "🔓"] },
];


// زرار الكيبورد اللي بيقفل اللوحة
function KbIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#22405A" strokeWidth="1.8" aria-hidden>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M7 14h10" />
    </svg>
  );
}


const clock = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
};

const borderOf = (role: string) =>
  STAFF_ROLES.includes(role) ? "#f5a31a" : role === "guest" ? "#c9c9c9" : "#111";

type Panel = "none" | "users" | "menu" | "settings" | "admin" | "pm" | "theme" | "profile";
type UserMenu = { user: OnlineUser; y: number; view: "main" | "mod" | "mute" };
type MicState = { holder: string | null; left: number | null; total: number };
type Vote = { id: string; target: string; started_by: string; yes: number; no: number; mine: string | null };
type UserInfo = { username: string; role: string; status: string | null; joined_at: string | null; muted_until: string | null; ip: string | null; country?: string | null };

// كود الدولة → علم
const flagOf = (cc?: string | null) =>
  cc && /^[A-Za-z]{2}$/.test(cc)
    ? String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)))
    : "";

const MUTE_OPTIONS: [string, number][] = [
  ["15 دقيقة", 15],
  ["ساعة", 60],
  ["6 ساعات", 360],
  ["يوم", 1440],
  ["اسبوع", 10080],
  ["شهر", 43200],
  ["عام", 525600],
];

type DemoData = { session: Session; messages: Message[]; online?: OnlineUser[]; panel?: Panel };


// علامة الرتبة بجوار الاسم في قايمة الأعضاء (تاج / درع / نجمة)
function RoleMark({ role }: { role: string }) {
  const box = { width: "clamp(12px,4vw,18px)", height: "clamp(12px,4vw,18px)" } as const;
  if (role === "master" || role === "master_f") return null;
  if (role === "s_admin")
    return (
      <svg viewBox="0 0 24 24" style={box} fill="#1b8f00" aria-hidden>
        <path d="M12 2l8 3v7c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V5z" />
      </svg>
    );
  if (role === "admin")
    return (
      <svg viewBox="0 0 24 24" style={box} fill="none" stroke="#1a1ab0" strokeWidth="2" aria-hidden>
        <path d="M12 2l8 3v7c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V5z" />
      </svg>
    );
  if (role === "member")
    return (
      <svg viewBox="0 0 24 24" style={box} fill="#9b4fb3" aria-hidden>
        <path d="M12 2.6l2.9 6.1 6.7.95-4.9 4.65 1.2 6.6L12 17.6l-5.9 3.3 1.2-6.6L2.4 9.65l6.7-.95z" />
      </svg>
    );
  return null;
}

export default function RoomClient({ room, demo }: { room: Room; demo?: DemoData }) {
  const router = useRouter();
  const supabase = createClient();

  const [ready, setReady] = useState(!!demo);
  const [session, setSessionState] = useState<Session | null>(demo?.session ?? null);
  const [messages, setMessages] = useState<Message[]>(demo?.messages ?? []);
  const [online, setOnline] = useState<OnlineUser[]>(demo?.online ?? []);
  const [text, setText] = useState("");
  const [color, setColor] = useState(TEXT_COLORS[0]);
  const [panel, setPanel] = useState<Panel>(demo?.panel ?? "none");
  const [showColors, setShowColors] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [fav, setFav] = useState(false);
  const [perms, setPerms] = useState<Perms | null>(null);
  const [userMenu, setUserMenu] = useState<UserMenu | null>(null);
  const [pmPeer, setPmPeer] = useState<string | null>(null);
  const [pmUnread, setPmUnread] = useState(0);
  const [ignored, setIgnored] = useState<string[]>([]);
  const [vote, setVote] = useState<Vote | null>(null);
  const [infoUser, setInfoUser] = useState<UserInfo | null>(null);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [sound, setSound] = useState(true);
  const [micState, setMicState] = useState<MicState | null>(null);
  const [micEnd, setMicEnd] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const seenIds = useRef<Set<string>>(new Set());
  const live = useRef(false);
  const myName = useRef("");
  const prevHolder = useRef<string | null | undefined>(undefined);
  const expiredFor = useRef("");

  const bottomRef = useRef<HTMLDivElement>(null);
  // لوحة الوجوه (AC_EMOJI_V1)
  const [emojiCat, setEmojiCat] = useState("smileys");
  const [recentEmoji, setRecentEmoji] = useState<string[]>([]);
  // شبكة الوجوه الطويلة (AC_EMOJI_V2)
  const emojiGridRef = useRef<HTMLDivElement | null>(null);
  const emojiSecs = useRef<Record<string, HTMLDivElement | null>>({});

  const jumpEmoji = (key: string) => {
    setEmojiCat(key);
    const box = emojiGridRef.current;
    const el = emojiSecs.current[key];
    if (!box || !el) return;
    box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top;
  };

  const onEmojiScroll = () => {
    const box = emojiGridRef.current;
    if (!box) return;
    const top = box.getBoundingClientRect().top + 12;
    const keys = [
      ...(recentEmoji.length ? ["recent"] : []),
      ...EMOJI_SECTIONS.map((s) => s.key),
    ];
    let cur = keys[0] ?? "smileys";
    for (const k of keys) {
      const el = emojiSecs.current[k];
      if (el && el.getBoundingClientRect().top <= top) cur = k;
    }
    setEmojiCat(cur);
  };


  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("arabchat:emoji-recent");
      const arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) {
        setRecentEmoji(arr.filter((x) => typeof x === "string").slice(0, 40));
      }
    } catch {
      /* ignore */
    }
  }, []);

  const pickEmoji = (e: string) => {
    setText((v) => v + e);
    setRecentEmoji((r) => {
      const next = [e, ...r.filter((x) => x !== e)].slice(0, 40);
      try {
        window.localStorage.setItem("arabchat:emoji-recent", JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const toggleEmoji = () => {
    setShowEmoji((v) => {
      const next = !v;
      if (next) inputRef.current?.blur();
      else setTimeout(() => inputRef.current?.focus(), 0);
      return next;
    });
  };

  // سحب الشاشة + قايمة الرسالة + الرسالة العامة (AC_SWIPE_V1)
  const chatRef = useRef<HTMLDivElement | null>(null);
  const chatScroll = useRef(0);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const [msgMenu, setMsgMenu] = useState<Message | null>(null);
  const [announce, setAnnounce] = useState<string | null>(null);

  const onSwipeStart = (e: { touches: ArrayLike<{ clientX: number; clientY: number }> }) => {
    const t = e.touches && e.touches[0];
    if (t) swipeStart.current = { x: t.clientX, y: t.clientY };
  };

  const onSwipeEnd = (e: { changedTouches: ArrayLike<{ clientX: number; clientY: number }> }) => {
    const s = swipeStart.current;
    swipeStart.current = null;
    const t = e.changedTouches && e.changedTouches[0];
    if (!s || !t) return;
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) < 60 || Math.abs(dy) > 70) return;
    if (dx > 0) {
      setPanel("users");
    } else if (panel === "users") {
      setPanel("none");
    }
  };

  useEffect(() => {
    if (panel === "none" && chatRef.current) {
      chatRef.current.scrollTop = chatScroll.current;
    }
  }, [panel]);

  const sendAnnounce = async () => {
    if (!session || announce === null) return;
    const txt = announce.trim();
    if (!txt) return;
    const { error: anErr } = await supabase.rpc("public_message", { p_token: session.token, p_text: txt });
    if (anErr) {
      window.alert(anErr.message);
      return;
    }
    setAnnounce(null);
  };

  const clearForAllNow = async () => {
    if (!session) return;
    if (!window.confirm("مسح النص للجميع؟ الرسايل هتختفي عند كل الموجودين ومش هترجع.")) return;
    const { error: clErr } = await supabase.rpc("clear_chat_all", { p_token: session.token });
    if (clErr) {
      window.alert(clErr.message);
      return;
    }
    setMessages([]);
  };

  const realtimeOk = useRef(false);
  const lastTime = useRef("");
  const inputRef = useRef<HTMLInputElement>(null);

  const voice = useVoice(session);
  const video = useVideo(session, room.id);
  const { t } = useI18n();
  const [msgSet] = useState(() => loadSettings());
  const [theme, setTheme] = useState<RoomTheme>({});
  const [welcome, setWelcome] = useState("");

  // صلاحيات المستخدم الحالي في الغرفة
  useEffect(() => {
    if (!session) return setPerms(null);
    let alive = true;
    supabase.rpc("my_permissions", { p_token: session.token }).then(({ data }) => {
      if (alive) setPerms(data && typeof data === "object" ? (data as Perms) : null);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  useEffect(() => setIgnored(getIgnored()), []);

  // تصميم الغرفة (الماستر) — ألوان + نسج + رسالة الترحيب
  useEffect(() => {
    let alive = true;
    supabase
      .rpc("room_theme_get", { p_room: room.id })
      .then(({ data }) => {
        if (!alive || !data || typeof data !== "object") return;
        const d = data as { theme?: RoomTheme; welcome?: string | null };
        setTheme(d.theme ?? {});
        setWelcome(d.welcome ?? "");
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.id]);

  // عدّاد المحادثات الخاصة + التصويت الجاري
  useEffect(() => {
    if (!session) return;
    let alive = true;
    const tick = async () => {
      const [inbox, v, bl] = await Promise.all([
        supabase.rpc("pm_inbox", { p_token: session.token }),
        supabase.rpc("vote_status", { p_token: session.token }),
        supabase.rpc("pm_blocks_list", { p_token: session.token }),
      ]);
      if (!alive) return;
      if (Array.isArray(bl.data)) setBlocked((bl.data as { username: string }[]).map((r) => r.username.toLowerCase()));
      if (Array.isArray(inbox.data)) {
        setPmUnread((inbox.data as { unread: number }[]).reduce((n, r) => n + (r.unread || 0), 0));
      }
      setVote(v.data && typeof v.data === "object" ? (v.data as Vote) : null);
    };
    tick();
    const t = setInterval(tick, 5000);
    return () => {
      alive = false;
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);
  const backHref = `/category/${room.category_id}`;

  useEffect(() => {
    setSound(soundsOn());
    myName.current = (session?.username ?? "").toLowerCase();
  }, [session?.username]);

  // حالة المايك (من عليه + الوقت المتبقي)
  const pollMic = useCallback(async () => {
    if (!session) return;
    const { data } = await supabase.rpc("mic_state", { p_token: session.token });
    if (data && typeof data === "object") {
      const m = data as MicState;
      setMicState(m);
      setMicEnd(m.holder && m.left !== null ? Date.now() + m.left * 1000 : null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  useEffect(() => {
    if (!session) return;
    pollMic();
    const t = setInterval(pollMic, 3000);
    const tick = setInterval(() => setNowMs(Date.now()), 500);
    return () => {
      clearInterval(t);
      clearInterval(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  const micLeft = micEnd !== null ? Math.max(0, Math.ceil((micEnd - nowMs) / 1000)) : null;

  // انتهى الوقت: أي عميل ينبّه السيرفر لينزل صاحب المايك
  useEffect(() => {
    if (!session || !micState?.holder || micLeft === null || micLeft > 0) return;
    if (expiredFor.current === micState.holder + micEnd) return;
    expiredFor.current = micState.holder + micEnd;
    fetch("/api/voice/mic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: session.token, action: "expire" }),
    })
      .catch(() => {})
      .finally(() => setTimeout(pollMic, 800));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [micLeft, micState?.holder]);

  // صوت استلام المايك / النزول منه
  const holderId = voice.holder?.identity ?? null;
  useEffect(() => {
    if (prevHolder.current === undefined) {
      prevHolder.current = holderId;
      return;
    }
    if (prevHolder.current === holderId) return;
    if (holderId) playSound("micTake");
    else playSound("micDrop");
    prevHolder.current = holderId;
    pollMic();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holderId]);

  useEffect(() => {
    setFav(getFavorites().includes(room.id));
  }, [room.id]);

  // استرجاع الجلسة المحفوظة والتأكد أنها لا تزال صالحة
  useEffect(() => {
    if (demo) return; // وضع المعاينة: البيانات جاهزة
    const s = getSession(room.id);
    if (!s) {
      setReady(true);
      return;
    }
    supabase.rpc("heartbeat", { p_token: s.token }).then(({ data }) => {
      if (data === true) setSessionState(s);
      else clearSession(room.id);
      setReady(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.id]);

  // دمج الرسائل الجديدة (مع منع التكرار والتعامل مع مسح الدردشة)
  const addMessages = useCallback((incoming: Message[]) => {
    if (incoming.length === 0) return;
    for (const m of incoming) {
      if (seenIds.current.has(m.id)) continue;
      seenIds.current.add(m.id);
      if (live.current && m.sender_name.toLowerCase() !== myName.current) {
        if (m.sender_role === "system_join") playSound("join");
        else if (m.sender_role === "system_leave") playSound("leave");
      }
    }
    const clear = [...incoming].reverse().find((m) => m.sender_role === "system_clear");
    setMessages((prev) => {
      const base = clear ? [] : prev;
      const inc = clear ? incoming.filter((m) => m.created_at >= clear.created_at) : incoming;
      const map = new Map(base.map((m) => [m.id, m]));
      inc.forEach((m) => map.set(m.id, m));
      return Array.from(map.values())
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .slice(-200);
    });
  }, []);

  useEffect(() => {
    if (messages.length) lastTime.current = messages[messages.length - 1].created_at;
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // الاتصال بالغرفة: التاريخ + Realtime + نبضات + قائمة المتصلين
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    live.current = false;
    seenIds.current = new Set();

    const loadHistory = async () => {
      const { data } = await supabase
        .from("room_messages")
        .select("*")
        .eq("room_id", room.id)
        .order("created_at", { ascending: false })
        .limit(60);
      if (!cancelled && data) addMessages((data as Message[]).reverse());
      live.current = true;
    };

    const poll = async () => {
      if (realtimeOk.current) return;
      let q = supabase
        .from("room_messages")
        .select("*")
        .eq("room_id", room.id)
        .order("created_at", { ascending: true })
        .limit(100);
      if (lastTime.current) q = q.gt("created_at", lastTime.current);
      const { data } = await q;
      if (!cancelled && data?.length) addMessages(data as Message[]);
    };

    const refreshOnline = async () => {
      const { data } = await supabase.rpc("room_online", { p_room: room.id });
      if (!cancelled && Array.isArray(data)) setOnline(data as OnlineUser[]);
    };

    const beat = async () => {
      const { data } = await supabase.rpc("heartbeat", { p_token: session.token });
      if (!cancelled && data === false) {
        clearSession(room.id);
        setSessionState(null);
      }
    };

    loadHistory();
    refreshOnline();

    const channel = supabase
      .channel(`room-${room.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "room_messages", filter: `room_id=eq.${room.id}` },
        (payload) => addMessages([payload.new as Message])
      )
      .subscribe((status) => {
        realtimeOk.current = status === "SUBSCRIBED";
      });

    const t1 = setInterval(beat, 30000);
    const t2 = setInterval(refreshOnline, 15000);
    const t3 = setInterval(poll, 4000);

    return () => {
      cancelled = true;
      clearInterval(t1);
      clearInterval(t2);
      clearInterval(t3);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, room.id]);

  const handleError = (msg: string) => {
    setError(msg);
    if (msg.includes("الجلسة")) {
      clearSession(room.id);
      setSessionState(null);
    }
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || !session || sending) return;
    setSending(true);
    setError("");
    const { error: err } = await supabase.rpc("send_message", {
      p_token: session.token,
      p_content: content,
      p_color: color,
    });
    setSending(false);
    if (err) return handleError(err.message);
    setText("");
    setShowEmoji(false);
  };

  const leave = async () => {
    if (session) await supabase.rpc("leave_room", { p_token: session.token });
    clearSession(room.id);
    router.push(backHref);
  };

  const clearChat = async () => {
    if (!session || !confirm("مسح كل رسائل الغرفة للجميع؟")) return;
    const { error: err } = await supabase.rpc("clear_chat", { p_token: session.token });
    if (err) handleError(err.message);
    else setPanel("none");
  };

  const rpcDo = async (fn: string, args: Record<string, unknown>, ok?: string) => {
    if (!session) return false;
    const { error: err } = await supabase.rpc(fn, { p_token: session.token, ...args });
    if (err) {
      handleError(err.message);
      return false;
    }
    if (ok) window.alert(ok);
    return true;
  };

  const modKick = async (name: string) => {
    if (await rpcDo("kick_user", { p_username: name })) setOnline((l) => l.filter((u) => u.username !== name));
  };
  const modBan = async (name: string) => {
    if (!confirm(`حظر ${name} من الغرفة؟`)) return;
    if (await rpcDo("ban_user", { p_username: name })) setOnline((l) => l.filter((u) => u.username !== name));
  };
  const modMute = (name: string, minutes: number) => rpcDo("mute_user", { p_username: name, p_minutes: minutes }, minutes ? "تم الايقاف" : "تم رفع الايقاف");
  const modWarn = async (name: string) => {
    const v = window.prompt("نص التحذير (اختياري):", "");
    if (v === null) return;
    await rpcDo("warn_user", { p_username: name, p_text: v });
  };
  const modVote = (name: string) => rpcDo("vote_start", { p_username: name });
  const castVote = async (yes: boolean) => {
    if (!vote) return;
    if (await rpcDo("vote_cast", { p_id: vote.id, p_yes: yes })) {
      setVote((v) => (v ? { ...v, mine: yes ? "yes" : "no", yes: v.yes + (yes && v.mine !== "yes" ? 1 : 0), no: v.no + (!yes && v.mine !== "no" ? 1 : 0) } : v));
    }
  };
  const reportUser = async (name: string) => {
    const v = window.prompt(`سبب التبليغ عن ${name}:`);
    if (!v?.trim()) return;
    await rpcDo("report_user", { p_username: name, p_text: v }, "تم إرسال التبليغ للإدارة");
  };
  const showUserInfo = async (name: string) => {
    if (!session) return;
    const { data, error: err } = await supabase.rpc("user_info", { p_token: session.token, p_username: name });
    if (err) return handleError(err.message);
    setInfoUser(data as UserInfo);
    const { data: net } = await supabase.rpc("user_net", { p_token: session.token, p_username: name });
    if (net && typeof net === "object")
      setInfoUser((u) => (u ? { ...u, country: (net as { country?: string }).country ?? null } : u));
  };
  const ignoreUser = (name: string) => setIgnored(toggleIgnored(name));
  const togglePmBlock = async (name: string, block: boolean) => {
    if (await rpcDo("pm_block", { p_username: name, p_block: block })) {
      const k = name.toLowerCase();
      setBlocked((l) => (block ? [...l.filter((x) => x !== k), k] : l.filter((x) => x !== k)));
    }
  };
  const openPm = (name: string | null) => {
    setUserMenu(null);
    setPmPeer(name);
    setPanel("pm");
  };

  const setStatus = async () => {
    setPanel("none");
    const v = window.prompt("اكتب حالتك (اتركها فاضية للمسح):", "");
    if (v === null || !session) return;
    const { error: err } = await supabase.rpc("set_status", { p_token: session.token, p_status: v });
    if (err) handleError(err.message);
  };

  const changePassword = async () => {
    setPanel("none");
    if (!session) return;
    if (session.role === "guest") return setError("الزائر ليس له كلمة مرور");
    const oldP = window.prompt("كلمة المرور الحالية:");
    if (!oldP) return;
    const newP = window.prompt("كلمة المرور الجديدة (6 أحرف على الأقل):");
    if (!newP) return;
    const { error: err } = await supabase.rpc("change_password", {
      p_token: session.token,
      p_old: oldP,
      p_new: newP,
    });
    if (err) handleError(err.message);
    else window.alert("تم تغيير كلمة المرور");
  };

  const report = async () => {
    setPanel("none");
    if (!session) return;
    const v = window.prompt("اكتب نص التبليغ:");
    if (!v?.trim()) return;
    const { error: err } = await supabase.rpc("report_room", { p_token: session.token, p_text: v });
    if (err) handleError(err.message);
    else window.alert("تم إرسال التبليغ للإدارة");
  };

  const toggleMic = () => {
    if (voice.status !== "on") return;
    if (voice.onMic) voice.release();
    else voice.take();
  };

  // الرجوع: يقفل البانل/الشيت المفتوح الأول وميروحش لشاشة تانية
  useEffect(() => {
    if (panel === "none" && !showColors && !userMenu && !infoUser) return;
    return registerBack(() => {
      if (userMenu) { setUserMenu(null); return true; }
      if (infoUser) { setInfoUser(null); return true; }
      if (showColors) { setShowColors(false); return true; }
      setPanel("none");
      return true;
    });
  }, [panel, showColors, userMenu, infoUser]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#4f4f4f] text-white">
        <span className="text-lg font-bold">جاري الدخول...</span>
      </div>
    );
  }

  const can = (k: string) => !!perms?.perms?.[k];
  const canModerate = can("kick") || can("ban") || can("stop");
  const canManage = Object.values(perms?.perms ?? {}).some(Boolean);
  // ألوان الأسماء حسب البالِت الرسمي
  const staffColor = (role: string) =>
    ["master", "master_f", "s_admin", "admin"].includes(role)
      ? "#C00000"
      : role === "member"
        ? "#F09010"
        : "#111111";
  const guestBlocked = !!session && session.role === "guest" && !room.allow_guest_chat;
  const holder = voice.holder;
  const toggle = (p: Panel) => setPanel((cur) => (cur === p ? "none" : p));

  const menuItems: { label: string; onClick: () => void; show?: boolean }[] = [
    { label: "الحالة", onClick: setStatus },
    { label: "الاعدادات", onClick: () => setPanel("settings") },
    {
      label: fav ? "حذف من المفضلة" : "اضافة للمفضلة",
      onClick: () => {
        setFav(toggleFavorite(room.id).includes(room.id));
        setPanel("none");
      },
    },
    {
      label: "مسح النص",
      onClick: () => {
        setMessages([]);
        setPanel("none");
      },
    },
    { label: canManage ? "ادارة الغرفة" : "معلومات الغرفة", onClick: () => setPanel("admin") },
    {
      label: "تصميم الغرفة",
      onClick: () => setPanel("theme"),
      show: !!session && ["master", "master_f", "s_admin", "admin"].includes(session.role),
    },
    { label: "تعديل ملفي", onClick: () => setPanel("profile") },
    { label: "تبليغ", onClick: report },
    { label: "خروج", onClick: leave },
  ];

  return (
    <div className="ac-shell" onPointerDown={unlockSounds}>
      {/* عناصر الصوت المخفية */}
      <div ref={voice.audioBox} className="hidden" />

      {/* الشريط العلوي */}
      <header
        className="ac-room-header"
        style={
          theme.header
            ? { background: theme.header, backgroundImage: "none" }
            : undefined
        }
      >
        <div className="ac-title-box">
          <div className="spkbox">
            <button onClick={voice.toggleDeaf} aria-label={voice.deaf ? "تشغيل صوت الغرفة" : "كتم صوت الغرفة"}>
              <SpeakerIcon size={22} muted={voice.deaf} />
            </button>
          </div>
          <div className="t">
            <span dir="auto">
              {room.name}
              {holder ? ` · 🎤 ${holder.me ? "أنا" : holder.identity}` : ""}
              {holder && micLeft !== null
                ? ` ${Math.floor(micLeft / 60)}:${String(micLeft % 60).padStart(2, "0")}`
                : ""}
            </span>
          </div>
          {can("mic_control") && holder && micLeft !== null && (
            <button
              onClick={async () => {
                if (await rpcDo("mic_renew", {})) pollMic();
              }}
              aria-label="تجديد وقت المايك"
              className="shrink-0 self-center rounded-full bg-green-600 px-1 text-xs font-bold text-white"
            >
              ⟳
            </button>
          )}
          {can("mic_control") && holder && !holder.me && (
            <button
              onClick={() => voice.drop(holder.identity)}
              aria-label="إنزال من المايك"
              className="shrink-0 self-center rounded-full bg-red-500 px-1 text-xs font-bold text-white"
            >
              ✕
            </button>
          )}
        </div>

        <div className="ac-icons">
          <button onClick={() => toggle("users")} aria-label={t("usersCount", { n: online.length })}>
            <UsersIcon size={26} />
            <span className="absolute -bottom-1 -start-1 min-w-[16px] rounded-full bg-white px-1 text-center text-[10px] font-extrabold text-[#c0741a]">
              {online.length}
            </span>
          </button>
          <button onClick={() => openPm(null)} aria-label="المحادثات الخاصة">
            <BubbleIcon size={26} />
            {pmUnread > 0 && (
              <span className="absolute -end-1 -top-1 min-w-[18px] rounded-full bg-red-500 px-1 text-center text-[11px] font-extrabold text-white">
                {pmUnread}
              </span>
            )}
          </button>
          <button onClick={() => toggle("menu")} aria-label="القائمة">
            <MenuIcon size={30} />
          </button>
        </div>
      </header>

      {/* القائمة المنسدلة */}
      {panel === "menu" && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setPanel("none")} />
          <nav className="ac-menu">
            {menuItems
              .filter((m) => m.show !== false)
              .map((m, i, arr) => (
                <button
                  key={m.label}
                  onClick={m.onClick}
                  className={`block w-full px-4 py-3 text-start text-lg font-bold text-white ${
                    i < arr.length - 1 ? "border-b border-[#4b4b4b]" : ""
                  }`}
                >
                  {m.label}
                </button>
              ))}
          </nav>
        </>
      )}

            {/* إعدادات الغرفة (AC_SETTINGS_V1) */}
      {panel === "settings" && (
        <div dir="rtl" className="ac-setpanel">
          <div className="ac-setpanel-head">
            <span>الإعدادات</span>
            <button onClick={() => setPanel("none")}>تم</button>
          </div>

          <div className="ac-setpanel-body">
            <div className="ac-set-sec">لون الخط</div>
            <div className="ac-colors">
              {TEXT_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  aria-label={c}
                  className={`ac-color ${c === color ? "on" : ""}`}
                  style={{ background: c }}
                />
              ))}
            </div>

            <div className="ac-set-sec">أصوات الغرفة</div>
            <label className="ac-set-line">
              <input
                type="checkbox"
                checked={sound}
                onChange={(e) => {
                  setSound(e.target.checked);
                  setSoundsOn(e.target.checked);
                }}
              />
              <span className="min-w-0 flex-1">دخول / خروج / مايك</span>
            </label>

            <div className="ac-set-sec">ممنوعون من مراسلتك</div>
            {blocked.length === 0 ? (
              <div className="ac-set-note">لا أحد. للمنع: اضغط على اسم المتصل ← منع الرسائل</div>
            ) : (
              blocked.map((b) => (
                <div key={b} className="ac-set-line">
                  <span dir="auto" className="min-w-0 flex-1 truncate">{b}</span>
                  <button className="ac-set-btn" onClick={() => togglePmBlock(b, false)}>
                    السماح
                  </button>
                </div>
              ))
            )}

            <div className="ac-set-sec">الرتب في الغرفة</div>
            {["master", "master_f", "s_admin", "admin", "member", "note", "guest"].map((r) => (
              <div key={r} className="ac-set-line">
                <span className="ac-rank-dot" style={{ background: ROLE_INFO[r]?.color ?? "#000" }} />
                <span className="min-w-0 flex-1" style={{ color: ROLE_INFO[r]?.color ?? "#111" }}>
                  {ROLE_INFO[r]?.label ?? r}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}


      {panel === "settings" && (
        <div className="absolute inset-x-0 top-[68px] z-20 mx-auto w-full max-w-[480px] border-b bg-white p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-lg font-extrabold">لون الخط</span>
            <button onClick={() => setPanel("none")} className="rounded bg-gray-200 px-3 py-1 font-bold">
              تم
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {TEXT_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                aria-label={c}
                className={`h-8 w-8 rounded-full border-4 ${c === color ? "border-gray-400" : "border-white shadow"}`}
                style={{ background: c }}
              />
            ))}
          </div>
          <label className="mt-3 flex items-center gap-3 text-base font-bold">
            <input
              type="checkbox"
              checked={sound}
              onChange={(e) => {
                setSound(e.target.checked);
                setSoundsOn(e.target.checked);
              }}
              className="h-5 w-5"
            />
            {t("sounds")} ({t("soundsHint")})
          </label>
          <div className="mt-3 text-base font-extrabold">ممنوعون من مراسلتك</div>
          {blocked.length === 0 ? (
            <p className="py-1 text-sm text-gray-400">لا أحد. للمنع: اضغط على اسم المتصل ← منع الرسائل</p>
          ) : (
            <div className="mt-1 max-h-32 overflow-y-auto">
              {blocked.map((b) => (
                <div key={b} dir="ltr" className="flex items-center justify-between border-b py-1">
                  <span dir="auto" className="truncate text-base font-bold">{b}</span>
                  <button
                    onClick={() => togglePmBlock(b, false)}
                    className="rounded bg-[#cc709d] px-2 py-0.5 text-sm font-bold text-white"
                  >
                    السماح
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* تصويت جارٍ */}
      {vote && (
        <div dir="rtl" className="flex shrink-0 items-center gap-2 bg-[#efe2f7] px-3 py-1.5 text-sm font-bold">
          <span className="min-w-0 flex-1 truncate">
            🗳️ طرد {vote.target}؟ ({vote.yes} نعم / {vote.no} لا)
          </span>
          {vote.target.toLowerCase() !== session?.username.toLowerCase() && (
            <>
              <button
                onClick={() => castVote(true)}
                className={`rounded px-3 py-1 text-white ${vote.mine === "yes" ? "bg-green-700" : "bg-green-500"}`}
              >
                نعم
              </button>
              <button
                onClick={() => castVote(false)}
                className={`rounded px-3 py-1 text-white ${vote.mine === "no" ? "bg-red-700" : "bg-red-500"}`}
              >
                لا
              </button>
            </>
          )}
        </div>
      )}

      {/* الفيديو */}
      {panel !== "users" && <VideoPanel video={video} />}

      {/* المتصلون */}
      {panel === "users" && (
        <div className="ac-users" onTouchStart={onSwipeStart} onTouchEnd={onSwipeEnd}>
          <div className="ac-users-list">
            {online.length === 0 ? (
              <div className="p-6 text-center text-gray-400">{t("noOneOnline")}</div>
            ) : (
              online.map((u) => {
                const speaking = holder?.identity === u.username;
                const camming = video.live.includes(u.username);
                return (
                  <button
                    key={u.username}
                    onClick={(e) =>
                      setUserMenu({
                        user: u,
                        y: (e.currentTarget as HTMLElement).getBoundingClientRect().top,
                        view: "main",
                      })
                    }
                    className="ac-user-row"
                  >
                    <span className="ac-u-avatar">
                      <Avatar id={u.avatar} />
                      {speaking && (
                        <span className="ac-u-mic">
                          <MicIcon size={16} live />
                        </span>
                      )}
                    </span>
                    <span className="ac-u-main">
                      <span className="ac-u-line">
                        <RoleMark role={u.role} />
                        <span
                          dir="auto"
                          className="ac-u-name"
                          style={{ color: staffColor(u.role) ?? "#111" }}
                        >
                          {u.username}
                          {camming ? " 📹" : ""}
                        </span>
                      </span>
                      {u.status && (
                        <span dir="auto" className="ac-u-status">
                          {u.status}
                        </span>
                      )}
                    </span>

                  </button>
                );
              })
            )}
          </div>
          <div className="ac-sliver" onClick={() => setPanel("none")}>
            {online.slice(0, 14).map((u) => (
              <div key={"strip-" + u.username} className="ac-sliver-item">
                <span className="bar" style={{ background: staffColor(u.role) ?? "#c2749a" }} />
                <Avatar id={u.avatar} className="ac-av-sm" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* بادج عدد المتواجدين */}
      {panel === "users" && (
        <div className="ac-badge-float pointer-events-none">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3.5">
            <path d="M4 13l5 5L20 6" />
          </svg>
          <span>{online.length}</span>
        </div>
      )}

      {/* الرسائل */}
      {panel !== "users" && (
        <div
          className={`ac-msgs-wrap ${panel === "settings" ? "hidden" : ""} ${
            theme.pattern && theme.pattern !== "none" ? `ac-pat-${theme.pattern}` : ""
          }`}
          style={theme.chatBg ? { background: theme.chatBg } : undefined}
          onClick={() => panel !== "menu" && setPanel("none")}
        
          ref={chatRef}
          onScroll={(e) => { chatScroll.current = e.currentTarget.scrollTop; }}
          onTouchStart={onSwipeStart}
          onTouchEnd={onSwipeEnd}>
          {welcome.trim() !== "" && (
            <div className="ac-pinned">
              <div className="ac-rule" />
              <span dir="auto">{welcome}</span>
              <div className="ac-rule" />
            </div>
          )}
          {messages
            .filter((m) => m.sender_role.startsWith("system_") || !ignored.includes(m.sender_name))
            .map((m) =>
              m.sender_role === "system_public" ? (
                <div key={m.id} dir="rtl" className="ac-public">
                  <span className="mic">
                    <MicIcon size={30} />
                  </span>
                  <span className="txt" dir="auto">{m.content}</span>
                </div>
              ) : m.sender_role.startsWith("system_") ? (
                <div
                  key={m.id}
                  dir="rtl"
                  className={`ac-sys ${
                    m.sender_role === "system_warn"
                      ? "warn"
                      : m.sender_role === "system_vote"
                      ? "vote"
                      : m.sender_role === "system_leave"
                      ? "leave"
                      : ""
                  }`}
                >
                  <span className="tm" dir="ltr">{clock(m.created_at)}</span>
                  <span dir="auto">{m.content}</span>
                </div>
              ) : (
                <div key={m.id} dir="rtl" className="ac-msg" style={{ borderLeftColor: staffColor(m.sender_role) ?? "#000" }} onClick={() => setMsgMenu(m)}>
                  <div className="ac-msg-head">
                    <Avatar id={m.sender_avatar} className="ac-msg-av" />
                    <span className="nm" dir="auto">{m.sender_name}</span>
                    <span className="tm" dir="ltr">{clock(m.created_at)}</span>
                  </div>
                  <div
                    className="ac-msg-body"
                    dir="auto"
                    style={{
                      color:
                        m.text_color && m.text_color !== "#000000" && m.text_color !== "#111111"
                          ? m.text_color
                          : "#5C2426",
                      fontWeight: msgSet.oldText ? 700 : 800,
                      fontSize: `${textSizeOf(msgSet.size)}rem`,
                    }}
                  >
                    {m.content}
                  </div>
                </div>
              )
            )}
          <div ref={bottomRef} />
        </div>
      )}

      {/* قايمة الرسالة (AC_SWIPE_V1) */}
      {msgMenu && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setMsgMenu(null)} />
          <div dir="rtl" className="ac-msgmenu">
            <div className="t" dir="auto">{msgMenu.sender_name}</div>
            {can("clear_chat") && (
              <button onClick={() => { setMsgMenu(null); clearForAllNow(); }}>مسح النص للجميع</button>
            )}
            {can("public_msg") && (
              <button onClick={() => { setMsgMenu(null); setAnnounce(""); }}>رسالة عامة</button>
            )}
            <button onClick={() => setMsgMenu(null)}>إغلاق</button>
          </div>
        </>
      )}

      {/* صندوق الرسالة العامة (AC_SWIPE_V1) */}
      {announce !== null && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setAnnounce(null)} />
          <div dir="rtl" className="ac-announce">
            <div className="h">رسالة عامة</div>
            <textarea
              dir="auto"
              rows={3}
              maxLength={500}
              value={announce}
              onChange={(e) => setAnnounce(e.target.value)}
              placeholder="اكتب الرسالة اللي هتظهر للكل"
            />
            <div className="row">
              <button className="send" onClick={sendAnnounce}>إرسال</button>
              <button className="cancel" onClick={() => setAnnounce(null)}>إلغاء</button>
            </div>
          </div>
        </>
      )}

      {/* قائمة المستخدم المنبثقة */}
      {userMenu && session && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setUserMenu(null)} />
          <nav
            className="fixed z-50 w-[70%] max-w-[320px] bg-[#2f2f2f] shadow-xl"
            style={{
              insetInlineStart: "14%",
              top: Math.min(userMenu.y, typeof window === "undefined" ? 300 : Math.max(60, window.innerHeight - 480)),
            }}
          >
            {(() => {
              const u = userMenu.user.username;
              const self = u.toLowerCase() === session.username.toLowerCase();
              const row = (label: string, fn: () => void, last = false) => (
                <button
                  key={label}
                  onClick={fn}
                  dir="auto"
                  className={`block w-full px-4 py-3 text-start text-lg font-bold text-white ${
                    last ? "" : "border-b border-[#4b4b4b]"
                  }`}
                >
                  {label}
                </button>
              );
              const done = (fn: () => unknown) => () => {
                setUserMenu(null);
                fn();
              };
              let items: [string, () => void][] = [];
              if (userMenu.view === "main") {
                items = [
                  ...(self ? [] : ([["محادثة خاصة", () => openPm(u)]] as [string, () => void][])),
                  [
                    u,
                    done(() => {
                      setText((v) => `${v}${u} `);
                      setPanel("none");
                      inputRef.current?.focus();
                    }),
                  ],
                  ...(self
                    ? []
                    : ([
                        [ignored.includes(u) ? "الغاء التجاهل" : "تجاهل", done(() => ignoreUser(u))],
                        [
                          blocked.includes(u.toLowerCase()) ? "السماح بالرسائل" : "منع الرسائل",
                          done(() => togglePmBlock(u, !blocked.includes(u.toLowerCase()))),
                        ],
                        ["تبليغ", done(() => reportUser(u))],
                      ] as [string, () => void][])),
                  ...(canModerate
                    ? ([["خيارات المشرف ◄", () => setUserMenu({ ...userMenu, view: "mod" })]] as [string, () => void][])
                    : []),
                ];
              } else if (userMenu.view === "mod") {
                items = [
                  ["معلومات المستخدم", done(() => showUserInfo(u))],
                  ...(self
                    ? []
                    : ([
                        ...(can("kick") ? [["طرد", done(() => modKick(u))]] : []),
                        ...(can("ban") ? [["حظر", done(() => modBan(u))]] : []),
                        ...(can("stop") ? [["ايقاف", () => setUserMenu({ ...userMenu, view: "mute" })]] : []),
                        ...(can("kick")
                          ? ([["ارسال تحذير", done(() => modWarn(u))], ["تصويت", done(() => modVote(u))]] as [string, () => void][])
                          : []),
                      ] as [string, () => void][])),
                ];
              } else {
                items = [
                  ...MUTE_OPTIONS.map(([l, m]) => [l, done(() => modMute(u, m))] as [string, () => void]),
                  ["الغاء الايقاف", done(() => modMute(u, 0))],
                ];
              }
              return items.map(([l, f], i) => row(l, f, i === items.length - 1));
            })()}
          </nav>
        </>
      )}

      {/* معلومات المستخدم */}
      {infoUser && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setInfoUser(null)} />
          <div
            dir="rtl"
            className="fixed left-1/2 top-1/3 z-50 w-[82%] max-w-[340px] -translate-x-1/2 bg-[#2f2f2f] p-4 text-base font-bold text-white shadow-xl"
          >
            <div className="mb-2 text-xl" style={{ color: staffColor(infoUser.role) ?? "#fff" }}>
              {infoUser.username}
            </div>
            <div>الرتبة: {ROLE_INFO[infoUser.role]?.label ?? infoUser.role}</div>
            {infoUser.status && <div>الحالة: {infoUser.status}</div>}
            {infoUser.joined_at && (
              <div>
                دخل:{" "}
                {new Date(infoUser.joined_at).toLocaleTimeString("ar-EG", {
                  hour: "numeric",
                  minute: "2-digit",
                  timeZone: "Africa/Cairo",
                })}
              </div>
            )}
            {infoUser.muted_until && (
              <div className="text-amber-300">
                موقوف حتى {new Date(infoUser.muted_until).toLocaleString("ar-EG", { timeZone: "Africa/Cairo" })}
              </div>
            )}
            {infoUser.country && (
              <div>
                الدولة: {flagOf(infoUser.country)} {infoUser.country}
              </div>
            )}
            {infoUser.ip && (
              <div dir="ltr" className="text-left text-sm text-gray-300">
                IP {infoUser.ip}
              </div>
            )}
            <button onClick={() => setInfoUser(null)} className="mt-3 w-full rounded bg-[#cc709d] py-2">
              إغلاق
            </button>
          </div>
        </>
      )}

      {/* الإدارة */}
      {panel === "admin" && session && perms && (
        <RoomAdmin session={session} perms={perms} onClose={() => setPanel("none")} />
      )}

      {/* ملفي (تعديل الملف الشخصي) */}
      {panel === "profile" && session && (
        <>
          <div className="fixed inset-0 z-40 bg-black/45" onClick={() => setPanel("none")} />
          <div className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-[480px] rounded-t-2xl bg-white p-4 text-center">
            <div className="mx-auto mb-2 flex h-20 w-20 items-center justify-center rounded-full bg-[#E4EDF5]">
              <Avatar id={session.avatar} />
            </div>
            <div className="text-lg font-extrabold">{session.username}</div>
            <div className="mb-3 text-sm font-bold text-gray-500">
              {ROLE_INFO[session.role]?.label ?? session.role}
            </div>
            <p className="mb-3 text-sm font-bold text-gray-500">
              تعديل الصورة والاسم والجنسية هيتضاف في مرحلة الملفي.
            </p>
            <button onClick={() => setPanel("none")} className="w-full rounded bg-[#A63A6E] py-2 font-extrabold text-white">
              إغلاق
            </button>
          </div>
        </>
      )}

      {/* تصميم الغرفة (الماستر) */}
      {panel === "theme" && session && (
        <RoomThemePanel
          session={session}
          roomId={room.id}
          onClose={() => setPanel("none")}
          onSaved={(th, w) => {
            setTheme(th);
            setWelcome(w);
          }}
        />
      )}

      {/* المحادثة الخاصة */}
      {panel === "pm" && session && (
        <PrivateChat
          session={session}
          initialPeer={pmPeer}
          onClose={() => {
            setPmPeer(null);
            setPanel("none");
          }}
        />
      )}

      {/* شريط الكتابة */}
      {session && (
        <form onSubmit={send} className="relative shrink-0">
          {showColors && (
            <div className="absolute bottom-full start-2 mb-1 flex gap-1.5 rounded-lg border bg-white p-2 shadow-lg">
              {TEXT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setColor(c);
                    setShowColors(false);
                  }}
                  className={`h-8 w-8 rounded-full border-2 ${c === color ? "border-black" : "border-white"}`}
                  style={{ background: c }}
                  aria-label={c}
                />
              ))}
            </div>
          )}
          

          <div className="ac-composer">
            <button
              type="button"
              onClick={toggleMic}
              disabled={voice.busy || voice.status === "unavailable"}
              aria-label={voice.onMic ? "إنزل من المايك" : "خذ المايك"}
              className={`ac-mic ${voice.status === "unavailable" ? "opacity-40" : ""}`}
            >
              <MicIcon size={30} live={voice.onMic} off={voice.status === "on" && !voice.onMic} />
            </button>

            <button
              type="button"
              onClick={() => (video.mine ? video.stop() : video.start())}
              disabled={video.busy}
              aria-label={video.mine ? t("stopCamera") : t("startCamera")}
              className="ac-mic"
              style={{ opacity: video.mine ? 1 : 0.85 }}
            >
              <svg viewBox="0 0 24 24" width="26" height="26" fill={video.mine ? "#e5484d" : "#22405A"}>
                <path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h6A2.5 2.5 0 0 1 14 6.5v11A2.5 2.5 0 0 1 11.5 20h-6A2.5 2.5 0 0 1 3 17.5z" />
                <path d="M15.5 10.2 21 7v10l-5.5-3.2z" />
              </svg>
            </button>

            <button type="button" onClick={() => setShowColors((v) => !v)} aria-label="لون الخط" className="ac-dots">
              <DotsIcon size={28} />
            </button>

            <input
              ref={inputRef}
              dir="rtl"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              disabled={guestBlocked}
              placeholder={guestBlocked ? t("chatClosedForGuests") : t("typeMessage")}
              className="ac-input"
              style={{ color }}
            />

            <button type="button" onClick={toggleEmoji} aria-label={showEmoji ? "الكيبورد" : "الوجوه"} className="ac-smile">
              {showEmoji ? <KbIcon /> : <SmileIcon size={30} />}
            </button>

            <button
              type="submit"
              disabled={sending || guestBlocked || !text.trim()}
              aria-label="إرسال"
              className="ac-send disabled:opacity-60"
            >
              <SendIcon size={30} />
            </button>
          </div>
        </form>
      )}

            {/* لوحة الوجوه (AC_EMOJI_V2) */}
      {showEmoji && session && (
        <div dir="rtl" className="ac-emoji-panel">
          <div className="ac-emoji-bar">
            <button type="button" className="ac-emoji-del" onClick={() => setText((v) => v.slice(0, -1))} aria-label="مسح">
              ⌫
            </button>
            {[
              { key: "recent", icon: "🕘", title: "الأخيرة" },
              ...EMOJI_SECTIONS.map((s) => ({ key: s.key, icon: s.icon, title: s.title })),
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                className={emojiCat === t.key ? "on" : ""}
                onClick={() => jumpEmoji(t.key)}
                aria-label={t.title}
              >
                {t.icon}
              </button>
            ))}
          </div>

          <div className="ac-emoji-grid" ref={emojiGridRef} onScroll={onEmojiScroll}>
            {recentEmoji.length > 0 && [
              <div
                key="h-recent"
                className="ac-emoji-sec"
                ref={(el) => {
                  emojiSecs.current["recent"] = el;
                }}
              >
                الأخيرة
              </div>,
              ...recentEmoji.map((e, i) => (
                <button key={"recent-" + i} type="button" onClick={() => pickEmoji(e)}>
                  {e}
                </button>
              )),
            ]}
            {EMOJI_SECTIONS.map((sec) => [
              <div
                key={"h-" + sec.key}
                className="ac-emoji-sec"
                ref={(el) => {
                  emojiSecs.current[sec.key] = el;
                }}
              >
                {sec.title}
              </div>,
              ...sec.list.map((e, i) => (
                <button key={sec.key + "-" + i} type="button" onClick={() => pickEmoji(e)}>
                  {e}
                </button>
              )),
            ])}
          </div>
        </div>
      )}





      {voice.needAudio && voice.status === "on" && (
        <button
          onClick={voice.enableAudio}
          className="absolute bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-full bg-amber-400 px-4 py-2 font-bold shadow"
        >
          اضغط لتفعيل الصوت
        </button>
      )}

      {/* شاشة الدخول */}
      {!session && (
        <LoginSheet
          room={room}
          onSuccess={(s) => {
            setSession(room.id, s);
            setSessionState(s);
          }}
          onCancel={() => router.push(backHref)}
        />
      )}
    </div>
  );
}
