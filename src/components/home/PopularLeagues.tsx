import React from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";

const POPULAR_LEAGUES = [
  { name: "Brasileirão Série A", country: "Brasil", href: "/esportes/futebol" },
  { name: "UEFA Champions League", country: "Europa", href: "/esportes/futebol" },
  { name: "NBA", country: "EUA", href: "/esportes/basquete" },
  { name: "ATP Tour", country: "Internacional", href: "/esportes/tenis" },
  { name: "Superliga de Vôlei", country: "Brasil", href: "/esportes/volei" },
  { name: "CS2 Major Series", country: "Global", href: "/esportes/esports" },
];

export function PopularLeagues() {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Trophy className="w-4 h-4 text-[#F5C542]" />
        <h2 className="text-base font-extrabold text-white">Campeonatos Populares</h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {POPULAR_LEAGUES.map((league) => (
          <Link
            key={league.name}
            href={league.href}
            className="oxe-card rounded-xl p-3 hover:border-[#F5C542]/40 transition group"
          >
            <p className="text-xs font-bold text-white group-hover:text-[#F5C542] truncate">
              {league.name}
            </p>
            <p className="text-[11px] text-[#929BAA] mt-0.5">{league.country}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
