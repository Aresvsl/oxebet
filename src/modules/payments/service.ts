import { assertRealPaymentAllowed } from "@/config/feature-flags";
import { recordAuditLog } from "@/lib/security/audit";
import type { PaymentGatewayAdapter } from "./adapters/base.adapter";
import { PixSandboxAdapter } from "./adapters/pix-sandbox.adapter";
import type { PixDepositInput, PixWithdrawalInput } from "./types";

export class PaymentService {
  private readonly adapter: PaymentGatewayAdapter;

  constructor(adapter?: PaymentGatewayAdapter) {
    this.adapter = adapter ?? new PixSandboxAdapter();
  }

  async initiateDeposit(input: PixDepositInput) {
    const gate = assertRealPaymentAllowed("deposit");
    if (!gate.allowed) {
      await recordAuditLog({
        actorId: input.userId,
        action: "payment.deposit_blocked",
        entityType: "payment_request",
        details: { amountCents: input.amountCents, reason: gate.reason },
      });
      return { ok: false as const, code: "REAL_DEPOSITS_DISABLED", message: gate.reason! };
    }

    const result = await this.adapter.createPixDeposit(input);
    return { ok: true as const, data: result };
  }

  async initiateWithdrawal(input: PixWithdrawalInput) {
    const gate = assertRealPaymentAllowed("withdrawal");
    if (!gate.allowed) {
      await recordAuditLog({
        actorId: input.userId,
        action: "payment.withdrawal_blocked",
        entityType: "withdrawal_request",
        details: { amountCents: input.amountCents, reason: gate.reason },
      });
      return { ok: false as const, code: "REAL_WITHDRAWALS_DISABLED", message: gate.reason! };
    }

    const result = await this.adapter.requestPixWithdrawal(input);
    return { ok: true as const, data: result };
  }

  verifyWebhook(rawBody: string, signature: string): boolean {
    return this.adapter.verifyWebhookSignature(rawBody, signature);
  }
}
