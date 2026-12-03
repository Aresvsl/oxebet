import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { BettingEngine } from "@/modules/betting-engine/service";
import { WalletEngine } from "@/modules/wallet-engine/service";
import { RiskEngine } from "@/modules/risk-engine/service";
import { ComplianceEngine } from "@/modules/compliance-engine/service";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getVerifiedActor } from "@/lib/security/rbac";
import {
  calculateCombinedOdds,
  calculatePotentialReturnCents,
  validateBetTicket,
} from "@/modules/betting-engine/validator";
import { SportsEngine } from "@/modules/sports-engine/service";
import type { MatchDTO } from "@/modules/sports-engine/types";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { assertRealBettingAllowed } from "@/config/feature-flags";
import { recordAuditLog } from "@/lib/security/audit";

const placeBetSchema = z.object({
  idempotencyKey: z.string().min(8).max(128),
  mode: z.enum(["demo", "real"]).default("demo"),
  ticketType: z.enum(["single", "multiple", "system", "bet_builder"]),
  stakeCents: z.number().int().min(100).max(500_000),
  acceptOddsChange: z.boolean().optional(),
  selections: z
    .array(
      z.object({
        matchId: z.string().min(1),
        marketId: z.string().min(1),
        selectionId: z.string().min(1),
        matchTitle: z.string().min(1),
        marketName: z.string().min(1),
        selectionLabel: z.string().min(1),
        expectedOdds: z.number().min(1.01),
        marketVersion: z.number().int().min(1).default(1),
      })
    )
    .min(1)
    .max(15),
});

export async function GET(req: NextRequest) {
  const actor = await getVerifiedActor();
  const admin = createSupabaseAdminClient();

  if (actor && admin) {
    const { data: rows } = await admin
      .from("demo_tickets")
      .select("*")
      .eq("user_id", actor.userId)
      .order("created_at", { ascending: false })
      .limit(30);

    const tickets = (rows ?? []).map((r) => ({
      id: r.id,
      userId: r.user_id,
      idempotencyKey: r.idempotency_key,
      mode: "demo" as const,
      ticketType: r.ticket_type,
      stakeCents: r.stake_cents,
      totalOdds: Number(r.total_odds),
      potentialReturnCents: r.potential_return_cents,
      status: r.status,
      selections: Array.isArray(r.selections_json) ? r.selections_json : [],
      createdAt: r.created_at,
      settledAt: r.settled_at,
    }));

    return NextResponse.json({ tickets });
  }

  const userId = actor?.userId ?? req.nextUrl.searchParams.get("demoUserId") ?? "guest-demo";
  const tickets = BettingEngine.getUserDemoTickets(userId);
  return NextResponse.json({ tickets });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`bets:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Limite de requisições excedido." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = placeBetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados do bilhete inválidos.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  if (parsed.data.mode === "real") {
    const gate = assertRealBettingAllowed();
    if (!gate.allowed) {
      return NextResponse.json(
        { error: gate.reason, code: "REAL_BETTING_BLOCKED" },
        { status: 403 }
      );
    }
  }

  const actor = await getVerifiedActor();
  const userId = actor?.userId ?? "guest-demo";

  if (ComplianceEngine.isUserSelfExcluded(userId)) {
    return NextResponse.json(
      { error: "Conta em período de autoexclusão (Jogo Responsável)." },
      { status: 403 }
    );
  }

  const combinedOdds = calculateCombinedOdds(
    parsed.data.selections.map((s) => s.expectedOdds)
  );
  const potentialReturnCents = calculatePotentialReturnCents(
    parsed.data.stakeCents,
    combinedOdds
  );

  for (const sel of parsed.data.selections) {
    const riskCheck = RiskEngine.evaluateExposure({
      matchId: sel.matchId,
      marketId: sel.marketId,
      stakeCents: parsed.data.stakeCents,
      potentialReturnCents,
      actorId: userId,
    });
    if (!riskCheck.allowed) {
      return NextResponse.json(
        { error: riskCheck.reason ?? "Bloqueado pelo motor de risco." },
        { status: 409 }
      );
    }
  }

  const admin = createSupabaseAdminClient();
  if (actor && admin) {
    // 1. Idempotency check in PostgreSQL
    const { data: existingTicket } = await admin
      .from("demo_tickets")
      .select("*")
      .eq("idempotency_key", parsed.data.idempotencyKey)
      .maybeSingle();

    if (existingTicket) {
      const { data: w } = await admin
        .from("demo_wallets")
        .select("*")
        .eq("user_id", actor.userId)
        .maybeSingle();

      return NextResponse.json({
        ticket: {
          id: existingTicket.id,
          userId: existingTicket.user_id,
          idempotencyKey: existingTicket.idempotency_key,
          mode: "demo",
          ticketType: existingTicket.ticket_type,
          stakeCents: existingTicket.stake_cents,
          totalOdds: Number(existingTicket.total_odds),
          potentialReturnCents: existingTicket.potential_return_cents,
          status: existingTicket.status,
          selections: existingTicket.selections_json ?? [],
          createdAt: existingTicket.created_at,
        },
        demoWallet: w
          ? {
              userId: actor.userId,
              balanceCents: w.balance_cents,
              reservedCents: w.reserved_cents,
              currency: "BRL_DEMO",
              updatedAt: w.updated_at,
            }
          : WalletEngine.getOrCreateDemoWallet(actor.userId),
      });
    }

    // 2. Validate against live matches
    const sportsEngine = new SportsEngine();
    const { matches } = await sportsEngine.getMatches();
    const matchesMap = new Map<string, MatchDTO>(matches.map((m) => [m.id, m]));

    const validation = validateBetTicket(
      {
        userId: actor.userId,
        idempotencyKey: parsed.data.idempotencyKey,
        ticketType: parsed.data.ticketType,
        stakeCents: parsed.data.stakeCents,
        acceptOddsChange: parsed.data.acceptOddsChange,
        selections: parsed.data.selections,
      },
      matchesMap
    );

    if (!validation.valid || !validation.resolvedOdds) {
      return NextResponse.json(
        { error: validation.message ?? "Bilhete inválido.", code: validation.errorCode },
        { status: 400 }
      );
    }

    const totalOdds = calculateCombinedOdds(validation.resolvedOdds);
    const resolvedReturnCents = calculatePotentialReturnCents(parsed.data.stakeCents, totalOdds);

    // 3. Ensure wallet & check balance
    let { data: wallet } = await admin
      .from("demo_wallets")
      .select("*")
      .eq("user_id", actor.userId)
      .maybeSingle();

    if (!wallet) {
      const { data: created } = await admin
        .from("demo_wallets")
        .insert({ user_id: actor.userId, balance_cents: 100_000, reserved_cents: 0 })
        .select("*")
        .single();
      wallet = created;
    }

    if (!wallet || wallet.balance_cents < parsed.data.stakeCents) {
      return NextResponse.json(
        { error: "Saldo insuficiente para registrar este bilhete.", code: "INSUFFICIENT_BALANCE" },
        { status: 400 }
      );
    }

    const newBalance = wallet.balance_cents - parsed.data.stakeCents;
    await admin
      .from("demo_wallets")
      .update({ balance_cents: newBalance })
      .eq("id", wallet.id);

    const selectionsSnapshot = parsed.data.selections.map((s, idx) => ({
      ...s,
      oddsAtPlacement: validation.resolvedOdds![idx],
      status: "pending",
    }));

    const { data: insertedTicket, error: insertErr } = await admin
      .from("demo_tickets")
      .insert({
        user_id: actor.userId,
        idempotency_key: parsed.data.idempotencyKey,
        ticket_type:
          parsed.data.ticketType === "system" || parsed.data.ticketType === "bet_builder"
            ? "multiple"
            : parsed.data.ticketType,
        stake_cents: parsed.data.stakeCents,
        total_odds: totalOdds,
        potential_return_cents: resolvedReturnCents,
        status: "pending",
        selections_json: selectionsSnapshot,
      })
      .select("*")
      .single();

    if (insertErr || !insertedTicket) {
      return NextResponse.json(
        { error: insertErr?.message ?? "Erro ao persistir bilhete." },
        { status: 500 }
      );
    }

    await admin.from("demo_transactions").insert({
      demo_wallet_id: wallet.id,
      user_id: actor.userId,
      idempotency_key: `stake:${parsed.data.idempotencyKey}`,
      tx_type: "bet_stake",
      amount_cents: parsed.data.stakeCents,
      balance_after_cents: newBalance,
      reference_id: insertedTicket.id,
    });

    await recordAuditLog({
      actorId: actor.userId,
      action: "demo_bet.placed_db",
      entityType: "bet_ticket",
      entityId: insertedTicket.id,
      details: { stakeCents: parsed.data.stakeCents, totalOdds },
    });

    return NextResponse.json(
      {
        ticket: {
          id: insertedTicket.id,
          userId: insertedTicket.user_id,
          idempotencyKey: insertedTicket.idempotency_key,
          mode: "demo",
          ticketType: insertedTicket.ticket_type,
          stakeCents: insertedTicket.stake_cents,
          totalOdds: Number(insertedTicket.total_odds),
          potentialReturnCents: insertedTicket.potential_return_cents,
          status: insertedTicket.status,
          selections: selectionsSnapshot,
          createdAt: insertedTicket.created_at,
        },
        demoWallet: {
          userId: actor.userId,
          balanceCents: newBalance,
          reservedCents: wallet.reserved_cents,
          currency: "BRL_DEMO",
          updatedAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  }

  // Fallback for unauthenticated guests
  const result = await BettingEngine.placeBet(
    {
      userId,
      idempotencyKey: parsed.data.idempotencyKey,
      ticketType: parsed.data.ticketType,
      stakeCents: parsed.data.stakeCents,
      acceptOddsChange: parsed.data.acceptOddsChange,
      selections: parsed.data.selections,
    },
    parsed.data.mode
  );

  if (!result.ok) {
    const status = result.code === "REAL_BETTING_BLOCKED" ? 403 : 400;
    return NextResponse.json({ error: result.message, code: result.code }, { status });
  }

  const demoWallet = WalletEngine.getOrCreateDemoWallet(userId);
  return NextResponse.json({ ticket: result.ticket, demoWallet }, { status: 201 });
}
