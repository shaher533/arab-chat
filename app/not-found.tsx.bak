import Link from "next/link";
import { getLang } from "@/lib/lang-server";
import { translate } from "@/lib/i18n";

export default function NotFound() {
  const lang = getLang();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-xl font-bold">{translate(lang, "notFound")}</p>
      <Link href="/" className="rounded-full bg-[#CA6D9C] px-6 py-2 font-bold text-white">
        {translate(lang, "backToRooms")}
      </Link>
    </div>
  );
}
