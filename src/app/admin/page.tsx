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
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatBRL } from "@/lib/security/sanitize";

type AdminTab = "overview" | "sports" | "users" | "content" | "risk_auto";

interface AdminOverviewData {
  actor: { userId: string; email?: string; roles: string[] };
  flags: Record<string, boolean>;
  kpis: {
    totalMatches: number;
    liveMatches: number;
    isDemoData: boolean;
    provider: string;
    systemHealth: string;
    providerHealth: { ok: boolean; latencyMs: number; message?: string };
  };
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
        Carregando painel administrativo...
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "overview", label: "Visão Geral", icon: LayoutDashboard },
    { id: "sports", label: "Esportes & Mercados", icon: Trophy },
    { id: "users", label: "Usuários & RBAC", icon: Users },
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
            <h1 className="text-xl font-extrabold text-white">Painel Administrativo OXEBET</h1>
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
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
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
              <p className="text-[11px] text-[#929BAA] mt-1">Sem certificação ativa afirmada</p>
            </div>
          </div>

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

      {/* TAB 2: SPORTS & MARKETS */}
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

      {/* TAB 3: USERS & RBAC */}
      {tab === "users" && (
        <div className="oxe-card rounded-2xl p-5 space-y-4">
          <h2 className="font-bold text-sm text-white">Papéis e Permissões RBAC (Verificados no Servidor)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {data.rbacRoles.map((role) => (
              <div key={role} className="rounded-xl bg-[#111722] border border-white/10 p-3.5 space-y-1">
                <span className="font-mono text-xs font-bold text-[#F5C542] uppercase">{role}</span>
                <p className="text-[11px] text-[#929BAA]">
                  Verificado via tabela <code className="font-mono">user_roles</code> e políticas RLS no PostgreSQL.
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: BANNERS & NEWS */}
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
                  <button
                    type="button"
                    onClick={() => postManage({ action: "toggle_banner", id: b.id })}
                    className="cursor-pointer"
                  >
                    <Badge variant={b.isActive ? "success" : "default"}>
                      {b.isActive ? "Ativo" : "Inativo"}
                    </Badge>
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

      {/* TAB 5: RISK, AUTO ENGINE & LOGS */}
      {tab === "risk_auto" && (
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
              <h2 className="font-bold text-sm text-white">Trilha de Auditoria Recente</h2>
            </div>
            {data.recentAuditLogs.length === 0 ? (
              <p className="text-xs text-[#929BAA]">Nenhum evento de auditoria na sessão atual.</p>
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
      )}

      <div className="rounded-xl bg-[#111722] border border-white/10 p-4 flex items-start gap-3 text-xs text-[#929BAA]">
        <AlertTriangle className="w-4 h-4 text-[#F5C542] shrink-0 mt-0.5" />
        <p>{data.compliance.regulatoryAuthorizationNotice}</p>
      </div>
    </div>
  );
}
