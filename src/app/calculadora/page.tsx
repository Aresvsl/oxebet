"use client";

import React, { useState } from "react";
import { Calculator, Plus, Trash2, Sparkles } from "lucide-react";
import { formatBRL, formatOdds } from "@/lib/security/sanitize";
import { calculateNamedSystemLines } from "@/modules/betting-engine/validator";

export default function OddsCalculatorPage() {
  const [stakeReais, setStakeReais] = useState("50");
  const [oddsList, setOddsList] = useState<string[]>(["1.85", "2.10", "1.65", "1.95"]);

  const numericOdds = oddsList
    .map((o) => Number(o.replace(",", ".")))
    .filter((n) => !Number.isNaN(n) && n >= 1.01);

  const combinedOdds =
    numericOdds.length > 0 ? numericOdds.reduce((acc, v) => acc * v, 1) : 0;
  const stakeCents = Math.max(0, Math.round((Number(stakeReais.replace(",", ".")) || 0) * 100));
  const potentialReturnCents = Math.round(stakeCents * combinedOdds);
  const netProfitCents = Math.max(0, potentialReturnCents - stakeCents);
  const impliedProb = combinedOdds > 1 ? ((1 / combinedOdds) * 100).toFixed(1) : "0.0";

  const trixie = calculateNamedSystemLines(numericOdds, "trixie");
  const patent = calculateNamedSystemLines(numericOdds, "patent");
  const yankee = calculateNamedSystemLines(numericOdds, "yankee");

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30">
          <Calculator className="w-5 h-5 text-[#F5C542]" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-white">Calculadora de Múltiplas & Probabilidade</h1>
          <p className="text-xs text-[#929BAA]">
            Simule combinações de odds, retorno potencial, lucro líquido e probabilidade implícita.
          </p>
        </div>
      </div>

      <div className="oxe-card rounded-2xl p-5 space-y-5">
        <div>
          <label className="block text-xs font-semibold text-[#929BAA] mb-1.5">
            Valor da Aposta (R$)
          </label>
          <input
            type="number"
            min={1}
            value={stakeReais}
            onChange={(e) => setStakeReais(e.target.value)}
            className="w-full bg-[#111722] border border-white/15 rounded-xl px-4 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-[#F5C542]"
          />
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#929BAA]">Seleções (Odds)</span>
            <button
              type="button"
              onClick={() => setOddsList((prev) => [...prev, "1.90"])}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F5C542]/15 text-[#F5C542] text-xs font-bold hover:bg-[#F5C542]/25 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar Odd
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {oddsList.map((odd, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="text-xs font-mono text-[#929BAA] w-6">#{idx + 1}</span>
                <input
                  type="number"
                  step="0.01"
                  min="1.01"
                  value={odd}
                  onChange={(e) =>
                    setOddsList((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  className="flex-1 bg-[#111722] border border-white/15 rounded-xl px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#F5C542]"
                />
                {oddsList.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setOddsList((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 rounded-lg text-[#929BAA] hover:text-[#EF4444] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
          <div className="rounded-xl bg-[#111722] border border-white/10 p-3">
            <p className="text-[10px] text-[#929BAA] uppercase">Odd Combinada</p>
            <p className="text-lg font-mono font-extrabold text-[#F5C542] mt-0.5">
              {formatOdds(combinedOdds)}
            </p>
          </div>
          <div className="rounded-xl bg-[#111722] border border-white/10 p-3">
            <p className="text-[10px] text-[#929BAA] uppercase">Retorno Bruto</p>
            <p className="text-lg font-mono font-extrabold text-[#20C997] mt-0.5">
              {formatBRL(potentialReturnCents)}
            </p>
          </div>
          <div className="rounded-xl bg-[#111722] border border-white/10 p-3">
            <p className="text-[10px] text-[#929BAA] uppercase">Lucro Líquido</p>
            <p className="text-lg font-mono font-extrabold text-white mt-0.5">
              {formatBRL(netProfitCents)}
            </p>
          </div>
          <div className="rounded-xl bg-[#111722] border border-white/10 p-3">
            <p className="text-[10px] text-[#929BAA] uppercase">Probabilidade</p>
            <p className="text-lg font-mono font-extrabold text-[#929BAA] mt-0.5">
              {impliedProb}%
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#F5C542]/10 border border-[#F5C542]/20 p-3 flex items-center gap-2 text-xs text-[#F5C542]">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            Dica: odds combinadas com menor probabilidade exigem gestão de banca conservadora (1% a 3% por bilhete).
          </span>
        </div>

        {/* Named Systems: Trixie, Patent, Yankee */}
        <div className="pt-2 border-t border-white/10 space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#929BAA]">
            Sistemas Completos (Valor por linha: {formatBRL(stakeCents)})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            {[
              { name: "Trixie (3 jogos)", info: trixie },
              { name: "Patent (3 jogos)", info: patent },
              { name: "Yankee (4 jogos)", info: yankee },
            ].map((sys) => (
              <div key={sys.name} className="rounded-xl bg-[#111722] border border-white/10 p-3 space-y-1">
                <p className="font-bold text-white">{sys.name}</p>
                <p className="text-[#929BAA]">{sys.info.totalBets} apostas combinadas</p>
                <p className="font-mono text-[#20C997] font-bold">
                  Máx: {formatBRL(Math.round(stakeCents * sys.info.combinedMultiplierSum))}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
