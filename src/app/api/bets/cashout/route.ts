import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedActor } from "@/lib/security/rbac";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { BettingEngine } from "@/modules/betting-engine/service";
import { WalletEngine } from "@/modules/wallet-engine/service";
import { recordAuditLog } from "@/lib/security/audit";

const cashoutSchema = z.object({
  ticketId: z.string().min(1),
  partial: z.boolean().optional(),
});

export function calculateCashoutCents(stakeCents: number): number {
  return Math.max(100, Math.round(stakeCents * 0.88));
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = cashoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Bilhete inválido." }, { status: 400 });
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

    if (!ticket) {
      return NextResponse.json({ error: "Bilhete não encontrado." }, { status: 404 });
    }
    if (ticket.status !== "pending") {
      return NextResponse.json({ error: "Cash Out disponível apenas para bilhetes pendentes." }, { status: 400 });
    }

    const fullOffer = calculateCashoutCents(ticket.stake_cents);
    const isPartial = Boolean(parsed.data.partial) && ticket.stake_cents >= 400;
    const cashoutCents = isPartial ? Math.round(fullOffer * 0.5) : fullOffer;
    const settledAt = new Date().toISOString();

    if (isPartial) {
      await admin
        .from("demo_tickets")
        .update({
          stake_cents: Math.round(ticket.stake_cents * 0.5),
          potential_return_cents: Math.round(ticket.potential_return_cents * 0.5),
        })
        .eq("id", ticket.id);
    } else {
      await admin
        .from("demo_tickets")
        .update({ status: "cancelled", settled_at: settledAt })
        .eq("id", ticket.id);
    }

    const { data: wallet } = await admin
      .from("demo_wallets")
      .select("*")
      .eq("user_id", actor.userId)
      .single();

    const newBalance = wallet.balance_cents + cashoutCents;
    await admin.from("demo_wallets").update({ balance_cents: newBalance }).eq("id", wallet.id);

    await admin.from("demo_transactions").insert({
      demo_wallet_id: wallet.id,
      user_id: actor.userId,
      idempotency_key: `cashout${isPartial ? "-50" : ""}:${ticket.id}:${Date.now()}`,
      tx_type: "bet_refund",
      amount_cents: cashoutCents,
      balance_after_cents: newBalance,
      reference_id: ticket.id,
    });

    await recordAuditLog({
      actorId: actor.userId,
      action: isPartial ? "bet.partial_cashout_executed" : "bet.cashout_executed",
      entityType: "demo_ticket",
      entityId: ticket.id,
      details: { stakeCents: ticket.stake_cents, cashoutCents, partial: isPartial },
    });

    return NextResponse.json({
      cashoutCents,
      partial: isPartial,
      demoWallet: {
        userId: actor.userId,
        balanceCents: newBalance,
        reservedCents: wallet.reserved_cents,
        currency: "BRL_DEMO",
        updatedAt: settledAt,
      },
    });
  }

  // Fallback in-memory guest
  const res = BettingEngine.settleDemoTicket(parsed.data.ticketId, "void", "Cash Out antecipado");
  if (!res.ok) {
    return NextResponse.json({ error: res.message }, { status: 400 });
  }
  const demoWallet = WalletEngine.getOrCreateDemoWallet(res.ticket.userId);
  return NextResponse.json({ cashoutCents: res.ticket.stakeCents, demoWallet });
}
