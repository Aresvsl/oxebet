"use client";

import React, { useEffect, useState } from "react";
import { Users, CopyPlus, Check } from "lucide-react";
import { useBetSlip, type SlipSelection } from "@/components/bet-slip/BetSlipContext";
import { formatBRL, formatOdds } from "@/lib/security/sanitize";
import { Badge } from "@/components/ui/Badge";

interface FeedTicket {
  id: string;
  author: string;
  ticketType: string;
  totalOdds: number;
  stakeCents: number;
  potentialReturnCents: number;
  status: string;
  selections: Array<{
    matchId: string;
    marketId: string;
    selectionId: string;
    matchTitle: string;
    marketName: string;
    selectionLabel: string;
    oddsAtPlacement?: number;
    expectedOdds?: number;
    marketVersion?: number;
  }>;
  createdAt: string;
}

export default function CommunityFeedPage() {
  const { setAllSelections, setMobileSlipOpen } = useBetSlip();
  const [feed, setFeed] = useState<FeedTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/social/feed", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { feed: [] }))
      .then((d) => setFeed(d.feed ?? []))
      .finally(() => setLoading(false));
  }, []);

  function copyTicketToSlip(t: FeedTicket) {
    const mapped: SlipSelection[] = t.selections.map((s) => ({
      matchId: s.matchId,
      marketId: s.marketId,
      selectionId: s.selectionId,
      matchTitle: s.matchTitle,
      marketName: s.marketName,
      selectionLabel: s.selectionLabel,
      odds: s.oddsAtPlacement ?? s.expectedOdds ?? 1.5,
      marketVersion: s.marketVersion ?? 1,
      isDemoData: false,
    }));
    setAllSelections(mapped);
    setCopiedId(t.id);
    setMobileSlipOpen(true);
    setTimeout(() => setCopiedId(null), 1500);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30">
          <Users className="w-5 h-5 text-[#F5C542]" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-white">Comunidade & Copiar Bilhetes</h1>
          <p className="text-xs text-[#929BAA]">
            Veja os palpites recentes da comunidade e copie para o seu bilhete em 1 clique.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="oxe-card rounded-2xl p-6 text-sm text-[#929BAA]">Carregando feed...</div>
      ) : feed.length === 0 ? (
        <div className="oxe-card rounded-2xl p-8 text-center text-sm text-[#929BAA]">
          Nenhum bilhete publicado ainda.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {feed.map((t) => (
            <div key={t.id} className="oxe-card rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">@{t.author}</span>
                <div className="flex items-center gap-2">
                  <Badge variant={t.status === "won" ? "success" : t.status === "lost" ? "danger" : "default"}>
                    {t.status.toUpperCase()}
                  </Badge>
                  <span className="font-mono font-bold text-[#F5C542]">{formatOdds(t.totalOdds)}x</span>
                </div>
              </div>

              <div className="space-y-1.5">
                {t.selections.map((s, idx) => (
                  <div key={idx} className="rounded-xl bg-[#111722] px-3 py-2 flex justify-between text-xs">
                    <div className="min-w-0 pr-2">
                      <p className="text-[#929BAA] truncate">{s.matchTitle}</p>
                      <p className="font-bold text-white">{s.selectionLabel}</p>
                    </div>
                    <span className="font-mono text-[#F5C542] font-bold shrink-0">
                      {formatOdds(s.oddsAtPlacement ?? s.expectedOdds ?? 1.5)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-white/10 text-xs">
                <span className="text-[#929BAA]">
                  Retorno: <strong className="text-[#20C997] font-mono">{formatBRL(t.potentialReturnCents)}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => copyTicketToSlip(t)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5C542] text-[#090B10] font-extrabold cursor-pointer"
                >
                  {copiedId === t.id ? <Check className="w-3.5 h-3.5" /> : <CopyPlus className="w-3.5 h-3.5" />}
                  {copiedId === t.id ? "Copiado!" : "Copiar Bilhete"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
