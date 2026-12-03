import { NextResponse } from "next/server";
import { OxebetAutoEngine } from "@/modules/auto-engine/service";
import { getVerifiedActor, hasRequiredRole } from "@/lib/security/rbac";

export async function POST() {
  const actor = await getVerifiedActor();
  if (!actor || !hasRequiredRole(actor.roles, ["superadmin", "admin", "operator"])) {
    return NextResponse.json({ error: "Acesso administrativo não autorizado." }, { status: 403 });
  }

  const result = await OxebetAutoEngine.runCycle(actor.userId);
  return NextResponse.json(result);
}
