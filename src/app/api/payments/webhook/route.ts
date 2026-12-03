import { NextRequest, NextResponse } from "next/server";
import { PaymentService } from "@/modules/payments/service";
import { recordAuditLog } from "@/lib/security/audit";

export async function POST(req: NextRequest) {
  const signature = req.headers.get("x-oxebet-signature") ?? "";
  const rawBody = await req.text();

  const service = new PaymentService();
  if (!signature || !service.verifyWebhook(rawBody, signature)) {
    await recordAuditLog({
      action: "payment.webhook_invalid_signature",
      entityType: "webhook",
      ipAddress: req.headers.get("x-forwarded-for"),
    });
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });
  }

  await recordAuditLog({
    action: "payment.webhook_received",
    entityType: "webhook",
    details: { payloadLength: rawBody.length },
  });

  return NextResponse.json({ received: true });
}
