"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Radio, ShieldCheck } from "lucide-react";

export function HeroBanner() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1B2430] via-[#111722] to-[#090B10] border border-white/10 p-6 sm:p-8"
    >
      <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#F5C542]/10 blur-3xl pointer-events-none" />
      <div className="absolute -left-16 -bottom-16 w-64 h-64 rounded-full bg-[#20C997]/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-2xl space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5C542]/15 border border-[#F5C542]/30 text-[#F5C542] text-xs font-bold tracking-wider uppercase">
          <ShieldCheck className="w-3.5 h-3.5" />
          OXEBET • ARQUITETURA PROPRIETÁRIA
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
          SUA JOGADA. <span className="text-[#F5C542]">SUA EMOÇÃO.</span>
        </h1>

        <p className="text-sm sm:text-base text-[#929BAA] leading-relaxed">
          Acompanhe partidas ao vivo, cotações atualizadas, estatísticas em tempo real e gerencie seus bilhetes com arquitetura auditável de alto padrão.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/ao-vivo"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F5C542] hover:bg-[#f7cf5d] text-[#090B10] font-extrabold text-sm transition"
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
    </motion.section>
  );
}
