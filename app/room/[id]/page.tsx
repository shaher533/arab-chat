import { notFound } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import RoomClient from "@/components/RoomClient";
import type { Room } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RoomPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data } = await supabase
    .from("rooms_with_counts")
    .select("*")
    .eq("id", params.id)
    .maybeSingle();
  if (!data) notFound();

  return <RoomClient room={data as Room} />;
}
