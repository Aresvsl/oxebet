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
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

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
  const admin = createSupabaseAdminClient();

  let users: Array<{
    id: string;
    fullName: string;
    kycStatus: string;
    accountStatus: string;
    roles: string[];
    createdAt: string;
  }> = [];
  let tickets: Array<{
    id: string;
    userId: string;
    ticketType: string;
    stakeCents: number;
    totalOdds: number;
    potentialReturnCents: number;
    status: string;
    createdAt: string;
  }> = [];
  let integrations: Array<{
    providerKey: string;
    displayName: string;
    category: string;
    status: string;
  }> = [];
  let dbAuditLogs: Array<{ action: string; entityType: string; createdAt: string }> = [];
  let totalStakedCents = 0;
  let totalWalletBalanceCents = 0;
  const walletBalanceMap = new Map<string, number>();

  if (admin) {
    const [profilesRes, rolesRes, ticketsRes, walletsRes, integrationsRes, auditRes] = await Promise.all([
      admin.from("profiles").select("id, full_name, phone, kyc_status, account_status, created_at").order("created_at", { ascending: false }).limit(50),
      admin.from("user_roles").select("user_id, role"),
      admin.from("demo_tickets").select("id, user_id, ticket_type, stake_cents, total_odds, potential_return_cents, status, created_at").order("created_at", { ascending: false }).limit(50),
      admin.from("demo_wallets").select("user_id, balance_cents"),
      admin.from("api_integrations").select("provider_key, display_name, category, status"),
      admin.from("audit_logs").select("action, entity_type, created_at").order("created_at", { ascending: false }).limit(30),
    ]);

    for (const w of walletsRes.data ?? []) {
      totalWalletBalanceCents += w.balance_cents ?? 0;
      walletBalanceMap.set(w.user_id, w.balance_cents ?? 0);
    }

    const rolesMap = new Map<string, string[]>();
    for (const r of rolesRes.data ?? []) {
      const list = rolesMap.get(r.user_id) ?? [];
      list.push(r.role);
      rolesMap.set(r.user_id, list);
    }

    users = (profilesRes.data ?? []).map((p) => ({
      id: p.id,
      fullName: p.full_name || "Usuário",
      kycStatus: p.kyc_status,
      accountStatus: p.account_status,
      roles: rolesMap.get(p.id) ?? ["user"],
      balanceCents: walletBalanceMap.get(p.id) ?? 0,
      createdAt: p.created_at,
    }));

    tickets = (ticketsRes.data ?? []).map((t) => {
      totalStakedCents += t.stake_cents ?? 0;
      return {
        id: t.id,
        userId: t.user_id,
        ticketType: t.ticket_type,
        stakeCents: t.stake_cents,
        totalOdds: Number(t.total_odds),
        potentialReturnCents: t.potential_return_cents,
        status: t.status,
        createdAt: t.created_at,
      };
    });

    integrations = (integrationsRes.data ?? []).map((i) => ({
      providerKey: i.provider_key,
      displayName: i.display_name,
      category: i.category,
      status: i.provider_key === "the_odds_api" && providerHealth.ok ? "healthy" : i.status,
    }));

    dbAuditLogs = (auditRes.data ?? []).map((a) => ({
      action: a.action,
      entityType: a.entity_type,
      createdAt: a.created_at,
    }));
  }

  return NextResponse.json({
    actor: { userId: actor.userId, email: actor.email, roles: actor.roles },
    flags: getProductionFlags(),
    kpis: {
      totalUsers: users.length,
      totalTickets: tickets.length,
      pendingTickets: tickets.filter((t) => t.status === "pending").length,
      totalStakedCents,
      totalWalletBalanceCents,
      totalMatches: matches.length,
      liveMatches,
      isDemoData,
      provider,
      providerHealth,
      systemHealth: providerHealth.ok ? "Operacional" : "Degradado",
    },
    users,
    tickets,
    integrations,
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
    recentAuditLogs: dbAuditLogs.length > 0 ? dbAuditLogs : getRecentAuditLogs().slice(0, 25),
    environment: req.nextUrl.searchParams.get("env") ?? process.env.NEXT_PUBLIC_APP_ENV ?? "development",
  });
}
