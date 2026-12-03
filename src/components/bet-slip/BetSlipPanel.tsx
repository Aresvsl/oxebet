"use client";

import React, { useState } from "react";
import { Trash2, X, ShieldAlert, CheckCircle2, Ticket, Sparkles, Zap, Share2, Check } from "lucide-react";
import { useBetSlip } from "./BetSlipContext";
import { formatBRL, formatOdds } from "@/lib/security/sanitize";

export function BetSlipPanel() {
  const {
    selections,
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
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  function shareSlip() {
    const lines = selections.map(
      (s) => `• ${s.matchTitle} — ${s.selectionLabel} (${formatOdds(s.odds)})`
    );
    const text = `OXEBET Palpite (${formatOdds(totalOdds)}x)\n${lines.join("\n")}\nRetorno Potencial: ${formatBRL(potentialReturnCents)}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedSlip(true);
    setTimeout(() => setCopiedSlip(false), 1800);
  }

  const stakeCents = Math.round((Number(stakeReais.replace(",", ".")) || 0) * 100);
  const impliedProb = totalOdds > 1 ? Math.round((1 / totalOdds) * 100) : 0;
  const hasMultiBoost = ticketType === "multiple" && selections.length >= 3;

  async function handleSubmitDemoBet() {
    if (selections.length === 0 || stakeCents < 100) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const idempotencyKey = `bet-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      const payload = {
        idempotencyKey,
        mode: "demo" as const,
        ticketType: selections.length > 1 ? ticketType : "single",
        stakeCents,
        acceptOddsChange,
        selections: (selections.length > 1 && ticketType === "multiple"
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
      };

      const res = await fetch("/api/bets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({ type: "error", message: data.error || "Erro ao registrar aposta." });
      } else {
        setFeedback({
          type: "success",
          message: `Bilhete ${data.ticket.id.slice(0, 12)}... confirmado! Retorno potencial: ${formatBRL(data.ticket.potentialReturnCents)}.`,
        });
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
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Ticket className="w-4 h-4 text-[#F5C542]" />
          <h2 className="font-bold text-sm tracking-wide text-white">BILHETE</h2>
          {selections.length > 0 && (
            <span className="px-1.5 py-0.5 text-xs font-bold rounded bg-[#F5C542] text-[#090B10]">
              {selections.length}
            </span>
          )}
        </div>
        {selections.length > 0 && (
          <button
            type="button"
            onClick={clearSlip}
            className="text-xs text-[#929BAA] hover:text-[#EF4444] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Limpar
          </button>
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

      {selections.length > 1 && (
        <div className="p-3 border-b border-white/10 grid grid-cols-2 gap-1.5 bg-[#090B10]/50">
          <button
            type="button"
            onClick={() => setTicketType("single")}
            className={`py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
              ticketType === "single"
                ? "bg-[#F5C542] text-[#090B10]"
                : "bg-[#1B2430] text-[#929BAA] hover:text-white"
            }`}
          >
            Simples
          </button>
          <button
            type="button"
            onClick={() => setTicketType("multiple")}
            className={`py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
              ticketType === "multiple"
                ? "bg-[#F5C542] text-[#090B10]"
                : "bg-[#1B2430] text-[#929BAA] hover:text-white"
            }`}
          >
            Múltipla ({selections.length})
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

        {selections.length === 0 ? (
          <div className="text-center py-12 px-4 space-y-2">
            <div className="w-11 h-11 rounded-full bg-[#1B2430] border border-white/10 mx-auto flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[#F5C542]" />
            </div>
            <p className="text-sm font-semibold text-white">Seu bilhete está vazio</p>
            <p className="text-xs text-[#929BAA] leading-relaxed">
              Clique em qualquer odd nos jogos ao vivo ou próximos eventos para montar sua jogada.
            </p>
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
          {hasMultiBoost && (
            <div className="px-3 py-2 rounded-xl bg-[#20C997]/10 border border-[#20C997]/30 flex items-center gap-2 text-[11px] font-bold text-[#20C997]">
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>Múltipla Turbinada (3+ seleções)</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] text-[#929BAA] mb-1">Valor da aposta (R$)</label>
            <div className="flex items-center gap-2">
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
                  className="px-2.5 py-2 rounded-lg bg-[#1B2430] hover:bg-[#253040] text-xs font-mono text-[#929BAA] hover:text-white transition cursor-pointer"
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
            <div className="flex justify-between text-[#929BAA]">
              <span>Odd Total ({impliedProb}% prob.)</span>
              <span className="font-mono font-bold text-[#F5C542]">{formatOdds(totalOdds)}</span>
            </div>
            <div className="flex justify-between text-white font-semibold text-sm">
              <span>Retorno Potencial</span>
              <span className="font-mono text-[#20C997]">{formatBRL(potentialReturnCents)}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={submitting || stakeCents < 100}
              onClick={handleSubmitDemoBet}
              className="flex-1 py-2.5 rounded-xl bg-[#F5C542] hover:bg-[#f7cf5d] disabled:opacity-50 text-[#090B10] font-extrabold text-sm tracking-wide transition cursor-pointer shadow-lg shadow-[#F5C542]/15"
            >
              {submitting ? "Registrando..." : "APOSTAR AGORA"}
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
    </aside>
  );
}
