import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ leaderboard: [] });
  }

  const [ticketsRes, profilesRes] = await Promise.all([
    admin
      .from("demo_tickets")
      .select("user_id, stake_cents, potential_return_cents, status")
      .order("created_at", { ascending: false })
      .limit(200),
    admin.from("profiles").select("id, full_name, display_name"),
  ]);

  const nameMap = new Map<string, string>();
  for (const p of profilesRes.data ?? []) {
    nameMap.set(p.id, p.display_name || p.full_name || "Apostador OXEBET");
  }

  const statsMap = new Map<
    string,
    { userId: string; name: string; totalBets: number; wonBets: number; totalReturnCents: number }
  >();

  for (const t of ticketsRes.data ?? []) {
    const entry = statsMap.get(t.user_id) ?? {
      userId: t.user_id,
      name: nameMap.get(t.user_id) ?? "Apostador",
      totalBets: 0,
      wonBets: 0,
      totalReturnCents: 0,
    };
    entry.totalBets += 1;
    if (t.status === "won") {
      entry.wonBets += 1;
      entry.totalReturnCents += t.potential_return_cents ?? 0;
    }
    statsMap.set(t.user_id, entry);
  }

  const leaderboard = Array.from(statsMap.values())
    .sort((a, b) => b.totalReturnCents - a.totalReturnCents || b.totalBets - a.totalBets)
    .slice(0, 15);

  return NextResponse.json({ leaderboard });
}
