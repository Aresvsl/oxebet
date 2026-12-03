import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { WalletEngine } from "@/modules/wallet-engine/service";
import { getVerifiedActor } from "@/lib/security/rbac";
import { getProductionFlags } from "@/config/feature-flags";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(req: NextRequest) {
  const actor = await getVerifiedActor();
  const userId = actor?.userId ?? req.nextUrl.searchParams.get("demoUserId") ?? "guest-demo";
  const flags = getProductionFlags();
  const admin = createSupabaseAdminClient();

  if (actor && admin) {
    // Ensure profile & demo_wallet exist in Supabase PostgreSQL
    await admin
      .from("profiles")
      .upsert({ id: actor.userId, full_name: actor.email ?? "Usuário OXEBET" }, { onConflict: "id" });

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

    const { data: txRows } = await admin
      .from("demo_transactions")
      .select("*")
      .eq("user_id", actor.userId)
      .order("created_at", { ascending: false })
      .limit(25);

    const realSnapshot = WalletEngine.getRealWalletSnapshot(userId);

    return NextResponse.json({
      flags,
      demoWallet: {
        userId: actor.userId,
        balanceCents: wallet?.balance_cents ?? 100_000,
        reservedCents: wallet?.reserved_cents ?? 0,
        currency: "BRL_DEMO",
        updatedAt: wallet?.updated_at ?? new Date().toISOString(),
      },
      demoTransactions: (txRows ?? []).map((t) => ({
        id: t.id,
        userId: t.user_id,
        idempotencyKey: t.idempotency_key,
        txType: t.tx_type,
        amountCents: t.amount_cents,
        balanceAfterCents: t.balance_after_cents,
        referenceId: t.reference_id,
        createdAt: t.created_at,
      })),
      realWallet: {
        ...realSnapshot,
        locked: !flags.REAL_MONEY_ENABLED,
      },
    });
  }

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

  const admin = createSupabaseAdminClient();
  if (actor && admin) {
    const { data: existingTx } = await admin
      .from("demo_transactions")
      .select("*")
      .eq("idempotency_key", parsed.data.idempotencyKey)
      .maybeSingle();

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

    if (existingTx) {
      return NextResponse.json({
        demoWallet: {
          userId: actor.userId,
          balanceCents: wallet.balance_cents,
          reservedCents: wallet.reserved_cents,
          currency: "BRL_DEMO",
          updatedAt: wallet.updated_at,
        },
        transaction: existingTx,
      });
    }

    const newBalance = (wallet?.balance_cents ?? 0) + 50_000;
    const { data: updatedWallet } = await admin
      .from("demo_wallets")
      .update({ balance_cents: newBalance })
      .eq("id", wallet.id)
      .select("*")
      .single();

    const { data: tx } = await admin
      .from("demo_transactions")
      .insert({
        demo_wallet_id: wallet.id,
        user_id: actor.userId,
        idempotency_key: parsed.data.idempotencyKey,
        tx_type: "demo_grant",
        amount_cents: 50_000,
        balance_after_cents: newBalance,
      })
      .select("*")
      .single();

    return NextResponse.json({
      demoWallet: {
        userId: actor.userId,
        balanceCents: updatedWallet?.balance_cents ?? newBalance,
        reservedCents: updatedWallet?.reserved_cents ?? 0,
        currency: "BRL_DEMO",
        updatedAt: updatedWallet?.updated_at ?? new Date().toISOString(),
      },
      transaction: tx,
    });
  }

  const result = WalletEngine.creditDemoWallet({
    userId,
    amountCents: 50_000,
    idempotencyKey: parsed.data.idempotencyKey,
    txType: "demo_grant",
  });

  return NextResponse.json({
    demoWallet: result.wallet,
    transaction: result.tx,
  });
}
