export type LedgerEntryType =
  | "deposit"
  | "withdrawal"
  | "bet_reserve"
  | "bet_release"
  | "bet_payout"
  | "chargeback"
  | "refund"
  | "adjustment";

export interface WalletAccount {
  id: string;
  userId: string | null;
  accountCode: string;
  accountType: "user_available" | "user_reserved" | "user_blocked" | "house_pool" | "psp_clearing";
  availableCents: number;
  reservedCents: number;
  blockedCents: number;
  currency: string;
}

export interface LedgerEntry {
  readonly id: string;
  readonly transactionGroupId: string;
  readonly idempotencyKey: string;
  readonly debitAccountId: string;
  readonly creditAccountId: string;
  readonly amountCents: number;
  readonly entryType: LedgerEntryType;
  readonly origin: string;
  readonly referenceType?: string;
  readonly referenceId?: string;
  readonly createdAt: string;
}

export interface DemoWallet {
  userId: string;
  balanceCents: number;
  reservedCents: number;
  currency: "BRL_DEMO";
  updatedAt: string;
}

export interface DemoTransaction {
  id: string;
  userId: string;
  idempotencyKey: string;
  txType: "demo_grant" | "bet_stake" | "bet_payout" | "bet_refund";
  amountCents: number;
  balanceAfterCents: number;
  referenceId?: string;
  createdAt: string;
}
