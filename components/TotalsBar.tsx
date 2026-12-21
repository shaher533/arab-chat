// الشريط اللي فوق قايمة التنقل: إجمالي المستخدمين والغرف
export default function TotalsBar({ users, rooms }: { users: number; rooms: number }) {
  return (
    <div className="fixed bottom-14 left-1/2 z-20 flex w-full max-w-md -translate-x-1/2 items-center justify-center gap-5 bg-[#ececec] py-[3px] text-[15px] font-bold text-[#7a7a7a]">
      <span className="flex items-center gap-1">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3 19c0-3.3 2.7-5.4 6-5.4S15 15.7 15 19v1H3v-1z" />
          <circle cx="17" cy="8.6" r="2.4" />
          <path d="M16.5 13.7c2.6.2 4.5 2 4.5 4.6V20h-4v-1c0-1.9-.6-3.5-1.7-4.6l1.2-.7z" />
        </svg>
        {users} مستخدم
      </span>
      <span className="flex items-center gap-1">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
          <path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2z" />
        </svg>
        {rooms} غرفة
      </span>
    </div>
  );
}
