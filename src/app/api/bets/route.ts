import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { BettingEngine } from "@/modules/betting-engine/service";
import { WalletEngine } from "@/modules/wallet-engine/service";
import { RiskEngine } from "@/modules/risk-engine/service";
import { ComplianceEngine } from "@/modules/compliance-engine/service";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getVerifiedActor } from "@/lib/security/rbac";
import { calculateCombinedOdds, calculatePotentialReturnCents } from "@/modules/betting-engine/validator";

const placeBetSchema = z.object({
  idempotencyKey: z.string().min(8).max(128),
  mode: z.enum(["demo", "real"]).default("demo"),
  ticketType: z.enum(["single", "multiple"]),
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

  // Risk Engine check on each selection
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
