import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ feed: [] });
  }

  const [ticketsRes, profilesRes] = await Promise.all([
    admin
      .from("demo_tickets")
      .select("id, user_id, ticket_type, total_odds, stake_cents, potential_return_cents, status, selections_json, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    admin.from("profiles").select("id, display_name, full_name"),
  ]);

  const nameMap = new Map<string, string>();
  for (const p of profilesRes.data ?? []) {
    const raw = p.display_name || p.full_name || "Palpiteiro";
    nameMap.set(p.id, raw.split(" ")[0]);
  }

  const feed = (ticketsRes.data ?? [])
    .filter((t) => Array.isArray(t.selections_json) && t.selections_json.length > 0)
    .map((t) => ({
      id: t.id,
      author: nameMap.get(t.user_id) ?? "Palpiteiro",
      ticketType: t.ticket_type,
      totalOdds: Number(t.total_odds),
      stakeCents: t.stake_cents,
      potentialReturnCents: t.potential_return_cents,
      status: t.status,
      selections: t.selections_json,
      createdAt: t.created_at,
    }));

  return NextResponse.json({ feed });
}
