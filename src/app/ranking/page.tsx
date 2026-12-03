"use client";

import React, { useEffect, useState } from "react";
import { Award, Trophy } from "lucide-react";
import { formatBRL } from "@/lib/security/sanitize";

interface LeaderEntry {
  userId: string;
  name: string;
  totalBets: number;
  wonBets: number;
  totalReturnCents: number;
}

export default function RankingPage() {
  const [list, setList] = useState<LeaderEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/ranking", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { leaderboard: [] }))
      .then((d) => setList(d.leaderboard ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30">
          <Award className="w-5 h-5 text-[#F5C542]" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-white">Ranking de Palpiteiros</h1>
          <p className="text-xs text-[#929BAA]">
            Classificação baseada em bilhetes vencedores e retorno acumulado na plataforma.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="oxe-card rounded-2xl p-6 text-sm text-[#929BAA]">Carregando ranking...</div>
      ) : list.length === 0 ? (
        <div className="oxe-card rounded-2xl p-8 text-center text-sm text-[#929BAA]">
          Ainda não há bilhetes suficientes para compor o ranking. Faça sua primeira jogada!
        </div>
      ) : (
        <div className="oxe-card rounded-2xl overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[420px]">
            <thead className="bg-[#111722] text-[#929BAA] border-b border-white/10">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Jogador</th>
                <th className="px-4 py-3">Bilhetes</th>
                <th className="px-4 py-3">Vitórias</th>
                <th className="px-4 py-3 text-right">Retorno Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {list.map((row, idx) => (
                <tr key={row.userId} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono font-bold text-[#F5C542]">
                    {idx === 0 ? <Trophy className="w-4 h-4 inline text-[#F5C542]" /> : `#${idx + 1}`}
                  </td>
                  <td className="px-4 py-3 font-bold text-white">{row.name}</td>
                  <td className="px-4 py-3 font-mono text-[#929BAA]">{row.totalBets}</td>
                  <td className="px-4 py-3 font-mono text-[#20C997]">{row.wonBets}</td>
                  <td className="px-4 py-3 font-mono font-bold text-white text-right">
                    {formatBRL(row.totalReturnCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
