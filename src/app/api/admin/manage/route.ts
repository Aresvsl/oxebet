import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedActor, hasRequiredRole } from "@/lib/security/rbac";
import { OddsEngine } from "@/modules/odds-engine/service";
import { OxebetAutoEngine } from "@/modules/auto-engine/service";
import { recordAuditLog } from "@/lib/security/audit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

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
  z.object({
    action: z.literal("update_user_status"),
    userId: z.string().uuid(),
    accountStatus: z.enum(["active", "suspended", "self_excluded"]),
    kycStatus: z.enum(["unverified", "pending", "verified", "rejected"]).optional(),
  }),
  z.object({
    action: z.literal("assign_user_role"),
    userId: z.string().uuid(),
    role: z.enum(["superadmin", "admin", "operator", "support", "auditor", "user"]),
  }),
  z.object({
    action: z.literal("settle_ticket"),
    ticketId: z.string().min(1),
    outcome: z.enum(["won", "lost", "void"]),
  }),
  z.object({
    action: z.literal("update_risk_limits"),
    maxStakeCents: z.number().int().min(1000),
    maxPayoutCents: z.number().int().min(10000),
    maxEventExposureCents: z.number().int().min(50000),
  }),
  z.object({
    action: z.literal("revoke_user_role"),
    userId: z.string().uuid(),
    role: z.enum(["admin", "operator", "support", "auditor"]),
  }),
  z.object({
    action: z.literal("send_crm_notification"),
    targetUserId: z.string().optional(), // empty = broadcast to all profiles
    category: z.enum(["match_alert", "result_alert", "security", "system", "compliance"]),
    title: z.string().min(3).max(120),
    body: z.string().min(3).max(400),
  }),
  z.object({
    action: z.literal("adjust_demo_balance"),
    userId: z.string().uuid(),
    deltaCents: z.number().int().min(-1_000_000).max(1_000_000),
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
  const admin = createSupabaseAdminClient();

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
    if (!updated) return NextResponse.json({ error: "Job não encontrado." }, { status: 404 });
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
    if (admin) {
      await admin.from("banners").insert({ title: data.title, subtitle: data.subtitle, is_active: true });
    }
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
    if (admin) {
      await admin.from("news").insert({
        slug: `news-${Date.now()}`,
        title: data.title,
        summary: data.title,
        content: data.title,
        sport_slug: data.sportSlug,
        is_published: true,
      });
    }
    return NextResponse.json({ news: item }, { status: 201 });
  }

  if (data.action === "update_user_status") {
    if (!hasRequiredRole(actor.roles, ["superadmin", "admin"])) {
      return NextResponse.json({ error: "Requer perfil admin ou superadmin." }, { status: 403 });
    }
    if (!admin) return NextResponse.json({ error: "Supabase não configurado." }, { status: 500 });

    const patch: Record<string, unknown> = { account_status: data.accountStatus };
    if (data.kycStatus) patch.kyc_status = data.kycStatus;

    await admin.from("profiles").update(patch).eq("id", data.userId);
    await recordAuditLog({
      actorId: actor.userId,
      action: "admin.user_status_updated",
      entityType: "profile",
      entityId: data.userId,
      details: patch,
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "assign_user_role") {
    if (!hasRequiredRole(actor.roles, ["superadmin"])) {
      return NextResponse.json({ error: "Apenas superadmin pode alterar papéis." }, { status: 403 });
    }
    if (!admin) return NextResponse.json({ error: "Supabase não configurado." }, { status: 500 });

    await admin.from("user_roles").upsert(
      { user_id: data.userId, role: data.role, granted_by: actor.userId },
      { onConflict: "user_id,role" }
    );
    await recordAuditLog({
      actorId: actor.userId,
      action: "admin.role_assigned",
      entityType: "user_roles",
      entityId: data.userId,
      details: { role: data.role },
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "settle_ticket") {
    if (!admin) return NextResponse.json({ error: "Supabase não configurado." }, { status: 500 });
    const { data: ticket } = await admin
      .from("demo_tickets")
      .select("*")
      .eq("id", data.ticketId)
      .maybeSingle();

    if (!ticket) return NextResponse.json({ error: "Bilhete não encontrado." }, { status: 404 });
    if (ticket.status !== "pending") {
      return NextResponse.json({ error: "Bilhete já liquidado." }, { status: 400 });
    }

    const settledAt = new Date().toISOString();
    await admin
      .from("demo_tickets")
      .update({ status: data.outcome, settled_at: settledAt })
      .eq("id", ticket.id);

    const { data: wallet } = await admin
      .from("demo_wallets")
      .select("*")
      .eq("user_id", ticket.user_id)
      .maybeSingle();

    if (wallet) {
      if (data.outcome === "won") {
        const nextBal = wallet.balance_cents + ticket.potential_return_cents;
        await admin.from("demo_wallets").update({ balance_cents: nextBal }).eq("id", wallet.id);
        await admin.from("demo_transactions").insert({
          demo_wallet_id: wallet.id,
          user_id: ticket.user_id,
          idempotency_key: `admin-payout:${ticket.id}`,
          tx_type: "bet_payout",
          amount_cents: ticket.potential_return_cents,
          balance_after_cents: nextBal,
          reference_id: ticket.id,
        });
      } else if (data.outcome === "void") {
        const nextBal = wallet.balance_cents + ticket.stake_cents;
        await admin.from("demo_wallets").update({ balance_cents: nextBal }).eq("id", wallet.id);
        await admin.from("demo_transactions").insert({
          demo_wallet_id: wallet.id,
          user_id: ticket.user_id,
          idempotency_key: `admin-refund:${ticket.id}`,
          tx_type: "bet_refund",
          amount_cents: ticket.stake_cents,
          balance_after_cents: nextBal,
          reference_id: ticket.id,
        });
      }
    }

    await recordAuditLog({
      actorId: actor.userId,
      action: "admin.ticket_settled",
      entityType: "demo_ticket",
      entityId: ticket.id,
      details: { outcome: data.outcome },
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "update_risk_limits") {
    if (!hasRequiredRole(actor.roles, ["superadmin", "admin"])) {
      return NextResponse.json({ error: "Requer perfil admin ou superadmin." }, { status: 403 });
    }
    if (admin) {
      await admin
        .from("risk_limits")
        .update({
          max_stake_cents: data.maxStakeCents,
          max_payout_cents: data.maxPayoutCents,
          max_event_exposure_cents: data.maxEventExposureCents,
          updated_by: actor.userId,
        })
        .eq("scope", "global");
    }
    await recordAuditLog({
      actorId: actor.userId,
      action: "admin.risk_limits_updated",
      entityType: "risk_limits",
      details: data,
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "revoke_user_role") {
    if (!hasRequiredRole(actor.roles, ["superadmin"])) {
      return NextResponse.json({ error: "Apenas superadmin pode remover papéis." }, { status: 403 });
    }
    if (!admin) return NextResponse.json({ error: "Supabase não configurado." }, { status: 500 });

    await admin
      .from("user_roles")
      .delete()
      .eq("user_id", data.userId)
      .eq("role", data.role);

    await recordAuditLog({
      actorId: actor.userId,
      action: "admin.role_revoked",
      entityType: "user_roles",
      entityId: data.userId,
      details: { role: data.role },
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "send_crm_notification") {
    if (!admin) return NextResponse.json({ error: "Supabase não configurado." }, { status: 500 });

    if (data.targetUserId) {
      await admin.from("notifications").insert({
        user_id: data.targetUserId,
        category: data.category,
        title: data.title,
        body: data.body,
      });
    } else {
      const { data: allProfiles } = await admin.from("profiles").select("id").limit(100);
      if (allProfiles && allProfiles.length > 0) {
        await admin.from("notifications").insert(
          allProfiles.map((p) => ({
            user_id: p.id,
            category: data.category,
            title: data.title,
            body: data.body,
          }))
        );
      }
    }

    await recordAuditLog({
      actorId: actor.userId,
      action: "admin.crm_notification_sent",
      entityType: "notifications",
      details: { targetUserId: data.targetUserId ?? "broadcast", title: data.title },
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "adjust_demo_balance") {
    if (!hasRequiredRole(actor.roles, ["superadmin", "admin"])) {
      return NextResponse.json({ error: "Requer perfil admin ou superadmin." }, { status: 403 });
    }
    if (!admin) return NextResponse.json({ error: "Supabase não configurado." }, { status: 500 });

    let { data: wallet } = await admin
      .from("demo_wallets")
      .select("*")
      .eq("user_id", data.userId)
      .maybeSingle();

    if (!wallet) {
      const { data: created } = await admin
        .from("demo_wallets")
        .insert({ user_id: data.userId, balance_cents: 100_000, reserved_cents: 0 })
        .select("*")
        .single();
      wallet = created;
    }

    const nextBalance = Math.max(0, (wallet?.balance_cents ?? 0) + data.deltaCents);
    await admin.from("demo_wallets").update({ balance_cents: nextBalance }).eq("id", wallet.id);

    await admin.from("demo_transactions").insert({
      demo_wallet_id: wallet.id,
      user_id: data.userId,
      idempotency_key: `admin-adj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      tx_type: data.deltaCents >= 0 ? "demo_grant" : "bet_stake",
      amount_cents: Math.max(1, Math.abs(data.deltaCents)),
      balance_after_cents: nextBalance,
    });

    await recordAuditLog({
      actorId: actor.userId,
      action: "admin.demo_balance_adjusted",
      entityType: "demo_wallets",
      entityId: data.userId,
      details: { deltaCents: data.deltaCents, nextBalance },
    });
    return NextResponse.json({ ok: true, nextBalance });
  }

  return NextResponse.json({ error: "Ação não suportada." }, { status: 400 });
}
