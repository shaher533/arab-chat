import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-xl font-bold">الصفحة غير موجودة</p>
      <Link href="/" className="rounded-full bg-[#C86D98] px-6 py-2 font-bold text-white">
        العودة للغرف
      </Link>
    </div>
  );
}
