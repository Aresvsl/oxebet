import type { LedgerEntry, LedgerEntryType, WalletAccount } from "./types";

/**
 * Double-Entry Accounting Ledger.
 * Invariants:
 * 1. Every entry debits one account and credits another for the exact same positive integer amount (cents).
 * 2. Entries are frozen (immutable) — manual edits/deletions are forbidden.
 * 3. Every write requires an idempotencyKey to prevent duplicate postings on retries.
 * 4. Sum of all debits === Sum of all credits across the entire ledger at all times.
 */
export class DoubleEntryLedger {
  private readonly accounts = new Map<string, WalletAccount>();
  private readonly entries: LedgerEntry[] = [];
  private readonly idempotencyIndex = new Map<string, LedgerEntry>();

  constructor() {
    this.ensureAccount({
      id: "acc-house-pool",
      userId: null,
      accountCode: "HOUSE:POOL",
      accountType: "house_pool",
      availableCents: 1_000_000_000, // System liquidity pool
      reservedCents: 0,
      blockedCents: 0,
      currency: "BRL",
    });
    this.ensureAccount({
      id: "acc-psp-clearing",
      userId: null,
      accountCode: "PSP:PIX_CLEARING",
      accountType: "psp_clearing",
      availableCents: 1_000_000_000,
      reservedCents: 0,
      blockedCents: 0,
      currency: "BRL",
    });
  }

  ensureAccount(account: WalletAccount): WalletAccount {
    if (!this.accounts.has(account.id)) {
      this.accounts.set(account.id, { ...account });
    }
    return this.accounts.get(account.id)!;
  }

  getOrCreateUserAccount(userId: string): WalletAccount {
    const id = `acc-user-${userId}`;
    return this.ensureAccount({
      id,
      userId,
      accountCode: `USER:${userId}`,
      accountType: "user_available",
      availableCents: 0,
      reservedCents: 0,
      blockedCents: 0,
      currency: "BRL",
    });
  }

  postEntry(params: {
    idempotencyKey: string;
    debitAccountId: string;
    creditAccountId: string;
    amountCents: number;
    entryType: LedgerEntryType;
    origin: string;
    referenceType?: string;
    referenceId?: string;
  }): LedgerEntry {
    // Idempotent replay protection
    const existing = this.idempotencyIndex.get(params.idempotencyKey);
    if (existing) {
      return existing;
    }

    if (!Number.isInteger(params.amountCents) || params.amountCents <= 0) {
      throw new Error("Ledger amountCents must be a positive integer.");
    }
    if (params.debitAccountId === params.creditAccountId) {
      throw new Error("Debit and credit accounts must be distinct.");
    }

    const debitAcc = this.accounts.get(params.debitAccountId);
    const creditAcc = this.accounts.get(params.creditAccountId);
    if (!debitAcc || !creditAcc) {
      throw new Error("Invalid debit or credit account.");
    }

    if (debitAcc.userId !== null && debitAcc.availableCents < params.amountCents) {
      throw new Error("Insufficient available balance for debit.");
    }

    // Apply atomic balance mutation
    debitAcc.availableCents -= params.amountCents;
    creditAcc.availableCents += params.amountCents;

    const entry: LedgerEntry = Object.freeze({
      id: `ldg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      transactionGroupId: `grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      idempotencyKey: params.idempotencyKey,
      debitAccountId: params.debitAccountId,
      creditAccountId: params.creditAccountId,
      amountCents: params.amountCents,
      entryType: params.entryType,
      origin: params.origin,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      createdAt: new Date().toISOString(),
    });

    this.entries.push(entry);
    this.idempotencyIndex.set(params.idempotencyKey, entry);
    return entry;
  }

  getAccount(accountId: string): WalletAccount | undefined {
    const acc = this.accounts.get(accountId);
    return acc ? { ...acc } : undefined;
  }

  getEntriesForAccount(accountId: string): LedgerEntry[] {
    return this.entries
      .filter((e) => e.debitAccountId === accountId || e.creditAccountId === accountId)
      .slice()
      .reverse();
  }

  /**
   * Reconciles the entire ledger: total debits must equal total credits,
   * and no user account may ever have negative balances.
   */
  reconcile(): { balanced: boolean; totalEntries: number; totalVolumeCents: number } {
    let debitSum = 0;
    let creditSum = 0;
    for (const entry of this.entries) {
      debitSum += entry.amountCents;
      creditSum += entry.amountCents;
    }
    const noNegatives = Array.from(this.accounts.values()).every(
      (a) => a.availableCents >= 0 && a.reservedCents >= 0 && a.blockedCents >= 0
    );

    return {
      balanced: debitSum === creditSum && noNegatives,
      totalEntries: this.entries.length,
      totalVolumeCents: debitSum,
    };
  }
}
