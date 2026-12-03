"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, RefreshCw } from "lucide-react";
import type { MatchDTO } from "@/modules/sports-engine/types";
import { MatchCard } from "./MatchCard";
import { DemoModeBanner } from "./DemoModeBanner";
import { MatchCardSkeleton } from "@/components/ui/Skeleton";
import { SportIcon } from "@/components/brand/SportIcons";

const SPORT_TABS = [
  { slug: "all", label: "Todos" },
  { slug: "futebol", label: "Futebol" },
  { slug: "basquete", label: "Basquete" },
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
  const [sport, setSport] = useState(initialSport);
  const [search, setSearch] = useState("");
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

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 sm:w-56">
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {upcomingMatches.map((m) => (
                  <MatchCard key={m.id} match={m} />
                ))}
              </div>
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
