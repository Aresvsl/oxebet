"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  UserCircle,
  Wallet,
  Lock,
  ShieldCheck,
  Laptop,
  HeartHandshake,
  PlusCircle,
  KeyRound,
  Save,
  Download,
} from "lucide-react";
import { useBetSlip } from "@/components/bet-slip/BetSlipContext";
import { formatBRL } from "@/lib/security/sanitize";
import { Badge } from "@/components/ui/Badge";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface DemoTx {
  id: string;
  txType: string;
  amountCents: number;
  balanceAfterCents: number;
  createdAt: string;
}

export default function AccountPage() {
  const router = useRouter();
  const { demoBalanceCents, grantDemoCredits, refreshWallet } = useBetSlip();
  const [transactions, setTransactions] = useState<DemoTx[]>([]);
  const [pixFeedback, setPixFeedback] = useState<string | null>(null);
  const [pixAmountReais, setPixAmountReais] = useState("50");
  const [pixKeyType, setPixKeyType] = useState<"cpf" | "email" | "phone" | "evp">("cpf");
  const [pixKey, setPixKey] = useState("");
  const [dailyLimitReais, setDailyLimitReais] = useState("500");
  const [rgSaved, setRgSaved] = useState(false);
  const [authUser, setAuthUser] = useState<{ authenticated: boolean; email?: string; roles: string[] }>({
    authenticated: false,
    roles: [],
  });
  const [stats, setStats] = useState({ total: 0, won: 0, pending: 0, stakedCents: 0 });

  // Profile & Security state
  const [fullName, setFullName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [kycStatus, setKycStatus] = useState("unverified");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [sessionMsg, setSessionMsg] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      await refreshWallet();
      const [walletRes, meRes, betsRes, profRes] = await Promise.all([
        fetch("/api/wallet", { cache: "no-store" }),
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/bets", { cache: "no-store" }),
        fetch("/api/account/profile", { cache: "no-store" }),
      ]);
      if (walletRes.ok) {
        const data = await walletRes.json();
        setTransactions(data.demoTransactions ?? []);
      }
      if (meRes.ok) {
        const me = await meRes.json();
        setAuthUser({
          authenticated: Boolean(me.authenticated),
          email: me.email,
          roles: me.roles ?? [],
        });
      }
      if (betsRes.ok) {
        const b = await betsRes.json();
        const list = (b.tickets ?? []) as Array<{ status: string; stakeCents: number }>;
        setStats({
          total: list.length,
          won: list.filter((x) => x.status === "won").length,
          pending: list.filter((x) => x.status === "pending").length,
          stakedCents: list.reduce((acc, x) => acc + (x.stakeCents || 0), 0),
        });
      }
      if (profRes.ok) {
        const p = await profRes.json();
        if (p.profile) {
          setFullName(p.profile.full_name ?? "");
          setDisplayName(p.profile.display_name ?? "");
          setPhone(p.profile.phone ?? "");
          setKycStatus(p.profile.kyc_status ?? "unverified");
          setMarketingConsent(Boolean(p.profile.marketing_consent));
        }
      }
    }
    void load();
  }, [refreshWallet]);

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  async function handleRevokeOtherSessions() {
    setSessionMsg(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.auth.signOut({ scope: "others" });
    setSessionMsg(error ? error.message : "Todas as outras sessões foram encerradas.");
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    const res = await fetch("/api/account/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, displayName, phone, marketingConsent }),
    });
    const d = await res.json();
    setProfileMsg(res.ok ? "Dados cadastrais salvos com sucesso." : d.error || "Erro ao salvar.");
  }

  async function handleRequestKyc() {
    const res = await fetch("/api/account/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestKyc: true }),
    });
    if (res.ok) setKycStatus("pending");
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword.length < 8) {
      setPasswordMsg("A senha deve ter ao menos 8 caracteres.");
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setPasswordMsg(error.message);
    } else {
      setPasswordMsg("Senha atualizada com sucesso.");
      setNewPassword("");
    }
  }

  async function handlePixAction(action: "deposit" | "withdrawal") {
    setPixFeedback(null);
    const amountCents = Math.max(1000, Math.round((Number(pixAmountReais) || 50) * 100));
    const res = await fetch("/api/payments/pix", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        amountCents,
        idempotencyKey: `pix-${action}-${Date.now()}`,
        ...(action === "withdrawal" ? { pixKeyType, pixKey } : {}),
      }),
    });
    const data = await res.json();
    setPixFeedback(data.error || "Solicitação PIX registrada.");
  }

  async function saveResponsibleGambling(e: React.FormEvent) {
    e.preventDefault();
    setRgSaved(false);
    const limitCents = Math.max(1000, Math.round((Number(dailyLimitReais) || 500) * 100));
    const res = await fetch("/api/compliance/responsible-gambling", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dailyStakeLimitCents: limitCents }),
    });
    if (res.ok) setRgSaved(true);
  }

  async function activateSelfExclusion(days: number) {
    const res = await fetch("/api/compliance/responsible-gambling", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selfExcludeDays: days }),
    });
    if (res.ok) setRgSaved(true);
  }

  function exportLgpdJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      user: authUser,
      profile: { fullName, displayName, phone, kycStatus, marketingConsent },
      stats,
      transactions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "oxebet-lgpd-dados.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const vipTier =
    stats.stakedCents >= 500_000
      ? { name: "DIAMANTE", color: "#38BDF8" }
      : stats.stakedCents >= 200_000
      ? { name: "OURO", color: "#F5C542" }
      : stats.stakedCents >= 50_000
      ? { name: "PRATA", color: "#E2E8F0" }
      : { name: "BRONZE", color: "#CD7F32" };

  function exportCsv() {
    const header = "id,tipo,valor_brl,saldo_apos_brl,data\n";
    const rows = transactions
      .map(
        (t) =>
          `${t.id},${t.txType},${(t.amountCents / 100).toFixed(2)},${(
            t.balanceAfterCents / 100
          ).toFixed(2)},${t.createdAt}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "oxebet-extrato.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30">
            <UserCircle className="w-5 h-5 text-[#F5C542]" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white">
              {authUser.authenticated ? authUser.email : "Minha Conta & Carteiras"}
            </h1>
            <p className="text-xs text-[#929BAA]">
              {authUser.authenticated
                ? `Sessão autenticada • Papéis: ${authUser.roles.join(", ")}`
                : "Perfil, KYC, sessões conectadas, carteira e jogo responsável."}
            </p>
          </div>
        </div>
        {authUser.authenticated && (
          <button
            type="button"
            onClick={handleSignOut}
            className="px-4 py-2 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/30 text-xs font-bold text-[#EF4444] hover:bg-[#EF4444]/25 cursor-pointer transition"
          >
            Encerrar Sessão
          </button>
        )}
      </div>

      {/* Performance Summary + VIP & Referral */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="oxe-card rounded-2xl p-4">
          <p className="text-[11px] text-[#929BAA]">Nível VIP</p>
          <p className="text-xl font-extrabold mt-1" style={{ color: vipTier.color }}>
            {vipTier.name}
          </p>
        </div>
        <div className="oxe-card rounded-2xl p-4">
          <p className="text-[11px] text-[#929BAA]">Total de Bilhetes</p>
          <p className="text-xl font-mono font-extrabold text-white mt-1">{stats.total}</p>
        </div>
        <div className="oxe-card rounded-2xl p-4">
          <p className="text-[11px] text-[#929BAA]">Bilhetes Ganhos</p>
          <p className="text-xl font-mono font-extrabold text-[#20C997] mt-1">{stats.won}</p>
        </div>
        <div className="oxe-card rounded-2xl p-4">
          <p className="text-[11px] text-[#929BAA]">Em Aberto</p>
          <p className="text-xl font-mono font-extrabold text-[#F5C542] mt-1">{stats.pending}</p>
        </div>
        <div className="oxe-card rounded-2xl p-4">
          <p className="text-[11px] text-[#929BAA]">Volume Apostado</p>
          <p className="text-xl font-mono font-extrabold text-white mt-1">{formatBRL(stats.stakedCents)}</p>
        </div>
      </div>

      {/* Indique e Ganhe */}
      <div className="oxe-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-white">Indique e Ganhe (Programa de Parceiros)</h2>
          <p className="text-xs text-[#929BAA]">
            Compartilhe seu link exclusivo de convite com amigos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const url = `${window.location.origin}/auth/cadastro?ref=${encodeURIComponent(
              displayName || fullName.split(" ")[0] || "OXEBET"
            )}`;
            navigator.clipboard?.writeText(url).catch(() => {});
            setProfileMsg("Link de indicação copiado!");
          }}
          className="px-4 py-2 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30 text-xs font-extrabold text-[#F5C542] hover:bg-[#F5C542]/25 cursor-pointer"
        >
          Copiar Link de Convite
        </button>
      </div>

      {/* Profile Editing & Password Management */}
      {authUser.authenticated && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={handleSaveProfile} className="oxe-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Save className="w-4 h-4 text-[#F5C542]" />
              <h2 className="font-bold text-sm text-white">Dados Cadastrais & LGPD</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[#929BAA] mb-1">Nome completo</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-[#929BAA] mb-1">Apelido</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>
            <div className="text-xs">
              <label className="block text-[#929BAA] mb-1">Telefone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#929BAA] cursor-pointer">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) => setMarketingConsent(e.target.checked)}
                className="accent-[#F5C542]"
              />
              <span>Aceito receber alertas e comunicações (LGPD)</span>
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#F5C542] text-[#090B10] text-xs font-extrabold cursor-pointer"
            >
              Salvar Perfil
            </button>
            {profileMsg && <p className="text-xs text-[#20C997]">{profileMsg}</p>}
          </form>

          <form onSubmit={handleChangePassword} className="oxe-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#20C997]" />
              <h2 className="font-bold text-sm text-white">Gerenciamento de Senha</h2>
            </div>
            <div className="text-xs">
              <label className="block text-[#929BAA] mb-1">Nova senha (mín. 8 caracteres)</label>
              <input
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#1B2430] border border-white/15 hover:border-[#20C997]/40 text-xs font-bold text-white cursor-pointer"
            >
              Atualizar Senha
            </button>
            {passwordMsg && <p className="text-xs text-[#20C997]">{passwordMsg}</p>}
          </form>
        </div>
      )}

      {/* Wallets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="oxe-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#20C997]" />
              <h2 className="font-bold text-sm text-white">Carteira OXEBET</h2>
            </div>
            <Badge variant="success">BRL</Badge>
          </div>
          <div>
            <p className="text-xs text-[#929BAA]">Saldo disponível</p>
            <p className="text-2xl font-mono font-extrabold text-[#20C997]">
              {formatBRL(demoBalanceCents)}
            </p>
          </div>
          <button
            type="button"
            onClick={grantDemoCredits}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F5C542] hover:bg-[#f7cf5d] text-[#090B10] text-xs font-extrabold cursor-pointer transition"
          >
            <PlusCircle className="w-4 h-4" />
            Adicionar +R$ 500,00
          </button>
        </div>

        <div className="oxe-card rounded-2xl p-5 space-y-3 border-[#F5C542]/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#F5C542]" />
              <h2 className="font-bold text-sm text-white">Depósito & Saque via PIX</h2>
            </div>
            <Badge variant="warning">SOMENTE PIX</Badge>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <input
              type="number"
              min={10}
              value={pixAmountReais}
              onChange={(e) => setPixAmountReais(e.target.value)}
              placeholder="Valor (R$)"
              className="bg-[#111722] border border-white/15 rounded-xl px-3 py-2 font-mono text-white"
            />
            <select
              value={pixKeyType}
              onChange={(e) => setPixKeyType(e.target.value as "cpf" | "email" | "phone" | "evp")}
              className="bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-white"
            >
              <option value="cpf">Chave CPF</option>
              <option value="email">Chave E-mail</option>
              <option value="phone">Chave Telefone</option>
              <option value="evp">Chave Aleatória</option>
            </select>
          </div>
          <input
            type="text"
            value={pixKey}
            onChange={(e) => setPixKey(e.target.value)}
            placeholder="Sua chave PIX para saque"
            className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handlePixAction("deposit")}
              className="py-2 rounded-xl bg-[#20C997] text-[#090B10] text-xs font-extrabold cursor-pointer"
            >
              Depositar PIX
            </button>
            <button
              type="button"
              onClick={() => handlePixAction("withdrawal")}
              className="py-2 rounded-xl bg-[#1B2430] border border-white/15 text-xs font-bold text-white cursor-pointer"
            >
              Solicitar Saque PIX
            </button>
          </div>
          {pixFeedback && (
            <p className="text-xs text-[#F5C542] bg-[#F5C542]/10 border border-[#F5C542]/30 rounded-lg p-2.5">
              {pixFeedback}
            </p>
          )}
        </div>
      </div>

      {/* KYC, Sessions & Responsible Gambling */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="oxe-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#F5C542]" />
            <h3 className="font-bold text-sm text-white">KYC & Verificação</h3>
          </div>
          <ul className="space-y-2 text-xs text-[#929BAA]">
            <li className="flex justify-between">
              <span>E-mail</span>
              <Badge variant={authUser.authenticated ? "success" : "warning"}>
                {authUser.authenticated ? "Verificado" : "Pendente"}
              </Badge>
            </li>
            <li className="flex justify-between">
              <span>Maioridade (18+)</span>
              <Badge variant="success">Validado</Badge>
            </li>
            <li className="flex justify-between">
              <span>Status KYC</span>
              <Badge variant={kycStatus === "verified" ? "success" : kycStatus === "pending" ? "warning" : "default"}>
                {kycStatus.toUpperCase()}
              </Badge>
            </li>
          </ul>
          {authUser.authenticated && kycStatus === "unverified" && (
            <button
              type="button"
              onClick={handleRequestKyc}
              className="w-full py-2 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30 text-xs font-bold text-[#F5C542] cursor-pointer"
            >
              Solicitar Verificação KYC
            </button>
          )}
        </div>

        <div className="oxe-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Laptop className="w-4 h-4 text-[#20C997]" />
            <h3 className="font-bold text-sm text-white">Sessões & Dispositivos</h3>
          </div>
          <div className="p-3 rounded-xl bg-[#111722] border border-white/10 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">Sessão Atual (Web/PWA)</span>
              <Badge variant="success">Ativa</Badge>
            </div>
            <p className="text-[#929BAA]">Gerenciamento ativo de dispositivos e encerramento remoto de sessões.</p>
          </div>
          {authUser.authenticated && (
            <button
              type="button"
              onClick={handleRevokeOtherSessions}
              className="w-full py-2 rounded-xl bg-[#1B2430] border border-white/10 hover:border-[#EF4444]/40 text-xs font-semibold text-white cursor-pointer"
            >
              Encerrar Outras Sessões
            </button>
          )}
          {sessionMsg && <p className="text-[11px] text-[#20C997]">{sessionMsg}</p>}
        </div>

        <form onSubmit={saveResponsibleGambling} className="oxe-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-[#F5C542]" />
            <h3 className="font-bold text-sm text-white">Jogo Responsável</h3>
          </div>
          <div>
            <label className="block text-[11px] text-[#929BAA] mb-1">
              Limite diário de apostas (R$)
            </label>
            <input
              type="number"
              min={10}
              value={dailyLimitReais}
              onChange={(e) => setDailyLimitReais(e.target.value)}
              className="w-full bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2 rounded-xl bg-[#1B2430] hover:bg-[#253141] border border-white/10 text-xs font-bold text-white cursor-pointer"
          >
            Salvar Limite
          </button>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => activateSelfExclusion(1)}
              className="py-1.5 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-[11px] font-semibold text-[#EF4444] cursor-pointer"
            >
              Pausa 24h
            </button>
            <button
              type="button"
              onClick={() => activateSelfExclusion(7)}
              className="py-1.5 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-[11px] font-semibold text-[#EF4444] cursor-pointer"
            >
              Autoexclusão 7d
            </button>
          </div>
          {rgSaved && (
            <p className="text-[11px] text-[#20C997]">Preferência salva e registrada em auditoria.</p>
          )}
        </form>
      </div>

      {/* Transactions */}
      <div className="oxe-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-white">Extrato de Movimentações</h3>
          {transactions.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exportLgpdJson}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111722] border border-white/10 hover:border-[#20C997]/40 text-xs font-semibold text-[#20C997] cursor-pointer transition"
              >
                <Download className="w-3.5 h-3.5" />
                Dados LGPD (JSON)
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111722] border border-white/10 hover:border-[#F5C542]/40 text-xs font-semibold text-[#F5C542] cursor-pointer transition"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar CSV
              </button>
            </div>
          )}
        </div>
        {transactions.length === 0 ? (
          <p className="text-xs text-[#929BAA]">Nenhuma movimentação registrada ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[#929BAA] border-b border-white/10">
                <tr>
                  <th className="py-2">Tipo</th>
                  <th className="py-2">Valor</th>
                  <th className="py-2">Saldo Após</th>
                  <th className="py-2">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {transactions.slice(0, 15).map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2 font-mono text-white">{tx.txType}</td>
                    <td className="py-2 font-mono text-[#F5C542]">{formatBRL(tx.amountCents)}</td>
                    <td className="py-2 font-mono text-[#20C997]">
                      {formatBRL(tx.balanceAfterCents)}
                    </td>
                    <td className="py-2 text-[#929BAA]">
                      {new Date(tx.createdAt).toLocaleString("pt-BR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
