"use client";

import React, { useEffect, useState } from "react";
import { Clock, HeartHandshake } from "lucide-react";
import { useBetSlip } from "@/components/bet-slip/BetSlipContext";
import { formatBRL } from "@/lib/security/sanitize";

export function RealityCheck() {
  const { demoBalanceCents } = useBetSlip();
  const [open, setOpen] = useState(false);
  const [minutesElapsed, setMinutesElapsed] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      const mins = Math.floor((Date.now() - start) / 60_000);
      if (mins > 0 && mins % 60 === 0) {
        setMinutesElapsed(mins);
        setOpen(true);
      }
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="oxe-card rounded-2xl max-w-sm w-full p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#F5C542]">
          <Clock className="w-5 h-5" />
          <h3 className="font-extrabold text-base text-white">Reality Check • Jogo Responsável</h3>
        </div>
        <p className="text-xs text-[#929BAA] leading-relaxed">
          Você está conectado há <strong className="text-white">{minutesElapsed} minutos</strong>. Seu saldo atual é{" "}
          <strong className="text-[#20C997] font-mono">{formatBRL(demoBalanceCents)}</strong>.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="flex-1 py-2 rounded-xl bg-[#F5C542] text-[#090B10] text-xs font-extrabold cursor-pointer"
          >
            Continuar Jogando
          </button>
          <a
            href="/conta"
            onClick={() => setOpen(false)}
            className="px-3 py-2 rounded-xl bg-[#1B2430] border border-white/10 text-xs font-semibold text-white inline-flex items-center gap-1"
          >
            <HeartHandshake className="w-3.5 h-3.5 text-[#20C997]" /> Limites
          </a>
        </div>
      </div>
    </div>
  );
}
