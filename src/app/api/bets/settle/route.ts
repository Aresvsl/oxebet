import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { BettingEngine } from "@/modules/betting-engine/service";
import { WalletEngine } from "@/modules/wallet-engine/service";
import { getVerifiedActor } from "@/lib/security/rbac";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const settleSchema = z.object({
  ticketId: z.string().min(1),
  outcome: z.enum(["won", "lost", "void"]),
  reason: z.string().max(200).optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = settleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
  }

  const actor = await getVerifiedActor();
  const admin = createSupabaseAdminClient();

  if (actor && admin) {
    const { data: ticket } = await admin
      .from("demo_tickets")
      .select("*")
      .eq("id", parsed.data.ticketId)
      .eq("user_id", actor.userId)
      .maybeSingle();

    if (ticket) {
      if (ticket.status !== "pending") {
        return NextResponse.json(
          { error: `Bilhete já liquidado com status ${ticket.status}.` },
          { status: 400 }
        );
      }

      const settledAt = new Date().toISOString();
      const updatedSelections = (Array.isArray(ticket.selections_json) ? ticket.selections_json : []).map(
        (s: Record<string, unknown>) => ({ ...s, status: parsed.data.outcome })
      );

      await admin
        .from("demo_tickets")
        .update({
          status: parsed.data.outcome,
          settled_at: settledAt,
          selections_json: updatedSelections,
        })
        .eq("id", ticket.id);

      const { data: wallet } = await admin
        .from("demo_wallets")
        .select("*")
        .eq("user_id", actor.userId)
        .single();

      let newBalance = wallet.balance_cents;
      if (parsed.data.outcome === "won") {
        newBalance += ticket.potential_return_cents;
        await admin.from("demo_wallets").update({ balance_cents: newBalance }).eq("id", wallet.id);
        await admin.from("demo_transactions").insert({
          demo_wallet_id: wallet.id,
          user_id: actor.userId,
          idempotency_key: `payout:${ticket.id}`,
          tx_type: "bet_payout",
          amount_cents: ticket.potential_return_cents,
          balance_after_cents: newBalance,
          reference_id: ticket.id,
        });
      } else if (parsed.data.outcome === "void") {
        newBalance += ticket.stake_cents;
        await admin.from("demo_wallets").update({ balance_cents: newBalance }).eq("id", wallet.id);
        await admin.from("demo_transactions").insert({
          demo_wallet_id: wallet.id,
          user_id: actor.userId,
          idempotency_key: `refund:${ticket.id}`,
          tx_type: "bet_refund",
          amount_cents: ticket.stake_cents,
          balance_after_cents: newBalance,
          reference_id: ticket.id,
        });
      }

      return NextResponse.json({
        ticket: { ...ticket, status: parsed.data.outcome, settledAt },
        demoWallet: {
          userId: actor.userId,
          balanceCents: newBalance,
          reservedCents: wallet.reserved_cents,
          currency: "BRL_DEMO",
          updatedAt: settledAt,
        },
      });
    }
  }

  const res = BettingEngine.settleDemoTicket(
    parsed.data.ticketId,
    parsed.data.outcome,
    parsed.data.reason
  );

  if (!res.ok) {
    return NextResponse.json({ error: res.message }, { status: 400 });
  }

  const demoWallet = WalletEngine.getOrCreateDemoWallet(res.ticket.userId);
  return NextResponse.json({ ticket: res.ticket, demoWallet });
}
