import React from "react";
import { Star } from "lucide-react";
import { SportsFeed } from "@/components/home/SportsFeed";

export default function FavoritesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30">
          <Star className="w-5 h-5 text-[#F5C542]" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-white">Favoritos</h1>
          <p className="text-xs text-[#929BAA]">
            Partidas marcadas com estrela aparecem aqui.
          </p>
        </div>
      </div>

      <SportsFeed initialSport="all" onlyFavorites />
    </div>
  );
}
