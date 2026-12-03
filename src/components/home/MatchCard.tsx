"use client";

import React from "react";
import { motion } from "framer-motion";
import { Star, Lock } from "lucide-react";
import type { MatchDTO } from "@/modules/sports-engine/types";
import { useBetSlip } from "@/components/bet-slip/BetSlipContext";
import { Badge } from "@/components/ui/Badge";
import { formatOdds } from "@/lib/security/sanitize";

function TeamCrest({ shortName, color }: { shortName: string; color: string }) {
  return (
    <div
      className="w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-extrabold border border-white/15 shrink-0"
      style={{ backgroundColor: `${color}20`, color }}
    >
      {shortName}
    </div>
  );
}

export function MatchCard({ match }: { match: MatchDTO }) {
  const { toggleSelection, isSelected, favorites, toggleFavorite } = useBetSlip();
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
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="oxe-card rounded-2xl p-4 space-y-3.5 hover:border-[#F5C542]/30 transition-colors"
    >
      {/* Top Bar: League + Status + Demo + Favorite */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-semibold text-[#929BAA] truncate">
            {match.sportName} • {match.leagueName}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isLive ? (
            <Badge variant="live">
              AO VIVO {match.matchClock ? `• ${match.matchClock}` : ""}
            </Badge>
          ) : (
            <span className="text-[11px] font-mono text-[#929BAA]">{kickoffLabel}</span>
          )}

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
            <TeamCrest
              shortName={match.homeTeam.shortName}
              color={match.homeTeam.badgeColor}
            />
            <span className="font-bold text-sm text-white truncate">
              {match.homeTeam.name}
            </span>
          </div>
          {isLive && (
            <span className="font-mono font-extrabold text-base text-[#F5C542]">
              {match.homeScore}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamCrest
              shortName={match.awayTeam.shortName}
              color={match.awayTeam.badgeColor}
            />
            <span className="font-bold text-sm text-white truncate">
              {match.awayTeam.name}
            </span>
          </div>
          {isLive && (
            <span className="font-mono font-extrabold text-base text-[#F5C542]">
              {match.awayScore}
            </span>
          )}
        </div>
      </div>

      {/* Primary Market Selections */}
      {primaryMarket && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[10px] text-[#929BAA]">
            <span>{primaryMarket.name}</span>
            <span>Fonte: {match.dataSource}</span>
          </div>
          <div
            className={`grid gap-2 ${
              primaryMarket.selections.length === 2 ? "grid-cols-2" : "grid-cols-3"
            }`}
          >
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
                      ? "bg-[#F5C542] border-[#F5C542] text-[#090B10]"
                      : "bg-[#111722] border-white/10 hover:border-[#F5C542]/50 text-white"
                  }`}
                >
                  <span className="text-[11px] font-medium truncate opacity-90">
                    {sel.label}
                  </span>
                  {disabled ? (
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <span
                      className={`font-mono text-xs font-extrabold shrink-0 ${
                        selected ? "text-[#090B10]" : "text-[#F5C542]"
                      }`}
                    >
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
  );
}
