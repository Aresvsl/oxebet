import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PaymentService } from "@/modules/payments/service";
import { getVerifiedActor } from "@/lib/security/rbac";

const pixSchema = z.object({
  action: z.enum(["deposit", "withdrawal"]),
  amountCents: z.number().int().min(1000).max(5_000_000),
  idempotencyKey: z.string().min(8),
  pixKeyType: z.enum(["cpf", "email", "phone", "evp"]).optional(),
  pixKey: z.string().min(3).optional(),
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

  const parsed = pixSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados de pagamento inválidos." }, { status: 400 });
  }

  const service = new PaymentService();
  if (parsed.data.action === "deposit") {
    const res = await service.initiateDeposit({
      userId,
      amountCents: parsed.data.amountCents,
      idempotencyKey: parsed.data.idempotencyKey,
    });
    if (!res.ok) {
      return NextResponse.json({ error: res.message, code: res.code }, { status: 403 });
    }
    return NextResponse.json(res.data, { status: 201 });
  }

  if (!parsed.data.pixKeyType || !parsed.data.pixKey) {
    return NextResponse.json({ error: "Chave PIX obrigatória para saque." }, { status: 400 });
  }

  const res = await service.initiateWithdrawal({
    userId,
    amountCents: parsed.data.amountCents,
    pixKeyType: parsed.data.pixKeyType,
    pixKey: parsed.data.pixKey,
    idempotencyKey: parsed.data.idempotencyKey,
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.message, code: res.code }, { status: 403 });
  }
  return NextResponse.json(res.data, { status: 201 });
}
