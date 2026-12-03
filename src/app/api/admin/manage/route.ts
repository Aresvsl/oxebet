import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedActor, hasRequiredRole } from "@/lib/security/rbac";
import { OddsEngine } from "@/modules/odds-engine/service";
import { OxebetAutoEngine } from "@/modules/auto-engine/service";
import { recordAuditLog } from "@/lib/security/audit";

export interface AdminBannerItem {
  id: string;
  title: string;
  subtitle: string;
  isActive: boolean;
  createdAt: string;
}

export interface AdminNewsItem {
  id: string;
  title: string;
  sportSlug: string;
  isPublished: boolean;
  createdAt: string;
}

const bannersStore: AdminBannerItem[] = [
  {
    id: "bnr-1",
    title: "Brasileirão Série A • Rodada ao Vivo",
    subtitle: "Acompanhe cotações e estatísticas em tempo real",
    isActive: true,
    createdAt: new Date().toISOString(),
  },
];

const newsStore: AdminNewsItem[] = [
  {
    id: "nws-1",
    title: "Clássico nacional movimenta a rodada com alta intensidade ofensiva",
    sportSlug: "futebol",
    isPublished: true,
    createdAt: new Date().toISOString(),
  },
];

export function getAdminContentStores() {
  return { banners: [...bannersStore], news: [...newsStore] };
}

const manageSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("toggle_market"),
    marketId: z.string().min(1),
    suspend: z.boolean(),
    reason: z.string().max(160).optional(),
  }),
  z.object({
    action: z.literal("update_auto_job"),
    jobName: z.string().min(1),
    intervalSeconds: z.number().int().min(30).max(86400),
    enabled: z.boolean(),
  }),
  z.object({
    action: z.literal("create_banner"),
    title: z.string().min(3).max(120),
    subtitle: z.string().min(3).max(200),
  }),
  z.object({
    action: z.literal("toggle_banner"),
    id: z.string().min(1),
  }),
  z.object({
    action: z.literal("create_news"),
    title: z.string().min(3).max(140),
    sportSlug: z.string().min(2).max(40),
  }),
]);

export async function POST(req: NextRequest) {
  const actor = await getVerifiedActor();
  if (!actor || !hasRequiredRole(actor.roles, ["superadmin", "admin", "operator"])) {
    return NextResponse.json({ error: "Acesso administrativo não autorizado." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = manageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
  }

  const data = parsed.data;
  if (data.action === "toggle_market") {
    const res = data.suspend
      ? OddsEngine.suspendMarket(data.marketId, data.reason ?? "Suspensão administrativa")
      : OddsEngine.reopenMarket(data.marketId);

    await recordAuditLog({
      actorId: actor.userId,
      action: data.suspend ? "admin.market_suspended" : "admin.market_reopened",
      entityType: "market",
      entityId: data.marketId,
    });
    return NextResponse.json({ marketOverride: res });
  }

  if (data.action === "update_auto_job") {
    const updated = OxebetAutoEngine.updateJobConfig(data.jobName, {
      intervalSeconds: data.intervalSeconds,
      enabled: data.enabled,
    });
    if (!updated) {
      return NextResponse.json({ error: "Job não encontrado." }, { status: 404 });
    }
    await recordAuditLog({
      actorId: actor.userId,
      action: "admin.auto_job_updated",
      entityType: "sync_job",
      entityId: data.jobName,
      details: { intervalSeconds: data.intervalSeconds, enabled: data.enabled },
    });
    return NextResponse.json({ job: updated });
  }

  if (data.action === "create_banner") {
    const item: AdminBannerItem = {
      id: `bnr-${Date.now()}`,
      title: data.title,
      subtitle: data.subtitle,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    bannersStore.unshift(item);
    return NextResponse.json({ banner: item }, { status: 201 });
  }

  if (data.action === "toggle_banner") {
    const found = bannersStore.find((b) => b.id === data.id);
    if (!found) return NextResponse.json({ error: "Banner não encontrado." }, { status: 404 });
    found.isActive = !found.isActive;
    return NextResponse.json({ banner: found });
  }

  if (data.action === "create_news") {
    const item: AdminNewsItem = {
      id: `nws-${Date.now()}`,
      title: data.title,
      sportSlug: data.sportSlug,
      isPublished: true,
      createdAt: new Date().toISOString(),
    };
    newsStore.unshift(item);
    return NextResponse.json({ news: item }, { status: 201 });
  }

  return NextResponse.json({ error: "Ação não suportada." }, { status: 400 });
}
