import React from "react";
import { Radio } from "lucide-react";
import { SportsFeed } from "@/components/home/SportsFeed";

export default function LivePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/30">
          <Radio className="w-5 h-5 text-[#EF4444]" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-white">Eventos Ao Vivo</h1>
          <p className="text-xs text-[#929BAA]">
            Acompanhe placares e cotações em tempo real.
          </p>
        </div>
      </div>

      <SportsFeed initialSport="all" onlyLive />
    </div>
  );
}
