"use client";

import React, { useEffect, useState } from "react";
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
  const [matches, setMatches] = useState<MatchDTO[]>([]);
  const [isDemoData, setIsDemoData] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (sport !== "all") params.set("sport", sport);
        if (onlyLive) params.set("status", "live");
        const res = await fetch(`/api/sports/matches?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok && active) {
          const data = await res.json();
          setMatches(data.matches ?? []);
          setIsDemoData(Boolean(data.isDemoData));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [sport, onlyLive]);

  const filteredMatches = onlyFavorites
    ? matches.filter((m) => {
        try {
          const favs = JSON.parse(localStorage.getItem("oxebet_favorites") || "[]") as string[];
          return favs.includes(m.id);
        } catch {
          return false;
        }
      })
    : matches;

  const liveMatches = filteredMatches.filter((m) => m.status === "live" || m.status === "halftime");
  const upcomingMatches = filteredMatches.filter((m) => m.status === "scheduled");

  return (
    <div className="space-y-6">
      <DemoModeBanner isDemoData={isDemoData} />

      {/* Sport Filter Tabs */}
      {initialSport === "all" && (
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
                    ? "bg-[#F5C542] text-[#090B10] border-[#F5C542]"
                    : "bg-[#111722] text-[#929BAA] border-white/10 hover:text-white"
                }`}
              >
                {tab.slug !== "all" && <SportIcon slug={tab.slug} className="w-4 h-4" />}
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <MatchCardSkeleton />
          <MatchCardSkeleton />
          <MatchCardSkeleton />
          <MatchCardSkeleton />
        </div>
      ) : (
        <>
          {/* Live Section */}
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

          {/* Upcoming Section */}
          {!onlyLive && upcomingMatches.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-extrabold tracking-tight text-white">
                Próximos Jogos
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
