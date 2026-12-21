"use client";

import Link from "next/link";
import { useState } from "react";
import AppHeader from "@/components/AppHeader";
import { clearAll } from "@/lib/storage";

export default function MorePage() {
  const [done, setDone] = useState(false);

  return (
    <main className="pb-20">
      <AppHeader title="المزيد" />
      <div className="space-y-3 p-4">
        <Link
          href="/categories"
          className="flex items-center justify-between rounded-lg border bg-white p-4 text-lg font-bold"
        >
          <span>الأقسام والدول</span>
          <span className="text-2xl leading-none text-gray-400">‹</span>
        </Link>

        <div className="rounded-lg border bg-gray-50 p-4">
          <h2 className="mb-1 text-lg font-extrabold">عن عرب شات</h2>
          <p className="text-gray-600">
            تطبيق دردشة بنظام الغرف والأقسام. اختر دولة أو قسماً، ثم ادخل أي غرفة وابدأ الدردشة.
          </p>
        </div>

        <button
          onClick={() => {
            clearAll();
            setDone(true);
          }}
          className="w-full rounded-lg border bg-white p-4 text-right text-lg font-bold text-red-600"
        >
          مسح البيانات المحفوظة (المفضلة والأسماء)
        </button>
        {done && <p className="text-center text-sm font-bold text-green-600">تم المسح</p>}

        <p className="pt-4 text-center text-sm text-gray-400">الإصدار 1.0.0</p>
      </div>
    </main>
  );
}
