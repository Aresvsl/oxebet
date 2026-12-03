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
  Megaphone,
  UserCog,
  Search,
  Download,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatBRL, formatOdds } from "@/lib/security/sanitize";

type AdminTab =
  | "overview"
  | "crm"
  | "users"
  | "managers"
  | "tickets"
  | "sports"
  | "content"
  | "risk_auto";

interface AdminOverviewData {
  actor: { userId: string; email?: string; roles: string[] };
  flags: Record<string, boolean>;
  kpis: {
    totalUsers: number;
    totalTickets: number;
    pendingTickets: number;
    totalStakedCents: number;
    totalWalletBalanceCents: number;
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
    balanceCents: number;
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
  const [userSearch, setUserSearch] = useState("");
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSub, setBannerSub] = useState("");
  const [newsTitle, setNewsTitle] = useState("");
  const [maxStakeReais, setMaxStakeReais] = useState("5000");
  const [maxExposureReais, setMaxExposureReais] = useState("250000");

  // CRM State
  const [crmTarget, setCrmTarget] = useState("");
  const [crmCategory, setCrmCategory] = useState<"system" | "match_alert" | "security" | "compliance">("system");
  const [crmTitle, setCrmTitle] = useState("");
  const [crmBody, setCrmBody] = useState("");
  const [crmFeedback, setCrmFeedback] = useState<string | null>(null);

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

  async function sendCrmNotification(e: React.FormEvent) {
    e.preventDefault();
    setCrmFeedback(null);
    const res = await fetch("/api/admin/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "send_crm_notification",
        targetUserId: crmTarget || undefined,
        category: crmCategory,
        title: crmTitle,
        body: crmBody,
      }),
    });
    if (res.ok) {
      setCrmFeedback(crmTarget ? "Notificação enviada ao usuário!" : "Campanha enviada para todos os usuários!");
      setCrmTitle("");
      setCrmBody("");
      await loadOverview();
    }
  }

  function exportSigapJson() {
    if (!data) return;
    const sigapPackage = {
      schemaVersion: "SIGAP-READINESS-1.0",
      generatedAt: new Date().toISOString(),
      environment: data.environment,
      regulatoryNotice: data.compliance.regulatoryAuthorizationNotice,
      summary: {
        totalUsers: data.kpis.totalUsers,
        totalTickets: data.kpis.totalTickets,
        totalStakedCents: data.kpis.totalStakedCents,
      },
      tickets: data.tickets,
      riskLimits: data.risk.limits,
    };
    const blob = new Blob([JSON.stringify(sigapPackage, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `oxebet-sigap-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportAuditCsv() {
    if (!data) return;
    const header = "acao,entidade,data\n";
    const rows = data.recentAuditLogs
      .map((l) => `${l.action},${l.entityType},${l.createdAt}`)
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "oxebet-audit-logs.csv";
    a.click();
    URL.revokeObjectURL(url);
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

  const filteredUsers = userSearch.trim()
    ? data.users.filter(
        (u) =>
          u.fullName.toLowerCase().includes(userSearch.toLowerCase()) ||
          u.id.toLowerCase().includes(userSearch.toLowerCase())
      )
    : data.users;

  const managers = data.users.filter((u) =>
    u.roles.some((r) => ["superadmin", "admin", "operator", "support", "auditor"].includes(r))
  );

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "overview", label: "Visão Geral", icon: LayoutDashboard },
    { id: "crm", label: "CRM & Campanhas", icon: Megaphone },
    { id: "users", label: `Usuários (${data.kpis.totalUsers})`, icon: Users },
    { id: "managers", label: `Gerentes (${managers.length})`, icon: UserCog },
    { id: "tickets", label: `Bilhetes (${data.kpis.totalTickets})`, icon: Ticket },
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportSigapJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1B2430] border border-white/15 hover:border-[#20C997]/40 text-white text-xs font-bold cursor-pointer transition"
          >
            <Download className="w-3.5 h-3.5 text-[#20C997]" />
            Exportar SIGAP
          </button>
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
              <p className="text-[11px] text-[#929BAA]">Usuários & Equipe</p>
              <p className="text-2xl font-mono font-extrabold text-white mt-1">{data.kpis.totalUsers}</p>
              <p className="text-[11px] text-[#20C997] mt-1">{managers.length} gerentes/operadores</p>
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
              <p className="text-[11px] text-[#929BAA]">Saldo em Carteiras</p>
              <p className="text-2xl font-mono font-extrabold text-[#20C997] mt-1">
                {formatBRL(data.kpis.totalWalletBalanceCents ?? 0)}
              </p>
              <p className="text-[11px] text-[#929BAA] mt-1">Liquidez consolidada em carteiras</p>
            </div>
            <div className="oxe-card rounded-2xl p-4">
              <p className="text-[11px] text-[#929BAA]">Partidas & Provedor</p>
              <p className="text-lg font-mono font-extrabold text-white mt-1">
                {data.kpis.totalMatches} ({data.kpis.liveMatches} ao vivo)
              </p>
              <Badge variant={data.kpis.providerHealth.ok ? "success" : "danger"} className="mt-1">
                {data.kpis.provider} ({data.kpis.providerHealth.latencyMs}ms)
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

          {/* BI Distribution Bar */}
          <div className="oxe-card rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-sm text-white">BI Financeiro — Distribuição de Bilhetes</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {[
                { label: "Pendentes", count: data.tickets.filter((t) => t.status === "pending").length, color: "#F5C542" },
                { label: "Ganhos", count: data.tickets.filter((t) => t.status === "won").length, color: "#20C997" },
                { label: "Perdidos", count: data.tickets.filter((t) => t.status === "lost").length, color: "#EF4444" },
                { label: "Cash Out / Anulados", count: data.tickets.filter((t) => t.status === "cancelled" || t.status === "void").length, color: "#929BAA" },
              ].map((bar) => {
                const pct = data.tickets.length > 0 ? Math.round((bar.count / data.tickets.length) * 100) : 0;
                return (
                  <div key={bar.label} className="rounded-xl bg-[#111722] border border-white/10 p-3 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-[#929BAA]">{bar.label}</span>
                      <span className="font-mono font-bold text-white">{bar.count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: bar.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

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

      {/* TAB 2: CRM & CAMPAIGNS */}
      {tab === "crm" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={sendCrmNotification} className="oxe-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#F5C542]" />
              <h2 className="font-bold text-sm text-white">Disparo CRM & Notificações Internas</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[#929BAA] mb-1">Destinatário</label>
                <select
                  value={crmTarget}
                  onChange={(e) => setCrmTarget(e.target.value)}
                  className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-white"
                >
                  <option value="">Todos os usuários (Broadcast)</option>
                  {data.users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.id.slice(0, 8)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#929BAA] mb-1">Categoria</label>
                <select
                  value={crmCategory}
                  onChange={(e) =>
                    setCrmCategory(e.target.value as "system" | "match_alert" | "security" | "compliance")
                  }
                  className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-white"
                >
                  <option value="system">Sistema / Promoção</option>
                  <option value="match_alert">Alerta de Partida</option>
                  <option value="security">Segurança</option>
                  <option value="compliance">Compliance / KYC</option>
                </select>
              </div>
            </div>
            <div className="text-xs">
              <label className="block text-[#929BAA] mb-1">Título da Mensagem</label>
              <input
                type="text"
                required
                value={crmTitle}
                onChange={(e) => setCrmTitle(e.target.value)}
                placeholder="Ex: Rodada Europeia com Odds Turbinadas"
                className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div className="text-xs">
              <label className="block text-[#929BAA] mb-1">Conteúdo</label>
              <textarea
                rows={3}
                required
                value={crmBody}
                onChange={(e) => setCrmBody(e.target.value)}
                placeholder="Mensagem exibida no sino de notificações do usuário..."
                className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#F5C542] text-[#090B10] text-xs font-extrabold cursor-pointer"
            >
              Enviar Notificação CRM
            </button>
            {crmFeedback && <p className="text-xs text-[#20C997]">{crmFeedback}</p>}
          </form>

          <div className="oxe-card rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-sm text-white">Segmentação Automática (CRM)</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#111722] border border-white/10 p-3.5">
                <p className="text-[#929BAA]">KYC Pendente / Não Verif.</p>
                <p className="text-xl font-mono font-extrabold text-[#F5C542] mt-1">
                  {data.users.filter((u) => u.kycStatus !== "verified").length}
                </p>
              </div>
              <div className="rounded-xl bg-[#111722] border border-white/10 p-3.5">
                <p className="text-[#929BAA]">KYC Verificados</p>
                <p className="text-xl font-mono font-extrabold text-[#20C997] mt-1">
                  {data.users.filter((u) => u.kycStatus === "verified").length}
                </p>
              </div>
              <div className="rounded-xl bg-[#111722] border border-white/10 p-3.5">
                <p className="text-[#929BAA]">Contas Ativas</p>
                <p className="text-xl font-mono font-extrabold text-white mt-1">
                  {data.users.filter((u) => u.accountStatus === "active").length}
                </p>
              </div>
              <div className="rounded-xl bg-[#111722] border border-white/10 p-3.5">
                <p className="text-[#929BAA]">Contas Suspensas</p>
                <p className="text-xl font-mono font-extrabold text-[#EF4444] mt-1">
                  {data.users.filter((u) => u.accountStatus !== "active").length}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: USERS */}
      {tab === "users" && (
        <div className="oxe-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-sm text-white">Gestão Completa de Usuários & Carteiras</h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#929BAA] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Buscar por nome ou UUID..."
                className="w-full bg-[#111722] border border-white/15 rounded-xl pl-8 pr-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredUsers.map((u) => (
              <div key={u.id} className="rounded-xl bg-[#111722] border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-white">{u.fullName}</p>
                  <p className="font-mono text-[10px] text-[#929BAA]">
                    {u.id} • Saldo: <strong className="text-[#20C997]">{formatBRL(u.balanceCents ?? 0)}</strong>
                  </p>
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
                    onClick={() => postManage({ action: "adjust_demo_balance", userId: u.id, deltaCents: 50_000 })}
                    className="px-2.5 py-1.5 rounded-lg bg-[#20C997]/15 text-[#20C997] font-bold cursor-pointer"
                  >
                    +R$ 500
                  </button>
                  <button
                    type="button"
                    onClick={() => postManage({ action: "adjust_demo_balance", userId: u.id, deltaCents: -10_000 })}
                    className="px-2.5 py-1.5 rounded-lg bg-[#EF4444]/15 text-[#EF4444] font-bold cursor-pointer"
                  >
                    -R$ 100
                  </button>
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
                    className="px-2.5 py-1.5 rounded-lg bg-[#1B2430] border border-white/10 text-white font-semibold cursor-pointer"
                  >
                    {u.accountStatus === "active" ? "Suspender" : "Reativar"} / Aprovar KYC
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: MANAGERS & STAFF */}
      {tab === "managers" && (
        <div className="oxe-card rounded-2xl p-5 space-y-4">
          <h2 className="font-bold text-sm text-white">Gestão de Gerentes, Operadores & Permissões</h2>
          <div className="space-y-2.5">
            {data.users.map((u) => (
              <div key={u.id} className="rounded-xl bg-[#111722] border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-white">{u.fullName}</p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {u.roles.map((r) => (
                      <span key={r} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F5C542]/15 text-[#F5C542] font-mono font-bold">
                        {r.toUpperCase()}
                        {r !== "user" && r !== "superadmin" && (
                          <button
                            type="button"
                            onClick={() => postManage({ action: "revoke_user_role", userId: u.id, role: r })}
                            className="hover:text-[#EF4444] cursor-pointer ml-1"
                            title="Revogar papel"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>

                <select
                  aria-label="Promover gerente"
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      void postManage({ action: "assign_user_role", userId: u.id, role: e.target.value });
                    }
                  }}
                  className="bg-[#1B2430] border border-white/15 rounded-lg px-3 py-2 text-white text-xs"
                >
                  <option value="" disabled>Conceder cargo...</option>
                  {data.rbacRoles.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: TICKETS */}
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

      {/* TAB 6: SPORTS */}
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
                          postManage({ action: "toggle_market", marketId: mk.id, suspend: !suspended })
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

      {/* TAB 7: CONTENT */}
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

      {/* TAB 8: RISK, AUTO ENGINE & AUDIT */}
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
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#20C997]" />
                  <h2 className="font-bold text-sm text-white">Trilha de Auditoria</h2>
                </div>
                <button
                  type="button"
                  onClick={exportAuditCsv}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#111722] border border-white/10 text-[11px] text-[#F5C542] cursor-pointer"
                >
                  <Download className="w-3 h-3" /> CSV
                </button>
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
