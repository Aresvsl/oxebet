"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  Cpu,
  Play,
  Lock,
  FileCheck2,
  Trophy,
  Users,
  Newspaper,
  LayoutDashboard,
  Plus,
  Ticket,
  CheckCircle2,
  XCircle,
  Ban,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatBRL, formatOdds } from "@/lib/security/sanitize";

type AdminTab = "overview" | "tickets" | "users" | "sports" | "content" | "risk_auto";

interface AdminOverviewData {
  actor: { userId: string; email?: string; roles: string[] };
  flags: Record<string, boolean>;
  kpis: {
    totalUsers: number;
    totalTickets: number;
    pendingTickets: number;
    totalStakedCents: number;
    totalMatches: number;
    liveMatches: number;
    isDemoData: boolean;
    provider: string;
    systemHealth: string;
    providerHealth: { ok: boolean; latencyMs: number; message?: string };
  };
  users: Array<{
    id: string;
    fullName: string;
    kycStatus: string;
    accountStatus: string;
    roles: string[];
    createdAt: string;
  }>;
  tickets: Array<{
    id: string;
    userId: string;
    ticketType: string;
    stakeCents: number;
    totalOdds: number;
    potentialReturnCents: number;
    status: string;
    createdAt: string;
  }>;
  integrations: Array<{
    providerKey: string;
    displayName: string;
    category: string;
    status: string;
  }>;
  matches: Array<{
    id: string;
    title: string;
    sportName: string;
    leagueName: string;
    status: string;
    markets: Array<{ id: string; name: string; status: string }>;
  }>;
  rbacRoles: string[];
  content: {
    banners: Array<{ id: string; title: string; subtitle: string; isActive: boolean }>;
    news: Array<{ id: string; title: string; sportSlug: string; isPublished: boolean }>;
  };
  risk: {
    limits: { maxStakeCents: number; maxPayoutCents: number; maxEventExposureCents: number };
    alerts: Array<{ id: string; severity: string; description: string; createdAt: string }>;
  };
  compliance: {
    kycStatus: string;
    sigapReportingReady: boolean;
    regulatoryAuthorizationNotice: string;
  };
  autoEngine: {
    jobs: Array<{
      jobName: string;
      description: string;
      intervalSeconds: number;
      enabled: boolean;
      lastSummary?: string;
    }>;
  };
  recentAuditLogs: Array<{ action: string; entityType: string; createdAt: string }>;
  environment: string;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSub, setBannerSub] = useState("");
  const [newsTitle, setNewsTitle] = useState("");
  const [maxStakeReais, setMaxStakeReais] = useState("5000");
  const [maxExposureReais, setMaxExposureReais] = useState("250000");

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setError(err.error || "Acesso negado.");
      return;
    }
    setData(await res.json());
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function runAutoEngineCycle() {
    setSyncing(true);
    try {
      await fetch("/api/sports/sync", { method: "POST" });
      await loadOverview();
    } finally {
      setSyncing(false);
    }
  }

  async function postManage(payload: Record<string, unknown>) {
    await fetch("/api/admin/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    await loadOverview();
  }

  if (error) {
    return (
      <div className="oxe-card rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-[#EF4444] font-bold text-sm">
          <Lock className="w-4 h-4" />
          <span>Acesso Restrito</span>
        </div>
        <p className="text-xs text-[#929BAA]">{error}</p>
        <a
          href="/auth/login"
          className="inline-flex px-4 py-2 rounded-xl bg-[#F5C542] text-[#090B10] text-xs font-extrabold"
        >
          Fazer login como administrador
        </a>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="oxe-card rounded-2xl p-6 text-sm text-[#929BAA]">
        Carregando centro de operações OXEBET...
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "overview", label: "Visão Geral", icon: LayoutDashboard },
    { id: "tickets", label: `Bilhetes (${data.kpis.totalTickets})`, icon: Ticket },
    { id: "users", label: `Usuários (${data.kpis.totalUsers})`, icon: Users },
    { id: "sports", label: "Esportes & Mercados", icon: Trophy },
    { id: "content", label: "Banners & Notícias", icon: Newspaper },
    { id: "risk_auto", label: "Risco, Auto Engine & Logs", icon: Cpu },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30">
            <ShieldCheck className="w-5 h-5 text-[#F5C542]" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white">Centro de Operações OXEBET</h1>
            <p className="text-xs text-[#929BAA]">
              Operador: <strong className="text-white">{data.actor.email ?? data.actor.userId}</strong> ({data.actor.roles.join(", ")}) • Ambiente:{" "}
              <strong className="text-white uppercase">{data.environment}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={syncing}
          onClick={runAutoEngineCycle}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F5C542] hover:bg-[#f7cf5d] disabled:opacity-50 text-[#090B10] text-xs font-extrabold cursor-pointer transition"
        >
          <Play className="w-3.5 h-3.5" />
          {syncing ? "Sincronizando..." : "Executar Ciclo Auto Engine"}
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                active
                  ? "bg-[#F5C542] text-[#090B10] border-[#F5C542]"
                  : "bg-[#111722] text-[#929BAA] border-white/10 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="oxe-card rounded-2xl p-4">
              <p className="text-[11px] text-[#929BAA]">Usuários Cadastrados</p>
              <p className="text-2xl font-mono font-extrabold text-white mt-1">{data.kpis.totalUsers}</p>
              <p className="text-[11px] text-[#20C997] mt-1">Supabase Auth + Profiles</p>
            </div>
            <div className="oxe-card rounded-2xl p-4">
              <p className="text-[11px] text-[#929BAA]">Bilhetes & Volume</p>
              <p className="text-2xl font-mono font-extrabold text-[#F5C542] mt-1">
                {formatBRL(data.kpis.totalStakedCents)}
              </p>
              <p className="text-[11px] text-[#929BAA] mt-1">
                {data.kpis.totalTickets} bilhetes ({data.kpis.pendingTickets} pendentes)
              </p>
            </div>
            <div className="oxe-card rounded-2xl p-4">
              <p className="text-[11px] text-[#929BAA]">Partidas Ativas</p>
              <p className="text-2xl font-mono font-extrabold text-white mt-1">{data.kpis.totalMatches}</p>
              <p className="text-[11px] text-[#EF4444] mt-1">{data.kpis.liveMatches} ao vivo</p>
            </div>
            <div className="oxe-card rounded-2xl p-4">
              <p className="text-[11px] text-[#929BAA]">Provedor Esportivo</p>
              <p className="text-sm font-mono font-bold text-white mt-1 truncate">{data.kpis.provider}</p>
              <Badge variant={data.kpis.providerHealth.ok ? "success" : "danger"} className="mt-2">
                {data.kpis.systemHealth} ({data.kpis.providerHealth.latencyMs}ms)
              </Badge>
            </div>
            <div className="oxe-card rounded-2xl p-4">
              <p className="text-[11px] text-[#929BAA]">Alertas de Risco</p>
              <p className="text-2xl font-mono font-extrabold text-[#F5C542] mt-1">{data.risk.alerts.length}</p>
              <p className="text-[11px] text-[#929BAA] mt-1">
                Exposição máx: {formatBRL(data.risk.limits.maxEventExposureCents)}
              </p>
            </div>
            <div className="oxe-card rounded-2xl p-4">
              <p className="text-[11px] text-[#929BAA]">Compliance / SIGAP</p>
              <p className="text-sm font-bold text-[#20C997] mt-1">
                {data.compliance.sigapReportingReady ? "Pronto para Integração" : "Pendente"}
              </p>
              <p className="text-[11px] text-[#929BAA] mt-1">LGPD • KYC • AML</p>
            </div>
          </div>

          {/* API Integrations */}
          <div className="oxe-card rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-sm text-white">Status das Integrações</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {data.integrations.map((intg) => (
                <div key={intg.providerKey} className="rounded-xl bg-[#111722] border border-white/10 p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{intg.displayName}</span>
                    <Badge variant={intg.status === "healthy" ? "success" : "default"}>
                      {intg.status}
                    </Badge>
                  </div>
                  <p className="text-[10px] font-mono text-[#929BAA]">{intg.category}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Feature Flags */}
          <div className="oxe-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#EF4444]" />
                <h2 className="font-bold text-sm text-white">Controle de Produção (Feature Flags Protegidas)</h2>
              </div>
              <Badge variant="danger">SOMENTE LEITURA NO PAINEL</Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {Object.entries(data.flags).map(([key, value]) => (
                <div key={key} className="rounded-xl bg-[#111722] border border-white/10 p-3 flex flex-col justify-between gap-2">
                  <span className="font-mono text-[10px] text-[#929BAA] break-all">{key}</span>
                  <Badge variant={value ? "success" : "danger"}>{String(value).toUpperCase()}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TICKETS & SETTLEMENT */}
      {tab === "tickets" && (
        <div className="oxe-card rounded-2xl p-5 space-y-4">
          <h2 className="font-bold text-sm text-white">Bilhetes Registrados & Liquidação Manual</h2>
          {data.tickets.length === 0 ? (
            <p className="text-xs text-[#929BAA]">Nenhum bilhete registrado no banco ainda.</p>
          ) : (
            <div className="space-y-2.5">
              {data.tickets.map((t) => (
                <div key={t.id} className="rounded-xl bg-[#111722] border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-white font-bold">{t.id.slice(0, 12)}...</span>
                      <Badge variant={t.status === "won" ? "success" : t.status === "lost" ? "danger" : t.status === "void" ? "warning" : "default"}>
                        {t.status.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-[#929BAA]">
                      Valor: <strong className="text-white font-mono">{formatBRL(t.stakeCents)}</strong> • Odd:{" "}
                      <strong className="text-[#F5C542] font-mono">{formatOdds(t.totalOdds)}</strong> • Retorno:{" "}
                      <strong className="text-[#20C997] font-mono">{formatBRL(t.potentialReturnCents)}</strong>
                    </p>
                  </div>

                  {t.status === "pending" && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => postManage({ action: "settle_ticket", ticketId: t.id, outcome: "won" })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#20C997]/15 text-[#20C997] hover:bg-[#20C997]/25 font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Ganha
                      </button>
                      <button
                        type="button"
                        onClick={() => postManage({ action: "settle_ticket", ticketId: t.id, outcome: "lost" })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EF4444]/15 text-[#EF4444] hover:bg-[#EF4444]/25 font-bold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Perdida
                      </button>
                      <button
                        type="button"
                        onClick={() => postManage({ action: "settle_ticket", ticketId: t.id, outcome: "void" })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5C542]/15 text-[#F5C542] hover:bg-[#F5C542]/25 font-bold cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" /> Anular
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: USERS & RBAC */}
      {tab === "users" && (
        <div className="space-y-4">
          <div className="oxe-card rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-sm text-white">Gerenciamento de Usuários & Administradores</h2>
            <div className="space-y-2.5">
              {data.users.map((u) => (
                <div key={u.id} className="rounded-xl bg-[#111722] border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-white">{u.fullName}</p>
                    <p className="font-mono text-[10px] text-[#929BAA]">{u.id}</p>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {u.roles.map((r) => (
                        <Badge key={r} variant="demo">{r.toUpperCase()}</Badge>
                      ))}
                      <Badge variant={u.kycStatus === "verified" ? "success" : "warning"}>KYC: {u.kycStatus}</Badge>
                      <Badge variant={u.accountStatus === "active" ? "success" : "danger"}>{u.accountStatus}</Badge>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        postManage({
                          action: "update_user_status",
                          userId: u.id,
                          accountStatus: u.accountStatus === "active" ? "suspended" : "active",
                          kycStatus: "verified",
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#1B2430] border border-white/10 hover:border-[#F5C542]/40 text-white font-semibold cursor-pointer"
                    >
                      {u.accountStatus === "active" ? "Suspender" : "Reativar"} / Verificar KYC
                    </button>
                    <select
                      aria-label="Atribuir papel"
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          void postManage({ action: "assign_user_role", userId: u.id, role: e.target.value });
                        }
                      }}
                      className="bg-[#1B2430] border border-white/10 rounded-lg px-2 py-1.5 text-white text-xs"
                    >
                      <option value="" disabled>Atribuir papel...</option>
                      {data.rbacRoles.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SPORTS & MARKETS */}
      {tab === "sports" && (
        <div className="oxe-card rounded-2xl p-5 space-y-4">
          <h2 className="font-bold text-sm text-white">Gerenciamento de Partidas e Mercados</h2>
          <div className="space-y-3">
            {data.matches.map((m) => (
              <div key={m.id} className="rounded-xl bg-[#111722] border border-white/10 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">{m.title}</span>
                  <span className="text-[#929BAA]">{m.sportName} • {m.leagueName}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {m.markets.map((mk) => {
                    const suspended = mk.status === "suspended";
                    return (
                      <button
                        key={mk.id}
                        type="button"
                        onClick={() =>
                          postManage({
                            action: "toggle_market",
                            marketId: mk.id,
                            suspend: !suspended,
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                          suspended
                            ? "bg-[#EF4444]/15 border-[#EF4444]/40 text-[#EF4444]"
                            : "bg-[#20C997]/15 border-[#20C997]/40 text-[#20C997]"
                        }`}
                      >
                        {mk.name}: {suspended ? "SUSPENSO (Reabrir)" : "ABERTO (Suspender)"}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: BANNERS & NEWS */}
      {tab === "content" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="oxe-card rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-sm text-white">Banners da Home</h2>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Título do banner"
                value={bannerTitle}
                onChange={(e) => setBannerTitle(e.target.value)}
                className="flex-1 bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Subtítulo"
                value={bannerSub}
                onChange={(e) => setBannerSub(e.target.value)}
                className="flex-1 bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (bannerTitle && bannerSub) {
                    void postManage({ action: "create_banner", title: bannerTitle, subtitle: bannerSub });
                    setBannerTitle("");
                    setBannerSub("");
                  }
                }}
                className="px-3 py-2 rounded-xl bg-[#F5C542] text-[#090B10] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {data.content.banners.map((b) => (
                <div key={b.id} className="rounded-xl bg-[#111722] border border-white/10 p-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-white">{b.title}</p>
                    <p className="text-[#929BAA]">{b.subtitle}</p>
                  </div>
                  <button type="button" onClick={() => postManage({ action: "toggle_banner", id: b.id })} className="cursor-pointer">
                    <Badge variant={b.isActive ? "success" : "default"}>{b.isActive ? "Ativo" : "Inativo"}</Badge>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="oxe-card rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-sm text-white">Notícias Esportivas</h2>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Manchete esportiva"
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                className="flex-1 bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (newsTitle) {
                    void postManage({ action: "create_news", title: newsTitle, sportSlug: "futebol" });
                    setNewsTitle("");
                  }
                }}
                className="px-3 py-2 rounded-xl bg-[#F5C542] text-[#090B10] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {data.content.news.map((n) => (
                <div key={n.id} className="rounded-xl bg-[#111722] border border-white/10 p-3 text-xs">
                  <span className="text-[10px] font-bold uppercase text-[#F5C542]">{n.sportSlug}</span>
                  <p className="font-bold text-white mt-0.5">{n.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: RISK, AUTO ENGINE & LOGS */}
      {tab === "risk_auto" && (
        <div className="space-y-4">
          <div className="oxe-card rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-sm text-white">Risk Engine — Limites Globais</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[#929BAA] mb-1">Stake Máxima por Bilhete (R$)</label>
                <input
                  type="number"
                  value={maxStakeReais}
                  onChange={(e) => setMaxStakeReais(e.target.value)}
                  className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[#929BAA] mb-1">Exposição Máxima por Evento (R$)</label>
                <input
                  type="number"
                  value={maxExposureReais}
                  onChange={(e) => setMaxExposureReais(e.target.value)}
                  className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 font-mono text-white"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() =>
                    postManage({
                      action: "update_risk_limits",
                      maxStakeCents: Math.max(1000, Math.round((Number(maxStakeReais) || 5000) * 100)),
                      maxPayoutCents: 5_000_000,
                      maxEventExposureCents: Math.max(50000, Math.round((Number(maxExposureReais) || 250000) * 100)),
                    })
                  }
                  className="w-full py-2 rounded-xl bg-[#F5C542] text-[#090B10] font-extrabold cursor-pointer"
                >
                  Atualizar Limites de Risco
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="oxe-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#F5C542]" />
                <h2 className="font-bold text-sm text-white">OXEBET AUTO ENGINE</h2>
              </div>
              <div className="space-y-2.5">
                {data.autoEngine.jobs.map((job) => (
                  <div key={job.jobName} className="rounded-xl bg-[#111722] border border-white/10 p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-white">{job.jobName}</span>
                      <button
                        type="button"
                        onClick={() =>
                          postManage({
                            action: "update_auto_job",
                            jobName: job.jobName,
                            intervalSeconds: job.intervalSeconds,
                            enabled: !job.enabled,
                          })
                        }
                        className="cursor-pointer"
                      >
                        <Badge variant={job.enabled ? "success" : "default"}>
                          {job.enabled ? `Ativo (${job.intervalSeconds}s)` : "Pausado"}
                        </Badge>
                      </button>
                    </div>
                    <p className="text-[#929BAA]">{job.description}</p>
                    {job.lastSummary && <p className="text-[11px] text-[#20C997] font-mono">{job.lastSummary}</p>}
                  </div>
                ))}
              </div>
            </div>

            <div className="oxe-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#20C997]" />
                <h2 className="font-bold text-sm text-white">Trilha de Auditoria</h2>
              </div>
              {data.recentAuditLogs.length === 0 ? (
                <p className="text-xs text-[#929BAA]">Nenhum evento de auditoria registrado.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {data.recentAuditLogs.map((log, idx) => (
                    <div key={`${log.action}-${idx}`} className="rounded-xl bg-[#111722] border border-white/10 px-3 py-2 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono text-white">{log.action}</span>
                        <span className="text-[#929BAA] ml-2">({log.entityType})</span>
                      </div>
                      <span className="text-[10px] font-mono text-[#929BAA]">
                        {new Date(log.createdAt).toLocaleTimeString("pt-BR")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl bg-[#111722] border border-white/10 p-4 flex items-start gap-3 text-xs text-[#929BAA]">
        <AlertTriangle className="w-4 h-4 text-[#F5C542] shrink-0 mt-0.5" />
        <p>{data.compliance.regulatoryAuthorizationNotice}</p>
      </div>
    </div>
  );
}
