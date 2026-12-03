import crypto from "crypto";
import type { PaymentGatewayAdapter } from "./base.adapter";
import type { PixDepositInput, PixDepositResponse, PixWithdrawalInput } from "../types";

export class PixSandboxAdapter implements PaymentGatewayAdapter {
  readonly providerKey = "pix_sandbox";
  readonly isSandbox = true;

  async createPixDeposit(input: PixDepositInput): Promise<PixDepositResponse> {
    const txId = `sandbox-pix-${Date.now()}`;
    return {
      id: txId,
      provider: this.providerKey,
      providerTxId: txId,
      amountCents: input.amountCents,
      status: "pending",
      qrCodePayload: `00020126360014br.gov.bcb.pix0114OXEBET-SANDBOX5204000053039865802BR5906OXEBET6009SAO PAULO62070503***6304ABCD`,
      expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
    };
  }

  async requestPixWithdrawal(input: PixWithdrawalInput) {
    return {
      payoutId: `sandbox-payout-${input.idempotencyKey.slice(0, 12)}`,
      status: "pending_review",
    };
  }

  verifyWebhookSignature(payload: string, signature: string): boolean {
    const secret = process.env.PIX_WEBHOOK_SECRET;
    if (!secret && process.env.NODE_ENV === "production") {
      return false;
    }
    const effectiveSecret = secret || "oxebet-sandbox-secret";
    const expected = crypto.createHmac("sha256", effectiveSecret).update(payload).digest("hex");
    if (signature.length !== expected.length) return false;
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  }
}
