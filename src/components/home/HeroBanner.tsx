"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Radio, ShieldCheck, Zap } from "lucide-react";

const SLIDES = [
  {
    badge: "OXEBET • ARQUITETURA PROPRIETÁRIA",
    titlePrefix: "SUA JOGADA.",
    titleAccent: "SUA EMOÇÃO.",
    desc: "Cotações em tempo real via The Odds API, bilhetes simples e múltiplos instantâneos e controle total de risco.",
  },
  {
    badge: "TEMPO REAL • THE ODDS API",
    titlePrefix: "ODDS REAIS.",
    titleAccent: "DECISÃO RÁPIDA.",
    desc: "Compare mercados pré-jogo e ao vivo com validação automática de versão e histórico auditável de cotações.",
  },
];

export function HeroBanner() {
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const current = SLIDES[slideIdx];

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1B2430] via-[#111722] to-[#090B10] border border-white/10 p-6 sm:p-8 shadow-2xl"
    >
      <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-[#F5C542]/15 blur-3xl pointer-events-none" />
      <div className="absolute -left-16 -bottom-16 w-64 h-64 rounded-full bg-[#20C997]/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5C542]/15 border border-[#F5C542]/30 text-[#F5C542] text-xs font-bold tracking-wider uppercase">
            <ShieldCheck className="w-3.5 h-3.5" />
            {current.badge}
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
            {current.titlePrefix}{" "}
            <span className="text-[#F5C542]">{current.titleAccent}</span>
          </h1>

          <p className="text-sm sm:text-base text-[#929BAA] leading-relaxed">
            {current.desc}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/ao-vivo"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F5C542] hover:bg-[#f7cf5d] text-[#090B10] font-extrabold text-sm transition shadow-lg shadow-[#F5C542]/15"
            >
              <Radio className="w-4 h-4" />
              Ver Jogos Ao Vivo
            </Link>
            <Link
              href="/conta"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B2430] hover:bg-[#253141] border border-white/10 text-white font-semibold text-sm transition"
            >
              Minha Carteira
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="hidden lg:flex flex-col gap-2.5 shrink-0 w-56">
          <div className="rounded-xl bg-[#090B10]/70 border border-white/10 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#20C997]">
              <Zap className="w-3.5 h-3.5" />
              MOTOR ESPORTIVO ATIVO
            </div>
            <p className="text-xs text-[#929BAA]">
              Cotações sincronizadas com proteção contra alteração de odds.
            </p>
          </div>
          <div className="flex justify-center gap-1.5 pt-1">
            {SLIDES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === slideIdx ? "w-6 bg-[#F5C542]" : "w-2 bg-white/20"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
