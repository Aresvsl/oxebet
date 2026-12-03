"use client";

import React, { useCallback, useEffect, useState } from "react";
import { History, CheckCircle2, XCircle, Ban } from "lucide-react";
import type { BetTicketDTO } from "@/modules/betting-engine/types";
import { formatBRL, formatOdds } from "@/lib/security/sanitize";
import { Badge } from "@/components/ui/Badge";
import { useBetSlip } from "@/components/bet-slip/BetSlipContext";

export default function HistoryPage() {
  const [tickets, setTickets] = useState<BetTicketDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const { refreshWallet } = useBetSlip();

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bets", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setTickets(data.tickets ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  async function handleSettle(ticketId: string, outcome: "won" | "lost" | "void") {
    const res = await fetch("/api/bets/settle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId, outcome, reason: "Liquidação demonstrativa" }),
    });
    if (res.ok) {
      await loadTickets();
      await refreshWallet();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30">
            <History className="w-5 h-5 text-[#F5C542]" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white">Histórico de Apostas</h1>
            <p className="text-xs text-[#929BAA]">
              Acompanhe seus bilhetes registrados e liquidações no motor de apostas.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="oxe-card rounded-2xl p-6 text-sm text-[#929BAA]">Carregando histórico...</div>
      ) : tickets.length === 0 ? (
        <div className="oxe-card rounded-2xl p-8 text-center text-sm text-[#929BAA]">
          Você ainda não simulou nenhum bilhete nesta sessão. Selecione uma odd na página inicial!
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="oxe-card rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#929BAA]">{t.id}</span>
                  <Badge
                    variant={
                      t.status === "won"
                        ? "success"
                        : t.status === "lost"
                        ? "danger"
                        : t.status === "void"
                        ? "warning"
                        : "default"
                    }
                  >
                    {t.status.toUpperCase()}
                  </Badge>
                </div>
                <span className="text-xs text-[#929BAA]">
                  {new Date(t.createdAt).toLocaleString("pt-BR")}
                </span>
              </div>

              <div className="space-y-1.5">
                {t.selections.map((s) => (
                  <div
                    key={s.selectionId}
                    className="flex items-center justify-between text-xs bg-[#111722] rounded-xl px-3 py-2"
                  >
                    <div>
                      <p className="text-[#929BAA]">{s.matchTitle}</p>
                      <p className="font-bold text-white">
                        {s.marketName}: {s.selectionLabel}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#F5C542]">
                      {formatOdds(s.oddsAtPlacement)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-white/10 text-xs">
                <div className="flex items-center gap-4">
                  <span className="text-[#929BAA]">
                    Valor: <strong className="text-white font-mono">{formatBRL(t.stakeCents)}</strong>
                  </span>
                  <span className="text-[#929BAA]">
                    Odd Total: <strong className="text-[#F5C542] font-mono">{formatOdds(t.totalOdds)}</strong>
                  </span>
                  <span className="text-[#929BAA]">
                    Retorno:{" "}
                    <strong className="text-[#20C997] font-mono">
                      {formatBRL(t.potentialReturnCents)}
                    </strong>
                  </span>
                </div>

                {t.status === "pending" && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSettle(t.id, "won")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#20C997]/15 text-[#20C997] hover:bg-[#20C997]/25 font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Ganha
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSettle(t.id, "lost")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EF4444]/15 text-[#EF4444] hover:bg-[#EF4444]/25 font-semibold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Perdida
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSettle(t.id, "void")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5C542]/15 text-[#F5C542] hover:bg-[#F5C542]/25 font-semibold cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" /> Anular
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
