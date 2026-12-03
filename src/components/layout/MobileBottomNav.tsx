"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Radio, Ticket, History, UserCircle } from "lucide-react";
import { useBetSlip } from "@/components/bet-slip/BetSlipContext";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { selections, setMobileSlipOpen } = useBetSlip();

  return (
    <nav
      aria-label="Navegação Mobile"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#090B10]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-5 items-center px-1"
    >
      <Link
        href="/"
        className={`flex flex-col items-center gap-0.5 text-[10px] font-medium ${
          pathname === "/" ? "text-[#F5C542]" : "text-[#929BAA]"
        }`}
      >
        <Home className="w-5 h-5" />
        <span>Início</span>
      </Link>

      <Link
        href="/ao-vivo"
        className={`flex flex-col items-center gap-0.5 text-[10px] font-medium ${
          pathname === "/ao-vivo" ? "text-[#EF4444]" : "text-[#929BAA]"
        }`}
      >
        <Radio className="w-5 h-5" />
        <span>Ao vivo</span>
      </Link>

      <button
        type="button"
        onClick={() => setMobileSlipOpen(true)}
        className="relative flex flex-col items-center gap-0.5 text-[10px] font-bold text-[#F5C542] cursor-pointer"
      >
        <div className="relative">
          <Ticket className="w-5 h-5" />
          {selections.length > 0 && (
            <span className="absolute -top-1.5 -right-2 px-1 rounded-full bg-[#F5C542] text-[#090B10] text-[9px] font-extrabold">
              {selections.length}
            </span>
          )}
        </div>
        <span>Bilhete</span>
      </button>

      <Link
        href="/historico"
        className={`flex flex-col items-center gap-0.5 text-[10px] font-medium ${
          pathname === "/historico" ? "text-[#F5C542]" : "text-[#929BAA]"
        }`}
      >
        <History className="w-5 h-5" />
        <span>Histórico</span>
      </Link>

      <Link
        href="/conta"
        className={`flex flex-col items-center gap-0.5 text-[10px] font-medium ${
          pathname === "/conta" ? "text-[#F5C542]" : "text-[#929BAA]"
        }`}
      >
        <UserCircle className="w-5 h-5" />
        <span>Conta</span>
      </Link>
    </nav>
  );
}
