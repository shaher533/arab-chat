"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { PrivateMsg, Session } from "@/lib/types";

type Inbox = { peer: string; last_content: string; last_at: string; unread: number };

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" });

export default function PrivateChat({
  session,
  initialPeer,
  onClose,
}: {
  session: Session;
  initialPeer: string | null;
  onClose: () => void;
}) {
  const supabase = createClient();
  const [peer, setPeer] = useState<string | null>(initialPeer);
  const [inbox, setInbox] = useState<Inbox[]>([]);
  const [msgs, setMsgs] = useState<PrivateMsg[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  const loadInbox = useCallback(async () => {
    const { data } = await supabase.rpc("pm_inbox", { p_token: session.token });
    if (Array.isArray(data)) setInbox(data as Inbox[]);
  }, [supabase, session.token]);

  const loadThread = useCallback(async () => {
    if (!peer) return;
    const { data } = await supabase.rpc("pm_list", { p_token: session.token, p_with: peer });
    if (Array.isArray(data)) setMsgs(data as PrivateMsg[]);
  }, [supabase, session.token, peer]);

  useEffect(() => {
    if (peer) {
      loadThread();
      const t = setInterval(loadThread, 3000);
      return () => clearInterval(t);
    }
    loadInbox();
    const t = setInterval(loadInbox, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peer]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || !peer) return;
    setError("");
    const { error: err } = await supabase.rpc("pm_send", { p_token: session.token, p_to: peer, p_text: t });
    if (err) return setError(err.message);
    setText("");
    loadThread();
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col bg-white text-black">
      <header dir="ltr" className="flex h-[58px] shrink-0 items-center bg-[#8c8c8c] px-3 text-white">
        <button onClick={() => (peer && !initialPeer ? setPeer(null) : onClose())} aria-label="رجوع" className="text-4xl leading-none">
          ←
        </button>
        <h1 dir="auto" className="flex-1 truncate text-center text-2xl font-bold">
          {peer ?? "المحادثات الخاصة"}
        </h1>
        <span className="w-8" />
      </header>

      {!peer ? (
        <div className="flex-1 overflow-y-auto">
          {inbox.length === 0 ? (
            <p className="py-16 text-center text-xl font-bold text-gray-400">لا توجد محادثات خاصة</p>
          ) : (
            inbox.map((c) => (
              <button
                key={c.peer}
                onClick={() => setPeer(c.peer)}
                className="flex w-full items-center gap-2 border-b bg-[#f0f0f0] px-3 py-2 text-right"
              >
                <div className="min-w-0 flex-1">
                  <div dir="auto" className="truncate text-2xl font-bold">
                    {c.peer}
                  </div>
                  <div dir="auto" className="truncate text-base text-gray-500">
                    {c.last_content}
                  </div>
                </div>
                {c.unread > 0 && (
                  <span className="min-w-[26px] rounded-full bg-red-500 px-1.5 text-center text-sm font-extrabold text-white">
                    {c.unread}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      ) : (
        <>
          <div dir="ltr" className="flex-1 space-y-1.5 overflow-y-auto bg-[#f6f6f6] p-2">
            {msgs.length === 0 && <p className="py-10 text-center text-gray-400">ابدأ المحادثة</p>}
            {msgs.map((m) => {
              const mine = m.from_name.toLowerCase() === session.username.toLowerCase();
              return (
                <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    dir="auto"
                    className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-1.5 text-2xl font-bold ${
                      mine ? "bg-[#cc709d] text-white" : "bg-white text-black shadow"
                    }`}
                  >
                    {m.content}
                    <div className={`text-xs font-normal ${mine ? "text-pink-100" : "text-gray-400"}`}>{time(m.created_at)}</div>
                  </div>
                </div>
              );
            })}
            <div ref={bottom} />
          </div>
          {error && <p className="bg-red-50 px-3 py-1 text-sm font-bold text-red-600">{error}</p>}
          <form onSubmit={send} className="flex shrink-0 items-center gap-2 bg-[#8c8c8c] p-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              placeholder="اكتب رسالة"
              className="h-11 min-w-0 flex-1 rounded-md bg-white px-3 text-xl outline-none"
            />
            <button type="submit" className="h-11 rounded-md bg-[#cc709d] px-4 text-xl font-bold text-white">
              إرسال
            </button>
          </form>
        </>
      )}
    </div>
  );
}
