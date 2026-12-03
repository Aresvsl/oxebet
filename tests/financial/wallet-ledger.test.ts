import { describe, it, expect } from "vitest";
import { WalletEngine } from "@/modules/wallet-engine/service";

describe("Double-Entry Ledger & Financial Invariants", () => {
  it("maintains double-entry balance and rejects negative user balances", () => {
    const ledger = WalletEngine.getLedgerInstanceForTesting();
    const userAcc = ledger.getOrCreateUserAccount("user-fin-1");

    // Deposit R$ 100,00 (10000 cents)
    const dep = ledger.postEntry({
      idempotencyKey: "dep-1",
      debitAccountId: "acc-psp-clearing",
      creditAccountId: userAcc.id,
      amountCents: 10_000,
      entryType: "deposit",
      origin: "pix_test",
    });

    expect(Object.isFrozen(dep)).toBe(true);
    expect(ledger.getAccount(userAcc.id)?.availableCents).toBe(10_000);

    // Attempt overdraft of R$ 150,00 -> must throw
    expect(() =>
      ledger.postEntry({
        idempotencyKey: "wd-overdraft",
        debitAccountId: userAcc.id,
        creditAccountId: "acc-psp-clearing",
        amountCents: 15_000,
        entryType: "withdrawal",
        origin: "pix_test",
      })
    ).toThrow();

    expect(ledger.reconcile().balanced).toBe(true);
  });

  it("enforces idempotency on duplicate requests and concurrent retries", async () => {
    const ledger = WalletEngine.getLedgerInstanceForTesting();
    const userAcc = ledger.getOrCreateUserAccount("user-idem-1");

    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        Promise.resolve(
          ledger.postEntry({
            idempotencyKey: "concurrent-dep-key-1",
            debitAccountId: "acc-psp-clearing",
            creditAccountId: userAcc.id,
            amountCents: 5_000,
            entryType: "deposit",
            origin: "concurrency_test",
          })
        )
      )
    );

    const uniqueIds = new Set(results.map((r) => r.id));
    expect(uniqueIds.size).toBe(1);
    expect(ledger.getAccount(userAcc.id)?.availableCents).toBe(5_000);
    expect(ledger.reconcile().totalEntries).toBe(1);
  });

  it("completely isolates demo wallet from real financial ledger", () => {
    const demo = WalletEngine.getOrCreateDemoWallet("user-iso-1");
    const real = WalletEngine.getRealWalletSnapshot("user-iso-1");
    expect(demo.currency).toBe("BRL_DEMO");
    expect(demo.balanceCents).toBe(100_000);
    expect(real.account.currency).toBe("BRL");
    expect(real.account.availableCents).toBe(0);
  });
});
