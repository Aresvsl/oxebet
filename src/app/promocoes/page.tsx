import React from "react";
import Link from "next/link";
import { Zap, Banknote, ShieldCheck, ArrowRight } from "lucide-react";

const FEATURES = [
  {
    icon: Zap,
    title: "Múltipla Turbinada (+5% a +15%)",
    badge: "AUTOMÁTICO NO BILHETE",
    desc: "Combine 3 ou mais seleções no seu bilhete múltiplo e receba acréscimo progressivo no retorno potencial: +5% (3 jogos), +10% (4 jogos) e +15% (5+ jogos).",
    ctaLabel: "Montar Múltipla",
    href: "/",
  },
  {
    icon: Banknote,
    title: "Cash Out Antecipado (88%)",
    badge: "NO HISTÓRICO",
    desc: "Garanta parte do seu valor antes do encerramento da partida encerrando bilhetes em aberto com 1 clique diretamente em Histórico.",
    ctaLabel: "Ver Meus Bilhetes",
    href: "/historico",
  },
  {
    icon: ShieldCheck,
    title: "Jogo Responsável & Limites",
    badge: "PROTEÇÃO AO JOGADOR",
    desc: "Configure limites diários de aposta, pausas de 24 horas ou autoexclusão diretamente no seu painel de conta.",
    ctaLabel: "Configurar Limites",
    href: "/conta",
  },
];

export default function PromocoesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-white">Vantagens & Recursos OXEBET</h1>
        <p className="text-xs text-[#929BAA] mt-1">
          Ferramentas exclusivas integradas ao motor de apostas para potencializar sua experiência.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {FEATURES.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="oxe-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30 text-[#F5C542]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold tracking-wider text-[#20C997] uppercase">
                    {item.badge}
                  </span>
                </div>
                <h2 className="text-base font-extrabold text-white">{item.title}</h2>
                <p className="text-xs text-[#929BAA] leading-relaxed">{item.desc}</p>
              </div>

              <Link
                href={item.href}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F5C542] hover:underline"
              >
                {item.ctaLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
