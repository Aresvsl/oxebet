import { assertRealPaymentAllowed } from "@/config/feature-flags";
import { DoubleEntryLedger } from "./ledger";
import type { DemoTransaction, DemoWallet, LedgerEntry, WalletAccount } from "./types";

const demoWallets = new Map<string, DemoWallet>();
const demoTransactions: DemoTransaction[] = [];
const demoIdempotency = new Map<string, DemoTransaction>();

// Singleton real ledger instance (gated by REAL_MONEY_ENABLED=true)
const realLedger = new DoubleEntryLedger();

export class WalletEngine {
  // ---------------------------------------------------------------------------
  // DEMO WALLET (Completely isolated from real financial ledger)
  // ---------------------------------------------------------------------------
  static getOrCreateDemoWallet(userId: string): DemoWallet {
    if (!demoWallets.has(userId)) {
      const initial: DemoWallet = {
        userId,
        balanceCents: 100_000, // R$ 1.000,00 fictícios para simulação
        reservedCents: 0,
        currency: "BRL_DEMO",
        updatedAt: new Date().toISOString(),
      };
      demoWallets.set(userId, initial);
    }
    return { ...demoWallets.get(userId)! };
  }

  static debitDemoWallet(params: {
    userId: string;
    amountCents: number;
    idempotencyKey: string;
    txType: DemoTransaction["txType"];
    referenceId?: string;
  }): { ok: true; wallet: DemoWallet; tx: DemoTransaction } | { ok: false; message: string } {
    const existing = demoIdempotency.get(params.idempotencyKey);
    if (existing) {
      return {
        ok: true,
        wallet: this.getOrCreateDemoWallet(params.userId),
        tx: existing,
      };
    }

    if (!Number.isInteger(params.amountCents) || params.amountCents <= 0) {
      return { ok: false, message: "Valor inválido." };
    }

    const wallet = this.getOrCreateDemoWallet(params.userId);
    if (wallet.balanceCents < params.amountCents) {
      return { ok: false, message: "Saldo demonstrativo insuficiente." };
    }

    wallet.balanceCents -= params.amountCents;
    wallet.updatedAt = new Date().toISOString();
    demoWallets.set(params.userId, wallet);

    const tx: DemoTransaction = {
      id: `dtx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: params.userId,
      idempotencyKey: params.idempotencyKey,
      txType: params.txType,
      amountCents: params.amountCents,
      balanceAfterCents: wallet.balanceCents,
      referenceId: params.referenceId,
      createdAt: new Date().toISOString(),
    };
    demoTransactions.unshift(tx);
    demoIdempotency.set(params.idempotencyKey, tx);

    return { ok: true, wallet: { ...wallet }, tx };
  }

  static creditDemoWallet(params: {
    userId: string;
    amountCents: number;
    idempotencyKey: string;
    txType: DemoTransaction["txType"];
    referenceId?: string;
  }): { ok: true; wallet: DemoWallet; tx: DemoTransaction } {
    const existing = demoIdempotency.get(params.idempotencyKey);
    if (existing) {
      return {
        ok: true,
        wallet: this.getOrCreateDemoWallet(params.userId),
        tx: existing,
      };
    }

    const wallet = this.getOrCreateDemoWallet(params.userId);
    wallet.balanceCents += params.amountCents;
    wallet.updatedAt = new Date().toISOString();
    demoWallets.set(params.userId, wallet);

    const tx: DemoTransaction = {
      id: `dtx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: params.userId,
      idempotencyKey: params.idempotencyKey,
      txType: params.txType,
      amountCents: params.amountCents,
      balanceAfterCents: wallet.balanceCents,
      referenceId: params.referenceId,
      createdAt: new Date().toISOString(),
    };
    demoTransactions.unshift(tx);
    demoIdempotency.set(params.idempotencyKey, tx);

    return { ok: true, wallet: { ...wallet }, tx };
  }

  static getDemoTransactions(userId: string): DemoTransaction[] {
    return demoTransactions.filter((t) => t.userId === userId);
  }

  // ---------------------------------------------------------------------------
  // REAL FINANCIAL WALLET & LEDGER (Blocked until REAL_MONEY_ENABLED=true)
  // ---------------------------------------------------------------------------
  static getRealWalletSnapshot(userId: string): {
    account: WalletAccount;
    entries: LedgerEntry[];
    reconciliation: ReturnType<DoubleEntryLedger["reconcile"]>;
  } {
    const account = realLedger.getOrCreateUserAccount(userId);
    return {
      account,
      entries: realLedger.getEntriesForAccount(account.id),
      reconciliation: realLedger.reconcile(),
    };
  }

  static postRealDeposit(params: {
    userId: string;
    amountCents: number;
    idempotencyKey: string;
    origin: string;
  }) {
    const gate = assertRealPaymentAllowed("deposit");
    if (!gate.allowed) {
      return { ok: false as const, message: gate.reason! };
    }
    const userAcc = realLedger.getOrCreateUserAccount(params.userId);
    const entry = realLedger.postEntry({
      idempotencyKey: params.idempotencyKey,
      debitAccountId: "acc-psp-clearing",
      creditAccountId: userAcc.id,
      amountCents: params.amountCents,
      entryType: "deposit",
      origin: params.origin,
    });
    return { ok: true as const, entry };
  }

  static getLedgerInstanceForTesting(): DoubleEntryLedger {
    return new DoubleEntryLedger();
  }
}
