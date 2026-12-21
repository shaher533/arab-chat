import Link from "next/link";

export default function AppHeader({
  title,
  backHref,
}: {
  title?: string;
  backHref?: string;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-[58px] items-center justify-center bg-[#C86D98] text-white shadow-sm">
      {backHref && (
        <Link
          href={backHref}
          aria-label="رجوع"
          className="absolute right-2 top-1/2 -translate-y-1/2 px-3 text-3xl leading-none"
        >
          ›
        </Link>
      )}
      {title ? (
        <h1 className="max-w-[70%] truncate text-lg font-bold">{title}</h1>
      ) : (
        <div className="flex flex-col items-center leading-none">
          <span className="font-logo text-[28px] leading-[26px] text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)]">
            عرب شات
          </span>
          <span className="mt-[2px] text-[9px] tracking-[0.06em] text-white/80">
            ArabChat.com
          </span>
        </div>
      )}
    </header>
  );
}
