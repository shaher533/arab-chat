import type { Metadata } from "next";
import OwnerPanel from "@/components/OwnerPanel";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "لوحة الإدارة",
  robots: { index: false, follow: false },
};

export default function OwnerPage() {
  return <OwnerPanel />;
}
