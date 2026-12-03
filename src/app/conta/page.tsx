"use client";

import React, { useEffect, useState } from "react";
import {
  UserCircle,
  Wallet,
  Lock,
  ShieldCheck,
  Laptop,
  HeartHandshake,
  PlusCircle,
} from "lucide-react";
import { useBetSlip } from "@/components/bet-slip/BetSlipContext";
import { formatBRL } from "@/lib/security/sanitize";
import { Badge } from "@/components/ui/Badge";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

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
  const [dailyLimitReais, setDailyLimitReais] = useState("500");
  const [rgSaved, setRgSaved] = useState(false);
  const [authUser, setAuthUser] = useState<{ authenticated: boolean; email?: string; roles: string[] }>({
    authenticated: false,
    roles: [],
  });
  const [stats, setStats] = useState({ total: 0, won: 0, pending: 0, stakedCents: 0 });

  useEffect(() => {
    async function load() {
      await refreshWallet();
      const [walletRes, meRes, betsRes] = await Promise.all([
        fetch("/api/wallet", { cache: "no-store" }),
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/bets", { cache: "no-store" }),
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
    }
    void load();
  }, [refreshWallet]);

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  async function testRealDepositGate() {
    setPixFeedback(null);
    const res = await fetch("/api/payments/pix", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "deposit",
        amountCents: 5000,
        idempotencyKey: `pix-${Date.now()}`,
      }),
    });
    const data = await res.json();
    setPixFeedback(data.error || "Solicitação processada.");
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

      {/* Performance Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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

      {/* Wallets Grid: Strictly separated Demo vs Real */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Demo Wallet */}
        <div className="oxe-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#20C997]" />
              <h2 className="font-bold text-sm text-white">Carteira Demonstrativa</h2>
            </div>
            <Badge variant="demo">BRL_DEMO</Badge>
          </div>
          <div>
            <p className="text-xs text-[#929BAA]">Saldo fictício disponível</p>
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
            Adicionar +R$ 500,00 Demo
          </button>
        </div>

        {/* Real Wallet (Locked) */}
        <div className="oxe-card rounded-2xl p-5 space-y-4 border-[#EF4444]/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#EF4444]" />
              <h2 className="font-bold text-sm text-white">Carteira Financeira Real (PIX)</h2>
            </div>
            <Badge variant="danger">BLOQUEADA</Badge>
          </div>
          <p className="text-xs text-[#929BAA] leading-relaxed">
            A carteira de partidas dobradas em BRL real e os adaptadores PIX permanecem bloqueados (<code className="font-mono">REAL_MONEY_ENABLED=false</code>) até autorização regulatória aplicável.
          </p>
          <button
            type="button"
            onClick={testRealDepositGate}
            className="px-4 py-2 rounded-xl bg-[#111722] border border-white/15 hover:border-[#EF4444]/40 text-xs font-semibold text-white cursor-pointer transition"
          >
            Testar Trava de Depósito PIX
          </button>
          {pixFeedback && (
            <p className="text-xs text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg p-2.5">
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
              <Badge variant="warning">Pendente Auth</Badge>
            </li>
            <li className="flex justify-between">
              <span>Telefone</span>
              <Badge variant="warning">Pendente</Badge>
            </li>
            <li className="flex justify-between">
              <span>Maioridade (18+)</span>
              <Badge variant="default">Validado no Cadastro</Badge>
            </li>
            <li className="flex justify-between">
              <span>KYC Documental</span>
              <Badge variant="default">Preparado</Badge>
            </li>
          </ul>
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
            <p className="text-[#929BAA]">Controle de sessão e revogação via Supabase Auth.</p>
          </div>
        </div>

        <form onSubmit={saveResponsibleGambling} className="oxe-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-[#F5C542]" />
            <h3 className="font-bold text-sm text-white">Jogo Responsável</h3>
          </div>
          <div>
            <label className="block text-[11px] text-[#929BAA] mb-1">
              Limite diário de simulação (R$)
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
          {rgSaved && (
            <p className="text-[11px] text-[#20C997]">Preferência salva e registrada em auditoria.</p>
          )}
        </form>
      </div>

      {/* Demo Transactions */}
      <div className="oxe-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-white">Extrato de Movimentações</h3>
          {transactions.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="px-3 py-1.5 rounded-lg bg-[#111722] border border-white/10 hover:border-[#F5C542]/40 text-xs font-semibold text-[#F5C542] cursor-pointer transition"
            >
              Exportar CSV
            </button>
          )}
        </div>
        {transactions.length === 0 ? (
          <p className="text-xs text-[#929BAA]">Nenhuma movimentação demonstrativa registrada ainda.</p>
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
                {transactions.slice(0, 10).map((tx) => (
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
