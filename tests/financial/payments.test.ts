import { describe, it, expect } from "vitest";
import crypto from "crypto";
import { PaymentService } from "@/modules/payments/service";

describe("Payments & PIX Adapter Security", () => {
  it("blocks real PIX deposits and withdrawals when flags are disabled", async () => {
    const service = new PaymentService();
    const dep = await service.initiateDeposit({
      userId: "u1",
      amountCents: 5000,
      idempotencyKey: "pix-dep-test-1",
    });
    expect(dep.ok).toBe(false);
    if (!dep.ok) expect(dep.code).toBe("REAL_DEPOSITS_DISABLED");

    const wd = await service.initiateWithdrawal({
      userId: "u1",
      amountCents: 5000,
      pixKeyType: "cpf",
      pixKey: "000.000.000-00",
      idempotencyKey: "pix-wd-test-1",
    });
    expect(wd.ok).toBe(false);
    if (!wd.ok) expect(wd.code).toBe("REAL_WITHDRAWALS_DISABLED");
  });

  it("verifies HMAC-SHA256 webhook signatures", () => {
    const service = new PaymentService();
    const payload = JSON.stringify({ event: "pix.confirmed", txId: "123" });
    const secret = process.env.PIX_WEBHOOK_SECRET || "oxebet-sandbox-secret";
    const validSig = crypto.createHmac("sha256", secret).update(payload).digest("hex");

    expect(service.verifyWebhook(payload, validSig)).toBe(true);
    expect(service.verifyWebhook(payload, "invalid-signature")).toBe(false);
  });
});
