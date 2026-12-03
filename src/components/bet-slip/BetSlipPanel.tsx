"use client";

import React, { useState } from "react";
import {
  Trash2,
  X,
  ShieldAlert,
  CheckCircle2,
  Ticket,
  Sparkles,
  Zap,
  Share2,
  Check,
  QrCode,
  Target,
  FolderInput,
  Banknote,
} from "lucide-react";
import { useBetSlip, type SlipSelection } from "./BetSlipContext";
import { formatBRL, formatOdds } from "@/lib/security/sanitize";
import type { BetTicketDTO } from "@/modules/betting-engine/types";
import {
  calculateMultiBonusRate,
  calculateSystemCombinations,
} from "@/modules/betting-engine/validator";

export function BetSlipPanel() {
  const {
    selections,
    setAllSelections,
    ticketType,
    setTicketType,
    stakeReais,
    setStakeReais,
    totalOdds,
    potentialReturnCents,
    demoBalanceCents,
    refreshWallet,
    removeSelection,
    clearSlip,
  } = useBetSlip();

  const [submitting, setSubmitting] = useState(false);
  const [acceptOddsChange, setAcceptOddsChange] = useState(true);
  const [copiedSlip, setCopiedSlip] = useState(false);
  const [bookingCode, setBookingCode] = useState<string | null>(null);
  const [importCode, setImportCode] = useState("");
  const [targetMode, setTargetMode] = useState(false);
  const [targetReturnReais, setTargetReturnReais] = useState("100");
  const [minOddsGuard, setMinOddsGuard] = useState("");
  const [panelTab, setPanelTab] = useState<"slip" | "my_bets">("slip");
  const [myBets, setMyBets] = useState<BetTicketDTO[]>([]);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  async function loadMyBets() {
    const res = await fetch("/api/bets", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setMyBets((data.tickets ?? []).slice(0, 8));
    }
  }

  async function executeQuickCashout(ticketId: string) {
    const res = await fetch("/api/bets/cashout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId }),
    });
    if (res.ok) {
      await loadMyBets();
      await refreshWallet();
    }
  }

  const rawStakeCents = Math.round((Number(stakeReais.replace(",", ".")) || 0) * 100);
  const isMultiSingles = ticketType === "single" && selections.length > 1;
  const totalOutlayCents = isMultiSingles ? rawStakeCents * selections.length : rawStakeCents;
  const insufficientBalance = totalOutlayCents > demoBalanceCents;
  const minOddsValue = Number(minOddsGuard.replace(",", "."));
  const belowMinOdds =
    Boolean(minOddsGuard) && !Number.isNaN(minOddsValue) && totalOdds < minOddsValue;

  const bonusRate = calculateMultiBonusRate(selections.length, ticketType);
  const systemCombos =
    ticketType === "system" && selections.length >= 3
      ? calculateSystemCombinations(selections.map((s) => s.odds), 2)
      : [];

  const effectiveReturnCents = isMultiSingles
    ? selections.reduce((acc, s) => acc + Math.round(rawStakeCents * s.odds), 0)
    : ticketType === "system" && systemCombos.length > 0
    ? Math.round(
        (rawStakeCents / systemCombos.length) *
          systemCombos.reduce((acc, pair) => acc + pair[0] * pair[1], 0)
      )
    : Math.round(potentialReturnCents * (1 + bonusRate));

  const bonusCents =
    ticketType === "multiple" && bonusRate > 0
      ? Math.round(potentialReturnCents * bonusRate)
      : 0;
  const netProfitCents = Math.max(0, effectiveReturnCents - totalOutlayCents);
  const impliedProb = totalOdds > 1 ? Math.round((1 / totalOdds) * 100) : 0;

  function applyBankrollPct(pct: number) {
    const divisor = isMultiSingles ? selections.length : 1;
    const amountReais = Math.max(1, Math.floor((demoBalanceCents * pct) / 100 / divisor));
    setStakeReais(String(amountReais));
  }

  function applyTargetReturn(val: string) {
    setTargetReturnReais(val);
    const targetCents = Math.round((Number(val.replace(",", ".")) || 0) * 100);
    if (targetCents > 0 && totalOdds >= 1.01) {
      const neededStakeReais = Math.max(1, Math.ceil(targetCents / totalOdds / 100));
      setStakeReais(String(neededStakeReais));
    }
  }

  async function generateBookingCode() {
    try {
      const res = await fetch("/api/bets/booking-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selections }),
      });
      if (res.ok) {
        const d = await res.json();
        setBookingCode(d.code);
        navigator.clipboard?.writeText(d.code).catch(() => {});
        return;
      }
    } catch {
      // fallback
    }
    const code = `OXE-${selections.length}X-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    setBookingCode(code);
    navigator.clipboard?.writeText(code).catch(() => {});
  }

  async function loadBookingCode() {
    const clean = importCode.trim().toUpperCase();
    if (!clean) return;
    try {
      const res = await fetch(`/api/bets/booking-code?code=${encodeURIComponent(clean)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const d = await res.json();
        if (Array.isArray(d.selections) && d.selections.length > 0) {
          setAllSelections(d.selections as SlipSelection[]);
          setImportCode("");
          setFeedback({ type: "success", message: `Bilhete ${clean} carregado (${d.selections.length} seleções).` });
          return;
        }
      }
    } catch {
      // fallback
    }
    setFeedback({ type: "error", message: `Código ${clean} não encontrado.` });
  }

  function shareSlip() {
    const lines = selections.map(
      (s) => `• ${s.matchTitle} — ${s.selectionLabel} (${formatOdds(s.odds)})`
    );
    const text = `OXEBET Palpite (${ticketType.toUpperCase()} • ${formatOdds(totalOdds)}x)\n${lines.join("\n")}\nRetorno Potencial: ${formatBRL(effectiveReturnCents)}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedSlip(true);
    setTimeout(() => setCopiedSlip(false), 1800);
  }

  async function handleSubmitBet() {
    if (selections.length === 0 || rawStakeCents < 100 || insufficientBalance) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      if (isMultiSingles) {
        // Place each selection as an independent single ticket
        const results = await Promise.all(
          selections.map(async (sel, idx) => {
            const res = await fetch("/api/bets", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                idempotencyKey: `bet-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 8)}`,
                mode: "demo",
                ticketType: "single",
                stakeCents: rawStakeCents,
                acceptOddsChange,
                selections: [
                  {
                    matchId: sel.matchId,
                    marketId: sel.marketId,
                    selectionId: sel.selectionId,
                    matchTitle: sel.matchTitle,
                    marketName: sel.marketName,
                    selectionLabel: sel.selectionLabel,
                    expectedOdds: sel.odds,
                    marketVersion: sel.marketVersion,
                  },
                ],
              }),
            });
            return { ok: res.ok, data: await res.json() };
          })
        );

        const okCount = results.filter((r) => r.ok).length;
        if (okCount === 0) {
          setFeedback({ type: "error", message: results[0]?.data?.error || "Erro ao registrar bilhetes." });
        } else {
          setFeedback({
            type: "success",
            message: `${okCount} bilhete(s) simples confirmado(s)! Total investido: ${formatBRL(totalOutlayCents)}.`,
          });
          setBookingCode(null);
          clearSlip();
          await refreshWallet();
        }
        return;
      }

      const resolvedType = selections.length > 1 ? ticketType : "single";
      const res = await fetch("/api/bets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: `bet-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          mode: "demo",
          ticketType: resolvedType,
          stakeCents: rawStakeCents,
          acceptOddsChange,
          selections: (selections.length > 1 && resolvedType !== "single"
            ? selections
            : [selections[0]]
          ).map((s) => ({
            matchId: s.matchId,
            marketId: s.marketId,
            selectionId: s.selectionId,
            matchTitle: s.matchTitle,
            marketName: s.marketName,
            selectionLabel: s.selectionLabel,
            expectedOdds: s.odds,
            marketVersion: s.marketVersion,
          })),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({ type: "error", message: data.error || "Erro ao registrar aposta." });
      } else {
        setFeedback({
          type: "success",
          message: `Bilhete ${data.ticket.id.slice(0, 12)}... confirmado! Retorno potencial: ${formatBRL(data.ticket.potentialReturnCents)}.`,
        });
        setBookingCode(null);
        clearSlip();
        await refreshWallet();
      }
    } catch {
      setFeedback({ type: "error", message: "Falha de conexão ao enviar bilhete." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <aside className="flex flex-col h-full bg-[#111722] border-l border-white/10">
      {/* Top Switcher: Bilhete | Minhas Apostas */}
      <div className="grid grid-cols-2 border-b border-white/10 bg-[#090B10]/80">
        <button
          type="button"
          onClick={() => setPanelTab("slip")}
          className={`py-3 text-xs font-extrabold tracking-wide border-b-2 transition cursor-pointer ${
            panelTab === "slip"
              ? "border-[#F5C542] text-[#F5C542]"
              : "border-transparent text-[#929BAA] hover:text-white"
          }`}
        >
          BILHETE {selections.length > 0 ? `(${selections.length})` : ""}
        </button>
        <button
          type="button"
          onClick={() => {
            setPanelTab("my_bets");
            void loadMyBets();
          }}
          className={`py-3 text-xs font-extrabold tracking-wide border-b-2 transition cursor-pointer ${
            panelTab === "my_bets"
              ? "border-[#F5C542] text-[#F5C542]"
              : "border-transparent text-[#929BAA] hover:text-white"
          }`}
        >
          MINHAS APOSTAS
        </button>
      </div>

      {panelTab === "my_bets" ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {myBets.length === 0 ? (
            <p className="text-xs text-[#929BAA] text-center py-10">
              Nenhuma aposta registrada ainda.
            </p>
          ) : (
            myBets.map((t) => (
              <div key={t.id} className="oxe-card rounded-xl p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-[#929BAA]">{t.id.slice(0, 12)}...</span>
                  <span className="font-bold text-[#F5C542] uppercase text-[10px]">{t.status}</span>
                </div>
                <div className="flex justify-between text-[#929BAA]">
                  <span>Aposta: <strong className="text-white font-mono">{formatBRL(t.stakeCents)}</strong></span>
                  <span>Retorno: <strong className="text-[#20C997] font-mono">{formatBRL(t.potentialReturnCents)}</strong></span>
                </div>
                {t.status === "pending" && (
                  <button
                    type="button"
                    onClick={() => executeQuickCashout(t.id)}
                    className="w-full py-1.5 rounded-lg bg-[#F5C542] text-[#090B10] font-extrabold text-[11px] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Banknote className="w-3.5 h-3.5" />
                    Cash Out ({formatBRL(Math.max(100, Math.round(t.stakeCents * 0.88)))})
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <>
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Ticket className="w-4 h-4 text-[#F5C542]" />
          <h2 className="font-bold text-sm tracking-wide text-white">CONSTRUIR BILHETE</h2>
        </div>
        {selections.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={generateBookingCode}
              title="Gerar código do bilhete"
              className="text-xs text-[#929BAA] hover:text-[#F5C542] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={clearSlip}
              className="text-xs text-[#929BAA] hover:text-[#EF4444] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpar
            </button>
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[#090B10]/60 border-b border-white/10 flex items-center justify-between gap-2">
        <span className="text-[11px] uppercase tracking-wider text-[#929BAA] font-semibold">
          Saldo disponível
        </span>
        <span className="text-xs text-[#20C997] font-mono font-bold">
          {formatBRL(demoBalanceCents)}
        </span>
      </div>

      {selections.length > 1 && ticketType === "bet_builder" && (
        <div className="px-4 py-2 border-b border-white/10 bg-[#F5C542]/10 flex items-center justify-between text-xs">
          <span className="font-extrabold text-[#F5C542] tracking-wide">
            CRIAR APOSTA (BET BUILDER)
          </span>
          <span className="font-mono font-bold text-white">{selections.length} mercados</span>
        </div>
      )}

      {selections.length > 1 && ticketType !== "bet_builder" && (
        <div className="p-2.5 border-b border-white/10 grid grid-cols-3 gap-1.5 bg-[#090B10]/50">
          <button
            type="button"
            onClick={() => setTicketType("single")}
            className={`py-1.5 text-[11px] font-bold rounded-lg transition cursor-pointer ${
              ticketType === "single"
                ? "bg-[#F5C542] text-[#090B10]"
                : "bg-[#1B2430] text-[#929BAA] hover:text-white"
            }`}
          >
            Simples ({selections.length})
          </button>
          <button
            type="button"
            onClick={() => setTicketType("multiple")}
            className={`py-1.5 text-[11px] font-bold rounded-lg transition cursor-pointer ${
              ticketType === "multiple"
                ? "bg-[#F5C542] text-[#090B10]"
                : "bg-[#1B2430] text-[#929BAA] hover:text-white"
            }`}
          >
            Múltipla ({selections.length})
          </button>
          <button
            type="button"
            disabled={selections.length < 3}
            onClick={() => setTicketType("system")}
            className={`py-1.5 text-[11px] font-bold rounded-lg transition cursor-pointer disabled:opacity-40 ${
              ticketType === "system"
                ? "bg-[#F5C542] text-[#090B10]"
                : "bg-[#1B2430] text-[#929BAA] hover:text-white"
            }`}
          >
            Sistema 2/{selections.length}
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
              feedback.type === "success"
                ? "bg-[#20C997]/10 border-[#20C997]/30 text-[#20C997]"
                : "bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {bookingCode && (
          <div className="p-2.5 rounded-xl bg-[#F5C542]/10 border border-[#F5C542]/30 text-xs flex items-center justify-between text-[#F5C542]">
            <span>Código copiado:</span>
            <strong className="font-mono">{bookingCode}</strong>
          </div>
        )}

        {selections.length === 0 ? (
          <div className="text-center py-8 px-3 space-y-4">
            <div className="w-11 h-11 rounded-full bg-[#1B2430] border border-white/10 mx-auto flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[#F5C542]" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-white">Seu bilhete está vazio</p>
              <p className="text-xs text-[#929BAA] leading-relaxed">
                Clique em qualquer odd nos jogos para montar sua jogada ou carregue um código.
              </p>
            </div>
            <div className="flex gap-1.5 pt-2">
              <input
                type="text"
                value={importCode}
                onChange={(e) => setImportCode(e.target.value)}
                placeholder="Código OXE-..."
                className="flex-1 bg-[#1B2430] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
              />
              <button
                type="button"
                onClick={loadBookingCode}
                title="Carregar bilhete por código"
                className="px-3 py-2 rounded-xl bg-[#1B2430] border border-white/15 hover:border-[#F5C542]/40 text-[#F5C542] cursor-pointer"
              >
                <FolderInput className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          selections.map((sel) => (
            <div key={sel.selectionId} className="oxe-card rounded-xl p-3 space-y-1.5 relative group">
              <button
                type="button"
                onClick={() => removeSelection(sel.selectionId)}
                aria-label="Remover seleção"
                className="absolute top-2.5 right-2.5 text-[#929BAA] hover:text-[#EF4444] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <p className="text-[11px] text-[#929BAA] pr-5 truncate">{sel.matchTitle}</p>
              <p className="text-xs text-white/80">{sel.marketName}</p>
              <div className="flex items-center justify-between pt-1">
                <span className="text-sm font-bold text-white">{sel.selectionLabel}</span>
                <span className="px-2 py-0.5 rounded bg-[#090B10] border border-[#F5C542]/30 text-[#F5C542] font-mono text-xs font-bold">
                  {formatOdds(sel.odds)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {selections.length > 0 && (
        <div className="p-4 border-t border-white/10 bg-[#090B10]/70 space-y-3">
          {bonusRate > 0 && (
            <div className="px-3 py-2 rounded-xl bg-[#20C997]/10 border border-[#20C997]/30 flex items-center justify-between text-[11px] font-bold text-[#20C997]">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 shrink-0" />
                Bônus Múltipla +{Math.round(bonusRate * 100)}%
              </span>
              <span className="font-mono">+{formatBRL(bonusCents)}</span>
            </div>
          )}

          {ticketType === "system" && systemCombos.length > 0 && (
            <div className="px-3 py-2 rounded-xl bg-[#F5C542]/10 border border-[#F5C542]/30 text-[11px] text-[#F5C542] flex justify-between">
              <span>{systemCombos.length} combinações (Duplas)</span>
              <span className="font-mono">{formatBRL(Math.round(rawStakeCents / systemCombos.length))}/aposta</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => setTargetMode((prev) => !prev)}
              className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                targetMode ? "text-[#F5C542]" : "text-[#929BAA] hover:text-white"
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              {targetMode ? "Retorno Alvo (Ativo)" : "Retorno Alvo"}
            </button>
            <input
              type="number"
              step="0.1"
              min="1.01"
              value={minOddsGuard}
              onChange={(e) => setMinOddsGuard(e.target.value)}
              placeholder="Odd mín."
              className="w-20 bg-[#1B2430] border border-white/10 rounded-lg px-2 py-1 text-[11px] font-mono text-white"
            />
          </div>

          {targetMode && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#929BAA] whitespace-nowrap">Quero ganhar (R$):</span>
              <input
                type="number"
                min={5}
                value={targetReturnReais}
                onChange={(e) => applyTargetReturn(e.target.value)}
                className="w-full bg-[#1B2430] border border-[#F5C542]/40 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] text-[#929BAA]">
                {isMultiSingles ? `Valor por bilhete (${selections.length}x)` : "Valor da aposta (R$)"}
              </label>
              <div className="flex gap-1">
                {[
                  { label: "2%", pct: 0.02 },
                  { label: "5%", pct: 0.05 },
                  { label: "10%", pct: 0.1 },
                ].map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => applyBankrollPct(b.pct)}
                    className="px-1.5 py-0.5 rounded bg-[#1B2430] hover:bg-[#253040] text-[10px] font-mono text-[#20C997] cursor-pointer"
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                step={1}
                value={stakeReais}
                onChange={(e) => setStakeReais(e.target.value)}
                className="w-full bg-[#1B2430] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#F5C542]"
              />
              {[10, 50, 100].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setStakeReais(String(preset))}
                  className="px-2 py-2 rounded-lg bg-[#1B2430] hover:bg-[#253040] text-xs font-mono text-[#929BAA] hover:text-white transition cursor-pointer"
                >
                  +{preset}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-[11px] text-[#929BAA] cursor-pointer">
            <input
              type="checkbox"
              checked={acceptOddsChange}
              onChange={(e) => setAcceptOddsChange(e.target.checked)}
              className="accent-[#F5C542]"
            />
            <span>Aceitar variações de odds automaticamente</span>
          </label>

          <div className="space-y-1 text-xs">
            {isMultiSingles && (
              <div className="flex justify-between text-[#929BAA]">
                <span>Total Investido ({selections.length} bilhetes)</span>
                <span className="font-mono text-white">{formatBRL(totalOutlayCents)}</span>
              </div>
            )}
            {!isMultiSingles && (
              <div className="flex justify-between text-[#929BAA]">
                <span>Odd Total ({impliedProb}% prob.)</span>
                <span className="font-mono font-bold text-[#F5C542]">{formatOdds(totalOdds)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#929BAA]">
              <span>Lucro Líquido Est.</span>
              <span className="font-mono text-white">{formatBRL(netProfitCents)}</span>
            </div>
            <div className="flex justify-between text-white font-semibold text-sm">
              <span>Retorno Potencial</span>
              <span className="font-mono text-[#20C997]">{formatBRL(effectiveReturnCents)}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={submitting || rawStakeCents < 100 || insufficientBalance || belowMinOdds}
              onClick={handleSubmitBet}
              className="flex-1 py-2.5 rounded-xl bg-[#F5C542] hover:bg-[#f7cf5d] disabled:opacity-50 text-[#090B10] font-extrabold text-sm tracking-wide transition cursor-pointer shadow-lg shadow-[#F5C542]/15"
            >
              {insufficientBalance
                ? "SALDO INSUFICIENTE"
                : belowMinOdds
                ? `ODD ABAIXO DE ${minOddsGuard}`
                : submitting
                ? "Registrando..."
                : isMultiSingles
                ? `APOSTAR ${selections.length} SIMPLES`
                : "APOSTAR AGORA"}
            </button>
            <button
              type="button"
              onClick={shareSlip}
              title="Copiar e compartilhar palpite"
              className="px-3 py-2.5 rounded-xl bg-[#1B2430] hover:bg-[#253141] border border-white/10 text-white transition cursor-pointer"
            >
              {copiedSlip ? <Check className="w-4 h-4 text-[#20C997]" /> : <Share2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}
      </>
      )}
    </aside>
  );
}
