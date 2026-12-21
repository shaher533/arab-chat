"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import type { Message, OnlineUser, Room, Session } from "@/lib/types";
import { clearSession, getFavorites, getIgnored, getSession, setSession, toggleFavorite, toggleIgnored } from "@/lib/storage";
import { COLORED_ROLES, ROLE_INFO, STAFF_ROLES, TEXT_COLORS } from "@/lib/constants";
import { useVoice } from "@/lib/useVoice";
import { playSound, setSoundsOn, soundsOn, unlockSounds } from "@/lib/sounds";
import LoginSheet from "./LoginSheet";
import Avatar from "./Avatar";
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

const EMOJIS = [
  "😀", "😁", "😂", "🤣", "😊", "😍", "😘", "😎", "🤔", "😢",
  "😭", "😡", "👍", "👏", "🙏", "💪", "❤️", "💔", "🌹", "🔥",
  "⭐", "🎉", "☕", "🎵", "👑", "🌙", "✨", "💐", "😴", "🤝",
];

const clock = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
};

const borderOf = (role: string) =>
  STAFF_ROLES.includes(role) ? "#f5a31a" : role === "guest" ? "#c9c9c9" : "#111";

type Panel = "none" | "users" | "menu" | "settings" | "admin" | "pm";
type UserMenu = { user: OnlineUser; y: number; view: "main" | "mod" | "mute" };
type MicState = { holder: string | null; left: number | null; total: number };
type Vote = { id: string; target: string; started_by: string; yes: number; no: number; mine: string | null };
type UserInfo = { username: string; role: string; status: string | null; joined_at: string | null; muted_until: string | null; ip: string | null };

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
  const realtimeOk = useRef(false);
  const lastTime = useRef("");
  const inputRef = useRef<HTMLInputElement>(null);

  const voice = useVoice(session);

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
  const staffColor = (role: string) => (COLORED_ROLES.includes(role) ? ROLE_INFO[role]?.color : undefined);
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
    { label: "تغيير كلمة المرور", onClick: changePassword },
    { label: "تبليغ", onClick: report },
    { label: "خروج", onClick: leave },
  ];

  return (
    <div className="relative flex h-[100dvh] flex-col bg-[#eaf3fa] text-black" onPointerDown={unlockSounds}>
      {/* عناصر الصوت المخفية */}
      <div ref={voice.audioBox} className="hidden" />

      {/* الشريط العلوي */}
      <header dir="rtl" className="relative z-30 flex h-[58px] shrink-0 items-center gap-1.5 bg-[#4a9fd4] px-2">
        {/* بيضة اسم الغرفة + المايك */}
        <div className="relative flex h-[48px] w-[58%] items-center gap-1 overflow-hidden rounded-xl bg-white px-1.5 shadow-sm">
          {holder?.speaking && <span className="absolute inset-y-0 right-0 w-1/3 bg-[#eaf3fa]" />}
          <div className="relative z-10 min-w-0 flex-1 leading-[1.05]">
            <div dir="auto" className="line-clamp-2 text-[16px] font-extrabold text-[#0e2b3d]">
              {room.name}
            </div>
            {holder && (
              <div className="truncate text-[11px] font-bold text-[#3f97cf]">
                🎤 {holder.me ? "أنا" : holder.identity}
                {micLeft !== null
                  ? ` · ${Math.floor(micLeft / 60)}:${String(micLeft % 60).padStart(2, "0")}`
                  : ""}
              </div>
            )}
          </div>
          <button
            onClick={voice.toggleDeaf}
            aria-label={voice.deaf ? "تشغيل صوت الغرفة" : "كتم صوت الغرفة"}
            className="relative z-10 shrink-0"
          >
            <SpeakerIcon size={30} muted={voice.deaf} />
          </button>
          {can("mic_control") && holder && micLeft !== null && (
            <button
              onClick={async () => {
                if (await rpcDo("mic_renew", {})) pollMic();
              }}
              aria-label="تجديد وقت المايك"
              className="relative z-10 h-6 w-6 shrink-0 rounded-full bg-green-600 text-sm font-bold text-white"
            >
              ⟳
            </button>
          )}
          {can("mic_control") && holder && !holder.me && (
            <button
              onClick={() => voice.drop(holder.identity)}
              aria-label="إنزال من المايك"
              className="relative z-10 h-6 w-6 shrink-0 rounded-full bg-red-500 text-sm font-bold text-white"
            >
              ✕
            </button>
          )}
        </div>

        <span className="flex-1" />

        <button onClick={() => toggle("users")} aria-label="المتصلون" className="relative">
          <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#f2c33c]" fill="currentColor">
            <circle cx="9" cy="7.6" r="3.1" />
            <path d="M2.8 18.4c0-3.1 2.7-5.1 6.2-5.1s6.2 2 6.2 5.1v.9H2.8v-.9z" />
            <circle cx="17.1" cy="8.4" r="2.4" />
            <path d="M16.6 13.3c2.6.2 4.6 2 4.6 4.5v1.5h-4.2v-.9c0-1.9-.6-3.5-1.6-4.6l1.2-.5z" />
          </svg>
          <span className="absolute -bottom-1 -left-1 min-w-[17px] rounded-full bg-white px-1 text-center text-[10px] font-extrabold text-[#c0741a]">
            {online.length}
          </span>
        </button>
        <button onClick={() => openPm(null)} aria-label="المحادثات الخاصة" className="relative">
          <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#f2c33c]" fill="currentColor">
            <path d="M4 3.5h16a1.2 1.2 0 0 1 1.2 1.2v10.1a1.2 1.2 0 0 1-1.2 1.2H9.7l-4.3 3.5a.6.6 0 0 1-1-.47V4.7A1.2 1.2 0 0 1 4 3.5z" />
          </svg>
          {pmUnread > 0 && (
            <span className="absolute -right-1 -top-1 min-w-[20px] rounded-full bg-red-500 px-1 text-center text-[11px] font-extrabold text-white">
              {pmUnread}
            </span>
          )}
        </button>
        <button onClick={() => toggle("menu")} aria-label="القائمة">
          <MenuIcon size={38} />
        </button>
      </header>

      {/* القائمة المنسدلة */}
      {panel === "menu" && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setPanel("none")} />
          <nav className="absolute right-0 top-[58px] z-40 w-[66%] max-w-[300px] bg-[#2f2f2f] shadow-xl">
            {menuItems
              .filter((m) => m.show !== false)
              .map((m, i, arr) => (
                <button
                  key={m.label}
                  onClick={m.onClick}
                  className={`block w-full px-4 py-3.5 text-right text-2xl font-bold text-white ${
                    i < arr.length - 1 ? "border-b border-[#4b4b4b]" : ""
                  }`}
                >
                  {m.label}
                </button>
              ))}
          </nav>
        </>
      )}

      {/* الاعدادات */}
      {panel === "settings" && (
        <div className="absolute inset-x-0 top-[58px] z-20 mx-auto w-full max-w-md border-b bg-white p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xl font-extrabold">لون الخط</span>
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
                className={`h-9 w-9 rounded-full border-4 ${c === color ? "border-gray-400" : "border-white shadow"}`}
                style={{ background: c }}
              />
            ))}
          </div>
          <label className="mt-3 flex items-center gap-3 text-xl font-bold">
            <input
              type="checkbox"
              checked={sound}
              onChange={(e) => {
                setSound(e.target.checked);
                setSoundsOn(e.target.checked);
              }}
              className="h-6 w-6"
            />
            أصوات الغرفة (دخول / خروج / مايك)
          </label>
          <div className="mt-3 text-xl font-extrabold">ممنوعون من مراسلتك</div>
          {blocked.length === 0 ? (
            <p className="py-1 text-sm text-gray-400">لا أحد. للمنع: اضغط على اسم المتصل ← منع الرسائل</p>
          ) : (
            <div className="mt-1 max-h-32 overflow-y-auto">
              {blocked.map((b) => (
                <div key={b} dir="ltr" className="flex items-center justify-between border-b py-1">
                  <span dir="auto" className="truncate text-lg font-bold">{b}</span>
                  <button onClick={() => togglePmBlock(b, false)} className="rounded bg-[#cc709d] px-2 py-0.5 text-sm font-bold text-white">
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
        <div dir="rtl" className="flex shrink-0 items-center gap-2 bg-[#efe2f7] px-3 py-1.5 text-base font-bold">
          <span className="min-w-0 flex-1 truncate">🗳️ طرد {vote.target}؟ ({vote.yes} نعم / {vote.no} لا)</span>
          {vote.target.toLowerCase() !== session?.username.toLowerCase() && (
            <>
              <button onClick={() => castVote(true)} className={`rounded px-3 py-1 text-white ${vote.mine === "yes" ? "bg-green-700" : "bg-green-500"}`}>نعم</button>
              <button onClick={() => castVote(false)} className={`rounded px-3 py-1 text-white ${vote.mine === "no" ? "bg-red-700" : "bg-red-500"}`}>لا</button>
            </>
          )}
        </div>
      )}

      {/* المتصلون (شكل لقانا: القائمة + شريط الدردشة الضيق) */}
      {panel === "users" && (
        <div dir="ltr" className="flex min-h-0 flex-1">
          <div dir="ltr" className="min-w-0 flex-1 overflow-y-auto bg-white">
            {online.length === 0 ? (
              <div className="p-6 text-center text-gray-400">لا أحد متصل</div>
            ) : (
              online.map((u) => {
                const speaking = holder?.identity === u.username;
                return (
                  <button
                    key={u.username}
                    onClick={(e) => setUserMenu({ user: u, y: (e.currentTarget as HTMLElement).getBoundingClientRect().top, view: "main" })}
                    className="relative flex w-full items-center gap-2.5 border-b border-[#dcdcdc] px-2 py-1 text-left"
                  >
                    <span className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-lg bg-[#e3e3e3]">
                      <Avatar id={u.avatar} size={36} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span dir="auto" className="block truncate text-[23px] font-extrabold leading-tight" style={{ color: staffColor(u.role) ?? "#111" }}>
                        {u.username}
                      </span>
                      {u.status && (
                        <span dir="auto" className="block truncate text-base font-bold text-gray-500">
                          {u.status}
                        </span>
                      )}
                    </span>
                    {speaking && <MicIcon size={34} live />}
                  </button>
                );
              })
            )}
          </div>
          <div dir="ltr" className="w-[13%] shrink-0 overflow-hidden border-l-2 border-[#d8d8d8] bg-white" onClick={() => setPanel("none")}>
            {online.slice(0, 14).map((u) => (
              <div key={"strip-" + u.username} className="flex items-center justify-center border-b border-[#ececec] py-1">
                <span className="block h-[30px] w-[4px] rounded" style={{ background: staffColor(u.role) ?? "#c2749a" }} />
                <Avatar id={u.avatar} size={28} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* بادج عدد المتواجدين */}
      {panel === "users" && (
        <div dir="ltr" className="pointer-events-none absolute bottom-[74px] left-2 z-30 flex items-center gap-1 rounded-lg bg-[#45c9a5] px-2 py-1 shadow-lg">
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="3.5">
            <path d="M4 13l5 5L20 6" />
          </svg>
          <span dir="ltr" className="text-[20px] font-extrabold text-white">{online.length}</span>
        </div>
      )}

      {/* الرسائل */}
      {panel !== "users" && (
        <div dir="ltr" className="flex-1 overflow-y-auto bg-[#eaf3fa]" onClick={() => panel !== "menu" && setPanel("none")}>
          {messages
            .filter((m) => m.sender_role.startsWith("system_") || !ignored.includes(m.sender_name))
            .map((m) =>
              m.sender_role === "system_clear" ? (
                <div key={m.id} className="my-2 text-center text-xs text-gray-500">
                  {m.content}
                </div>
              ) : m.sender_role.startsWith("system_") ? (
                <div
                  key={m.id}
                  dir="auto"
                  className="border-b border-[#dcdcdc] px-3 py-1.5 text-center text-xl font-bold"
                  style={{
                    background: m.sender_role === "system_warn" ? "#fff1c9" : m.sender_role === "system_vote" ? "#efe2f7" : m.sender_role === "system_leave" ? "#fde3e3" : "#dff5d6",
                  }}
                >
                  {m.content}
                </div>
              ) : (
                <div
                  key={m.id}
                  dir="rtl"
                  className="border-b border-[#eef1f4] bg-white"
                  style={{ borderLeft: `5px solid ${borderOf(m.sender_role)}` }}
                >
                  <div className="flex items-center gap-1.5 px-2 pt-1.5">
                    <Avatar id={m.sender_avatar} size={26} />
                    <span
                      className="min-w-0 truncate text-[18px] font-extrabold"
                      style={{ color: staffColor(m.sender_role) }}
                    >
                      {m.sender_name}
                    </span>
                    <span className="flex-1" />
                    <span dir="ltr" className="shrink-0 text-[12px] font-bold text-[#8d8d8d]">
                      {clock(m.created_at)}
                    </span>
                  </div>
                  <div
                    dir="auto"
                    className="whitespace-pre-wrap break-words px-2 pb-2 text-[22px] font-bold leading-snug"
                    style={{ color: m.text_color }}
                  >
                    {m.content}
                  </div>
                </div>
              )
            )}
          <div ref={bottomRef} />
        </div>
      )}

      {/* قائمة المستخدم المنبثقة */}
      {userMenu && session && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setUserMenu(null)} />
          <nav
            className="fixed left-[14%] z-50 w-[70%] max-w-[320px] bg-[#2f2f2f] shadow-xl"
            style={{ top: Math.min(userMenu.y, typeof window === "undefined" ? 300 : Math.max(60, window.innerHeight - 480)) }}
          >
            {(() => {
              const u = userMenu.user.username;
              const self = u.toLowerCase() === session.username.toLowerCase();
              const row = (label: string, fn: () => void, last = false) => (
                <button
                  key={label}
                  onClick={fn}
                  dir="auto"
                  className={`block w-full px-4 py-3.5 text-right text-2xl font-bold text-white ${last ? "" : "border-b border-[#4b4b4b]"}`}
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
                  [u, done(() => { setText((t) => `${t}${u} `); setPanel("none"); inputRef.current?.focus(); })],
                  ...(self
                    ? []
                    : ([
                        [ignored.includes(u) ? "الغاء التجاهل" : "تجاهل", done(() => ignoreUser(u))],
                        [blocked.includes(u.toLowerCase()) ? "السماح بالرسائل" : "منع الرسائل", done(() => togglePmBlock(u, !blocked.includes(u.toLowerCase())))],
                        ["تبليغ", done(() => reportUser(u))],
                      ] as [string, () => void][])),
                  ...(canModerate ? ([["خيارات المشرف ◄", () => setUserMenu({ ...userMenu, view: "mod" })]] as [string, () => void][]) : []),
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
                        ...(can("kick") ? [["ارسال تحذير", done(() => modWarn(u))], ["تصويت", done(() => modVote(u))]] : []),
                      ] as [string, () => void][])),
                ];
              } else {
                items = [...MUTE_OPTIONS.map(([l, m]) => [l, done(() => modMute(u, m))] as [string, () => void]), ["الغاء الايقاف", done(() => modMute(u, 0))]];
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
          <div dir="rtl" className="fixed left-1/2 top-1/3 z-50 w-[82%] max-w-[340px] -translate-x-1/2 bg-[#2f2f2f] p-4 text-xl font-bold text-white shadow-xl">
            <div className="mb-2 text-2xl" style={{ color: staffColor(infoUser.role) ?? "#fff" }}>{infoUser.username}</div>
            <div>الرتبة: {ROLE_INFO[infoUser.role]?.label ?? infoUser.role}</div>
            {infoUser.status && <div>الحالة: {infoUser.status}</div>}
            {infoUser.joined_at && <div>دخل: {new Date(infoUser.joined_at).toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" })}</div>}
            {infoUser.muted_until && <div className="text-amber-300">موقوف حتى {new Date(infoUser.muted_until).toLocaleString("ar-EG", { timeZone: "Africa/Cairo" })}</div>}
            {infoUser.ip && <div dir="ltr" className="text-left text-base text-gray-300">IP {infoUser.ip}</div>}
            <button onClick={() => setInfoUser(null)} className="mt-3 w-full rounded bg-[#cc709d] py-2">إغلاق</button>
          </div>
        </>
      )}

      {/* الإدارة */}
      {panel === "admin" && session && perms && (
        <RoomAdmin session={session} perms={perms} onClose={() => setPanel("none")} />
      )}

      {/* المحادثة الخاصة */}
      {panel === "pm" && session && (
        <PrivateChat session={session} initialPeer={pmPeer} onClose={() => { setPmPeer(null); setPanel("none"); }} />
      )}

      {/* شريط الكتابة */}
      {session && (
        <form onSubmit={send} className="relative shrink-0">
          {showColors && (
            <div className="absolute bottom-full left-2 mb-1 flex gap-1.5 rounded-lg border bg-white p-2 shadow-lg">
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
          {showEmoji && (
            <div className="absolute bottom-full right-2 mb-1 grid w-[85%] max-w-[360px] grid-cols-10 gap-0.5 border bg-white p-1 shadow-lg">
              {EMOJIS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => {
                    setText((t) => t + e);
                    inputRef.current?.focus();
                  }}
                  className="text-2xl leading-none"
                >
                  {e}
                </button>
              ))}
            </div>
          )}

          <div dir="ltr" className="flex h-[62px] items-center gap-1.5 bg-[#4a9fd4] px-2">
            <button
              type="button"
              onClick={toggleMic}
              disabled={voice.busy || voice.status === "unavailable"}
              aria-label={voice.onMic ? "إنزل من المايك" : "خذ المايك"}
              className={`relative shrink-0 rounded-full ${voice.onMic ? "bg-green-500/40 ring-4 ring-green-400" : ""} ${
                voice.status === "unavailable" ? "opacity-40" : ""
              }`}
            >
              <MicIcon size={46} live={voice.onMic} off={voice.status === "on" && !voice.onMic} />
            </button>
            <button type="button" onClick={() => setShowColors((v) => !v)} aria-label="لون الخط" className="shrink-0">
              <DotsIcon size={44} />
            </button>
            <input
              ref={inputRef}
              dir="rtl"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              disabled={guestBlocked}
              placeholder={guestBlocked ? "الدردشة مغلقة للزوار" : "اكتب رسالة"}
              className="h-11 min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 text-xl font-bold outline-none placeholder:font-bold placeholder:text-gray-400 disabled:bg-gray-200"
              style={{ color }}
            />
            <button type="button" onClick={() => setShowEmoji((v) => !v)} aria-label="الوجوه" className="shrink-0">
              <SmileIcon size={44} />
            </button>
            <button type="submit" disabled={sending || guestBlocked || !text.trim()} aria-label="إرسال" className="shrink-0 disabled:opacity-60">
              <SendIcon size={46} />
            </button>
          </div>
        </form>
      )}

      {voice.needAudio && voice.status === "on" && (
        <button onClick={voice.enableAudio} className="absolute bottom-20 left-1/2 z-30 -translate-x-1/2 rounded-full bg-amber-400 px-4 py-2 font-bold shadow">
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
