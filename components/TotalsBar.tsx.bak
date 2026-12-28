"use client";

import { useI18n } from "./LangProvider";

// الشريط اللي فوق قايمة التنقل: إجمالي المستخدمين والغرف
export default function TotalsBar({ users, rooms }: { users: number; rooms: number }) {
  const { t } = useI18n();
  return (
    <div className="ac-stats fixed bottom-0 inset-inline-0 z-20 mx-auto w-full max-w-[480px]"
         style={{ bottom: "calc(clamp(52px,19.7vw,82px) + env(safe-area-inset-bottom, 0px))" }}>
      <span className="stat">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3 19c0-3.3 2.7-5.4 6-5.4S15 15.7 15 19v1H3v-1z" />
          <circle cx="17" cy="8.6" r="2.4" />
          <path d="M16.5 13.7c2.6.2 4.5 2 4.5 4.6V20h-4v-1c0-1.9-.6-3.5-1.7-4.6l1.2-.7z" />
        </svg>
        {t("usersCount", { n: users })}
      </span>
      <span className="stat">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2z" />
        </svg>
        {t("roomsCount", { n: rooms })}
      </span>
    </div>
  );
}
