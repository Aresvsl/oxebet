import { NextRequest, NextResponse } from "next/server";
import { getProductionFlags } from "@/config/feature-flags";
import { SportsEngine } from "@/modules/sports-engine/service";
import { RiskEngine } from "@/modules/risk-engine/service";
import { ComplianceEngine } from "@/modules/compliance-engine/service";
import { OxebetAutoEngine } from "@/modules/auto-engine/service";
import { getRecentAuditLogs } from "@/lib/security/audit";
import { getVerifiedActor, hasRequiredRole } from "@/lib/security/rbac";
import { OddsEngine } from "@/modules/odds-engine/service";
import { getAdminContentStores } from "@/app/api/admin/manage/route";
import { ADMIN_ROLES } from "@/config/constants";

export async function GET(req: NextRequest) {
  const actor = await getVerifiedActor();
  if (
    !actor ||
    !hasRequiredRole(actor.roles, ["superadmin", "admin", "operator", "support", "auditor"])
  ) {
    return NextResponse.json(
      { error: "Acesso administrativo restrito a operadores autorizados." },
      { status: 403 }
    );
  }

  const sportsEngine = new SportsEngine();
  const [{ matches, isDemoData, provider }, providerHealth] = await Promise.all([
    sportsEngine.getMatches(),
    sportsEngine.checkProviderHealth(),
  ]);

  const liveMatches = matches.filter((m) => m.status === "live").length;
  const content = getAdminContentStores();

  return NextResponse.json({
    actor: { userId: actor.userId, email: actor.email, roles: actor.roles },
    flags: getProductionFlags(),
    kpis: {
      totalMatches: matches.length,
      liveMatches,
      isDemoData,
      provider,
      providerHealth,
      systemHealth: providerHealth.ok ? "Operacional" : "Degradado",
    },
    matches: matches.map((m) => ({
      id: m.id,
      title: `${m.homeTeam.name} vs ${m.awayTeam.name}`,
      sportName: m.sportName,
      leagueName: m.leagueName,
      status: m.status,
      markets: m.markets.map((mk) => ({
        id: mk.id,
        name: mk.name,
        status: OddsEngine.getMarketOverride(mk.id)?.status ?? mk.status,
      })),
    })),
    rbacRoles: ADMIN_ROLES,
    content,
    risk: {
      limits: RiskEngine.getLimits(),
      alerts: RiskEngine.getAlerts(),
      exposures: RiskEngine.getEventExposures(),
    },
    compliance: ComplianceEngine.getComplianceReadiness(),
    autoEngine: {
      jobs: OxebetAutoEngine.getJobs(),
    },
    recentAuditLogs: getRecentAuditLogs().slice(0, 25),
    environment: req.nextUrl.searchParams.get("env") ?? process.env.NEXT_PUBLIC_APP_ENV ?? "development",
  });
}
