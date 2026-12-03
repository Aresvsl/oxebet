import React from "react";
import { Newspaper, BarChart3 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

const DEMO_NEWS = [
  {
    id: "n1",
    tag: "Futebol",
    title: "Clássico nacional movimenta a rodada com alta intensidade ofensiva",
    summary: "Acompanhe posse de bola, finalizações no alvo e variações de cotações em tempo real.",
  },
  {
    id: "n2",
    tag: "Basquete",
    title: "Conferência Leste e Oeste em confronto equilibrado na NBA",
    summary: "Estatísticas de aproveitamento de quadra e rebotes disponíveis no painel da partida.",
  },
  {
    id: "n3",
    tag: "eSports",
    title: "Cenário competitivo de CS2 entra em fase decisiva MD3",
    summary: "Equipes brasileiras buscam vaga nos playoffs com cobertura ao vivo.",
  },
];

export function NewsAndStats() {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Notícias Esportivas */}
      <div className="lg:col-span-2 oxe-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Newspaper className="w-4 h-4 text-[#F5C542]" />
            <h2 className="text-base font-extrabold text-white">Notícias Esportivas</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {DEMO_NEWS.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-[#111722] border border-white/10 p-3.5 space-y-2"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#F5C542]">
                {item.tag}
              </span>
              <h3 className="text-xs font-bold text-white leading-snug">{item.title}</h3>
              <p className="text-[11px] text-[#929BAA] leading-relaxed">{item.summary}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Estatísticas Rápidas */}
      <div className="oxe-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#20C997]" />
            <h2 className="text-base font-extrabold text-white">Estatísticas</h2>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div className="p-3 rounded-xl bg-[#111722] border border-white/10 flex items-center justify-between">
            <span className="text-[#929BAA]">Flamengo x Palmeiras • Posse</span>
            <span className="font-mono font-bold text-white">56% / 44%</span>
          </div>
          <div className="p-3 rounded-xl bg-[#111722] border border-white/10 flex items-center justify-between">
            <span className="text-[#929BAA]">Lakers x Celtics • FG%</span>
            <span className="font-mono font-bold text-white">48% / 51%</span>
          </div>
          <div className="p-3 rounded-xl bg-[#111722] border border-white/10 flex items-center justify-between">
            <span className="text-[#929BAA]">FURIA x NAVI • Mapa 3</span>
            <span className="font-mono font-bold text-[#20C997]">9 - 8</span>
          </div>
        </div>
      </div>
    </section>
  );
}
