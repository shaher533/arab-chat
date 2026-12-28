import { getLang } from "@/lib/lang-server";
import { translate } from "@/lib/i18n";

export default function Loading() {
  const lang = getLang();
  return (
    <div className="fixed inset-0 z-40 mx-auto flex max-w-[480px] flex-col items-center justify-center bg-[#4f4f4f] text-white">
      <div className="mb-6 flex gap-1.5">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white" />
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white [animation-delay:150ms]" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-white [animation-delay:300ms]" />
      </div>
      <p className="text-center text-lg font-bold leading-tight">
        {translate(lang, "waiting")}
        <br />
        {translate(lang, "loadingRooms")}
      </p>
    </div>
  );
}
