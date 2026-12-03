"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Star, Lock, BarChart2, X } from "lucide-react";
import type { MatchDTO } from "@/modules/sports-engine/types";
import { useBetSlip } from "@/components/bet-slip/BetSlipContext";
import { Badge } from "@/components/ui/Badge";
import { formatOdds } from "@/lib/security/sanitize";

function TeamCrest({ shortName, color }: { shortName: string; color: string }) {
  return (
    <div className="relative w-8 h-8 shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 32 32" className="w-8 h-8 drop-shadow-sm" aria-hidden="true">
        <path
          d="M16 2L28 6.5V15.5C28 22.8 22.8 28.2 16 30C9.2 28.2 4 22.8 4 15.5V6.5L16 2Z"
          fill={`${color}24`}
          stroke={color}
          strokeOpacity="0.7"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-[9px] font-extrabold tracking-tight"
        style={{ color }}
      >
        {shortName}
      </span>
    </div>
  );
}

export function MatchCard({ match }: { match: MatchDTO }) {
  const { toggleSelection, isSelected, favorites, toggleFavorite } = useBetSlip();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [pollVote, setPollVote] = useState<string | null>(null);

  const isFav = favorites.includes(match.id);
  const primaryMarket = match.markets[0];
  const matchTitle = `${match.homeTeam.name} vs ${match.awayTeam.name}`;
  const isLive = match.status === "live" || match.status === "halftime";

  const kickoffLabel = new Date(match.startsAt).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="oxe-card rounded-2xl p-4 space-y-3.5 hover:border-[#F5C542]/35 transition-colors"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-semibold text-[#929BAA] truncate">
              {match.sportName} • {match.leagueName}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isLive ? (
              <Badge variant="live">
                AO VIVO {match.matchClock ? `• ${match.matchClock}` : ""}
              </Badge>
            ) : (
              <span className="text-[11px] font-mono text-[#929BAA]">{kickoffLabel}</span>
            )}

            <button
              type="button"
              onClick={() => setDetailsOpen(true)}
              title="Ver probabilidades e mercados"
              className="p-1 rounded-lg text-[#929BAA] hover:text-[#20C997] transition cursor-pointer"
            >
              <BarChart2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => toggleFavorite(match.id)}
              aria-label="Favoritar partida"
              className={`p-1 rounded-lg transition cursor-pointer ${
                isFav ? "text-[#F5C542]" : "text-[#929BAA] hover:text-white"
              }`}
            >
              <Star className="w-4 h-4" fill={isFav ? "#F5C542" : "none"} />
            </button>
          </div>
        </div>

        {/* Teams & Score */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <TeamCrest shortName={match.homeTeam.shortName} color={match.homeTeam.badgeColor} />
              <span className="font-bold text-sm text-white truncate">{match.homeTeam.name}</span>
            </div>
            {isLive && (
              <span className="font-mono font-extrabold text-base text-[#F5C542]">{match.homeScore}</span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <TeamCrest shortName={match.awayTeam.shortName} color={match.awayTeam.badgeColor} />
              <span className="font-bold text-sm text-white truncate">{match.awayTeam.name}</span>
            </div>
            {isLive && (
              <span className="font-mono font-extrabold text-base text-[#F5C542]">{match.awayScore}</span>
            )}
          </div>
        </div>

        {/* Primary Market Selections */}
        {primaryMarket && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[10px] text-[#929BAA]">
              <span>{primaryMarket.name}</span>
              {match.markets.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setDetailsOpen(true)}
                  className="text-[#20C997] font-bold hover:underline cursor-pointer"
                >
                  Criar Aposta (+{match.markets.length - 1} mercados)
                </button>
              ) : (
                <span>{match.leagueCountry}</span>
              )}
            </div>
            <div className={`grid gap-2 ${primaryMarket.selections.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
              {primaryMarket.selections.map((sel) => {
                const selected = isSelected(sel.id);
                const disabled = sel.isSuspended || primaryMarket.status !== "open";

                return (
                  <button
                    key={sel.id}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      toggleSelection({
                        matchId: match.id,
                        marketId: primaryMarket.id,
                        selectionId: sel.id,
                        matchTitle,
                        marketName: primaryMarket.name,
                        selectionLabel: sel.label,
                        odds: sel.odds,
                        marketVersion: primaryMarket.version,
                        isDemoData: match.isDemoData,
                      })
                    }
                    className={`px-2.5 py-2 rounded-xl border text-left transition flex items-center justify-between gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      selected
                        ? "bg-[#F5C542] border-[#F5C542] text-[#090B10] shadow-md shadow-[#F5C542]/20"
                        : "bg-[#111722] border-white/10 hover:border-[#F5C542]/50 text-white"
                    }`}
                  >
                    <span className="text-[11px] font-medium truncate opacity-90">{sel.label}</span>
                    {disabled ? (
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <span className={`font-mono text-xs font-extrabold shrink-0 ${selected ? "text-[#090B10]" : "text-[#F5C542]"}`}>
                        {formatOdds(sel.odds)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </motion.article>

      {/* Match Details & Implied Probability Modal */}
      {detailsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="oxe-card rounded-2xl max-w-lg w-full p-5 space-y-4 relative">
            <button
              type="button"
              onClick={() => setDetailsOpen(false)}
              aria-label="Fechar detalhes"
              className="absolute top-4 right-4 text-[#929BAA] hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#F5C542]">
                Criar Aposta (Bet Builder) • {match.leagueName}
              </span>
              <h3 className="text-lg font-extrabold text-white mt-0.5">{matchTitle}</h3>
              <p className="text-xs text-[#929BAA]">
                Combine seleções de mercados diferentes desta partida no seu bilhete.
              </p>
            </div>

            {match.markets.map((mkt) => (
              <div key={mkt.id} className="rounded-xl bg-[#111722] border border-white/10 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-white">{mkt.name} — Probabilidade Implícita</p>
                <div className="space-y-2">
                  {mkt.selections.map((sel) => {
                    const prob = Math.min(99, Math.round((1 / sel.odds) * 100));
                    const selected = isSelected(sel.id);
                    return (
                      <button
                        key={sel.id}
                        type="button"
                        onClick={() =>
                          toggleSelection({
                            matchId: match.id,
                            marketId: mkt.id,
                            selectionId: sel.id,
                            matchTitle,
                            marketName: mkt.name,
                            selectionLabel: sel.label,
                            odds: sel.odds,
                            marketVersion: mkt.version,
                            isDemoData: match.isDemoData,
                          })
                        }
                        className="w-full text-left space-y-1 text-xs p-2 rounded-lg hover:bg-white/5 transition cursor-pointer"
                      >
                        <div className="flex justify-between">
                          <span className={selected ? "text-[#F5C542] font-bold" : "text-white font-medium"}>
                            {sel.label} {selected ? "✓" : ""}
                          </span>
                          <span className="font-mono text-[#F5C542] font-bold">
                            {formatOdds(sel.odds)} ({prob}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#F5C542] to-[#20C997]"
                            style={{ width: `${prob}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Community Poll */}
            <div className="rounded-xl bg-[#111722] border border-white/10 p-3.5 space-y-2">
              <p className="text-xs font-bold text-white">Enquete da Torcida — Quem vence?</p>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[match.homeTeam.shortName, "Empate", match.awayTeam.shortName].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setPollVote(opt)}
                    className={`py-1.5 rounded-lg border font-bold cursor-pointer transition ${
                      pollVote === opt
                        ? "bg-[#F5C542] border-[#F5C542] text-[#090B10]"
                        : "bg-[#1B2430] border-white/10 text-white hover:border-[#F5C542]/40"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {pollVote && (
                <p className="text-[11px] text-[#20C997]">
                  Voto registrado em <strong>{pollVote}</strong>!
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
