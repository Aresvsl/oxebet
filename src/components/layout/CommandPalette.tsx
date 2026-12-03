"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, ArrowRight } from "lucide-react";

const QUICK_ROUTES = [
  { label: "Início", href: "/" },
  { label: "Jogos Ao Vivo", href: "/ao-vivo" },
  { label: "Futebol", href: "/esportes/futebol" },
  { label: "Basquete", href: "/esportes/basquete" },
  { label: "MMA / UFC", href: "/esportes/mma" },
  { label: "Boxe", href: "/esportes/boxe" },
  { label: "NFL", href: "/esportes/nfl" },
  { label: "Hóquei (NHL)", href: "/esportes/hoquei" },
  { label: "Histórico de Apostas", href: "/historico" },
  { label: "Ranking de Palpiteiros", href: "/ranking" },
  { label: "Vantagens & Bônus", href: "/promocoes" },
  { label: "Calculadora de Múltiplas", href: "/calculadora" },
  { label: "Minha Conta & PIX", href: "/conta" },
  { label: "Central de Suporte", href: "/suporte" },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!open) return null;

  const filtered = QUICK_ROUTES.filter((r) =>
    r.label.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/75 backdrop-blur-sm p-4">
      <div className="oxe-card rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 bg-[#111722]">
          <Search className="w-4 h-4 text-[#F5C542]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ir para esporte, página ou recurso... (Ctrl+K)"
            className="flex-1 bg-transparent text-sm text-white placeholder:text-[#929BAA] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-[#929BAA] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-white/5">
          {filtered.map((item) => (
            <button
              key={item.href}
              type="button"
              onClick={() => {
                setOpen(false);
                setQuery("");
                router.push(item.href);
              }}
              className="w-full px-4 py-3 text-left text-xs font-semibold text-white hover:bg-white/5 flex items-center justify-between cursor-pointer"
            >
              <span>{item.label}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#F5C542]" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
