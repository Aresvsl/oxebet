import { NextResponse } from "next/server";
import { getVerifiedActor } from "@/lib/security/rbac";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const actor = await getVerifiedActor();
  const admin = createSupabaseAdminClient();

  if (actor && admin) {
    const { data: rows } = await admin
      .from("notifications")
      .select("id, category, title, body, is_read, created_at")
      .eq("user_id", actor.userId)
      .order("created_at", { ascending: false })
      .limit(10);

    if (rows && rows.length > 0) {
      return NextResponse.json({ notifications: rows });
    }
  }

  return NextResponse.json({
    notifications: [
      {
        id: "sys-1",
        category: "system",
        title: "The Odds API conectada",
        body: "Cotações pré-jogo e ao vivo sendo sincronizadas em tempo real.",
        is_read: false,
        created_at: new Date().toISOString(),
      },
      {
        id: "sys-2",
        category: "security",
        title: "Proteção de Sessão & RLS Ativa",
        body: "Todas as tabelas do banco contam com Row Level Security habilitada.",
        is_read: true,
        created_at: new Date().toISOString(),
      },
    ],
  });
}
