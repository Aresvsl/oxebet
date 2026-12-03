"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, RefreshCw, Sparkles, LayoutGrid, List } from "lucide-react";
import type { MatchDTO } from "@/modules/sports-engine/types";
import { MatchCard } from "./MatchCard";
import { DemoModeBanner } from "./DemoModeBanner";
import { MatchCardSkeleton } from "@/components/ui/Skeleton";
import { SportIcon } from "@/components/brand/SportIcons";
import { useBetSlip } from "@/components/bet-slip/BetSlipContext";
import { formatOdds } from "@/lib/security/sanitize";

const SPORT_TABS = [
  { slug: "all", label: "Todos" },
  { slug: "futebol", label: "Futebol" },
  { slug: "basquete", label: "Basquete" },
  { slug: "mma", label: "MMA / UFC" },
  { slug: "boxe", label: "Boxe" },
  { slug: "nfl", label: "NFL" },
  { slug: "hoquei", label: "Hóquei" },
  { slug: "handebol", label: "Handebol" },
  { slug: "tenis", label: "Tênis" },
  { slug: "volei", label: "Vôlei" },
  { slug: "esports", label: "eSports" },
];

export function SportsFeed({
  initialSport = "all",
  onlyLive = false,
  onlyFavorites = false,
}: {
  initialSport?: string;
  onlyLive?: boolean;
  onlyFavorites?: boolean;
}) {
  const { toggleSelection, clearSlip, isSelected } = useBetSlip();
  const [sport, setSport] = useState(initialSport);
  const [search, setSearch] = useState("");
  const [oddsFilter, setOddsFilter] = useState<"all" | "favorites_low" | "underdogs" | "soon">("all");
  const [viewMode, setViewMode] = useState<"cards" | "grid">("cards");
  const [matches, setMatches] = useState<MatchDTO[]>([]);
  const [isDemoData, setIsDemoData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadMatches = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      try {
        const params = new URLSearchParams();
        if (sport !== "all") params.set("sport", sport);
        if (onlyLive) params.set("status", "live");
        const res = await fetch(`/api/sports/matches?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          setMatches(data.matches ?? []);
          setIsDemoData(Boolean(data.isDemoData));
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [sport, onlyLive]
  );

  useEffect(() => {
    void loadMatches(false);
    const interval = setInterval(() => {
      void loadMatches(true);
    }, 60_000);
    return () => clearInterval(interval);
  }, [loadMatches]);

  let filteredMatches = onlyFavorites
    ? matches.filter((m) => {
        try {
          const favs = JSON.parse(localStorage.getItem("oxebet_favorites") || "[]") as string[];
          return favs.includes(m.id);
        } catch {
          return false;
        }
      })
    : matches;

  if (search.trim()) {
    const q = search.toLowerCase();
    filteredMatches = filteredMatches.filter(
      (m) =>
        m.homeTeam.name.toLowerCase().includes(q) ||
        m.awayTeam.name.toLowerCase().includes(q) ||
        m.leagueName.toLowerCase().includes(q)
    );
  }

  if (oddsFilter === "favorites_low") {
    filteredMatches = filteredMatches.filter((m) =>
      m.markets[0]?.selections.some((s) => s.odds <= 1.8)
    );
  } else if (oddsFilter === "underdogs") {
    filteredMatches = filteredMatches.filter((m) =>
      m.markets[0]?.selections.some((s) => s.odds >= 3.0)
    );
  } else if (oddsFilter === "soon") {
    const threeHoursFromNow = Date.now() + 3 * 3_600_000;
    filteredMatches = filteredMatches.filter(
      (m) => new Date(m.startsAt).getTime() <= threeHoursFromNow
    );
  }

  function generateQuickMulti() {
    const eligible = filteredMatches.filter((m) => m.markets[0]?.selections.length);
    if (eligible.length === 0) return;
    clearSlip();
    for (const m of eligible.slice(0, 3)) {
      const mkt = m.markets[0];
      const best = [...mkt.selections].sort((a, b) => a.odds - b.odds)[0];
      if (best) {
        toggleSelection({
          matchId: m.id,
          marketId: mkt.id,
          selectionId: best.id,
          matchTitle: `${m.homeTeam.name} vs ${m.awayTeam.name}`,
          marketName: mkt.name,
          selectionLabel: best.label,
          odds: best.odds,
          marketVersion: mkt.version,
          isDemoData: m.isDemoData,
        });
      }
    }
  }

  const liveMatches = filteredMatches.filter((m) => m.status === "live" || m.status === "halftime");
  const upcomingMatches = filteredMatches.filter((m) => m.status === "scheduled");

  return (
    <div className="space-y-5">
      <DemoModeBanner isDemoData={isDemoData} />

      {/* Search + Sport Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {initialSport === "all" ? (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {SPORT_TABS.map((tab) => {
              const active = sport === tab.slug;
              return (
                <button
                  key={tab.slug}
                  type="button"
                  onClick={() => setSport(tab.slug)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                    active
                      ? "bg-[#F5C542] text-[#090B10] border-[#F5C542] shadow-md shadow-[#F5C542]/15"
                      : "bg-[#111722] text-[#929BAA] border-white/10 hover:text-white"
                  }`}
                >
                  {tab.slug !== "all" && <SportIcon slug={tab.slug} className="w-4 h-4" />}
                  {tab.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div />
        )}

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={generateQuickMulti}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30 hover:bg-[#F5C542]/25 text-xs font-bold text-[#F5C542] transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Múltipla 3x
          </button>
          <select
            aria-label="Filtrar por faixa de odds"
            value={oddsFilter}
            onChange={(e) => setOddsFilter(e.target.value as "all" | "favorites_low" | "underdogs" | "soon")}
            className="bg-[#111722] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-[#929BAA] focus:outline-none"
          >
            <option value="all">Todas Odds</option>
            <option value="soon">Começando em Breve (3h)</option>
            <option value="favorites_low">Favoritos (≤ 1.80)</option>
            <option value="underdogs">Zebras (≥ 3.00)</option>
          </select>
          <div className="relative w-full sm:w-48 order-first sm:order-none">
            <Search className="w-3.5 h-3.5 text-[#929BAA] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar time ou liga..."
              className="w-full bg-[#111722] border border-white/10 focus:border-[#F5C542]/50 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder:text-[#929BAA] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setViewMode((v) => (v === "cards" ? "grid" : "cards"))}
            title={viewMode === "cards" ? "Modo Grade Compacta" : "Modo Cards"}
            className="p-2 rounded-xl bg-[#111722] border border-white/10 hover:border-[#F5C542]/40 text-[#929BAA] hover:text-[#F5C542] transition cursor-pointer"
          >
            {viewMode === "cards" ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => loadMatches(true)}
            title="Atualizar cotações"
            className="p-2 rounded-xl bg-[#111722] border border-white/10 hover:border-[#F5C542]/40 text-[#929BAA] hover:text-[#F5C542] transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-[#F5C542]" : ""}`} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <MatchCardSkeleton />
          <MatchCardSkeleton />
          <MatchCardSkeleton />
          <MatchCardSkeleton />
        </div>
      ) : (
        <>
          {liveMatches.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] animate-pulse" />
                <h2 className="text-lg font-extrabold tracking-tight text-white">
                  Jogos Ao Vivo
                </h2>
                <span className="text-xs font-mono text-[#929BAA]">({liveMatches.length})</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {liveMatches.map((m) => (
                  <MatchCard key={m.id} match={m} />
                ))}
              </div>
            </section>
          )}

          {!onlyLive && upcomingMatches.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-extrabold tracking-tight text-white">
                Próximos Jogos ({upcomingMatches.length})
              </h2>
              {viewMode === "cards" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {upcomingMatches.map((m) => (
                    <MatchCard key={m.id} match={m} />
                  ))}
                </div>
              ) : (
                <div className="oxe-card rounded-2xl overflow-hidden divide-y divide-white/5">
                  {upcomingMatches.map((m) => {
                    const mkt = m.markets[0];
                    const matchTitle = `${m.homeTeam.name} vs ${m.awayTeam.name}`;
                    return (
                      <div key={m.id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02]">
                        <div className="min-w-0">
                          <p className="text-[10px] text-[#929BAA]">{m.leagueName}</p>
                          <p className="text-xs font-bold text-white truncate">{matchTitle}</p>
                        </div>
                        {mkt && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            {mkt.selections.map((sel) => {
                              const active = isSelected(sel.id);
                              return (
                                <button
                                  key={sel.id}
                                  type="button"
                                  onClick={() =>
                                    toggleSelection({
                                      matchId: m.id,
                                      marketId: mkt.id,
                                      selectionId: sel.id,
                                      matchTitle,
                                      marketName: mkt.name,
                                      selectionLabel: sel.label,
                                      odds: sel.odds,
                                      marketVersion: mkt.version,
                                      isDemoData: m.isDemoData,
                                    })
                                  }
                                  className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold cursor-pointer transition ${
                                    active
                                      ? "bg-[#F5C542] border-[#F5C542] text-[#090B10]"
                                      : "bg-[#111722] border-white/10 hover:border-[#F5C542]/50 text-[#F5C542]"
                                  }`}
                                >
                                  {formatOdds(sel.odds)}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {filteredMatches.length === 0 && (
            <div className="oxe-card rounded-2xl p-8 text-center text-sm text-[#929BAA]">
              Nenhuma partida encontrada para este filtro no momento.
            </div>
          )}
        </>
      )}
    </div>
  );
}
