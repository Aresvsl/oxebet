import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ComplianceEngine } from "@/modules/compliance-engine/service";
import { getVerifiedActor } from "@/lib/security/rbac";

const rgSchema = z.object({
  dailyDepositLimitCents: z.number().int().min(1000).max(10_000_000).optional(),
  dailyStakeLimitCents: z.number().int().min(1000).max(5_000_000).optional(),
  sessionTimeoutMinutes: z.number().int().min(15).max(480).optional(),
  selfExcludeDays: z.number().int().min(1).max(365).optional(),
});

export async function GET() {
  const actor = await getVerifiedActor();
  const userId = actor?.userId ?? "guest-demo";
  return NextResponse.json({
    settings: ComplianceEngine.getResponsibleGambling(userId),
    readiness: ComplianceEngine.getComplianceReadiness(),
  });
}

export async function PUT(req: NextRequest) {
  const actor = await getVerifiedActor();
  const userId = actor?.userId ?? "guest-demo";

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = rgSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
  }

  const selfExcludedUntil = parsed.data.selfExcludeDays
    ? new Date(Date.now() + parsed.data.selfExcludeDays * 86_400_000).toISOString()
    : undefined;

  const updated = await ComplianceEngine.updateResponsibleGambling(userId, {
    dailyDepositLimitCents: parsed.data.dailyDepositLimitCents,
    dailyStakeLimitCents: parsed.data.dailyStakeLimitCents,
    sessionTimeoutMinutes: parsed.data.sessionTimeoutMinutes,
    ...(selfExcludedUntil ? { selfExcludedUntil } : {}),
  });

  return NextResponse.json({ settings: updated });
}
