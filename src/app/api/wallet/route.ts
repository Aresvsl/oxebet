import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { WalletEngine } from "@/modules/wallet-engine/service";
import { getVerifiedActor } from "@/lib/security/rbac";
import { getProductionFlags } from "@/config/feature-flags";

export async function GET(req: NextRequest) {
  const actor = await getVerifiedActor();
  const userId = actor?.userId ?? req.nextUrl.searchParams.get("demoUserId") ?? "guest-demo";
  const flags = getProductionFlags();

  const demoWallet = WalletEngine.getOrCreateDemoWallet(userId);
  const demoTransactions = WalletEngine.getDemoTransactions(userId);
  const realSnapshot = WalletEngine.getRealWalletSnapshot(userId);

  return NextResponse.json({
    flags,
    demoWallet,
    demoTransactions,
    realWallet: {
      ...realSnapshot,
      locked: !flags.REAL_MONEY_ENABLED,
    },
  });
}

const resetDemoSchema = z.object({
  action: z.literal("grant_demo_credits"),
  idempotencyKey: z.string().min(8),
});

export async function POST(req: NextRequest) {
  const actor = await getVerifiedActor();
  const userId = actor?.userId ?? "guest-demo";

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = resetDemoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  }

  const result = WalletEngine.creditDemoWallet({
    userId,
    amountCents: 50_000, // +R$ 500,00 fictícios
    idempotencyKey: parsed.data.idempotencyKey,
    txType: "demo_grant",
  });

  return NextResponse.json({
    demoWallet: result.wallet,
    transaction: result.tx,
  });
}
