"use client";

import React, { Suspense, useEffect } from "react";
import { X } from "lucide-react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { MobileBottomNav } from "./MobileBottomNav";
import { Footer } from "./Footer";
import { BetSlipPanel } from "@/components/bet-slip/BetSlipPanel";
import { useBetSlip } from "@/components/bet-slip/BetSlipContext";
import { CommandPalette } from "./CommandPalette";
import { RealityCheck } from "./RealityCheck";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { mobileSlipOpen, setMobileSlipOpen } = useBetSlip();

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-white">
      <CommandPalette />
      <RealityCheck />
      <Header />

      <div className="flex-1 flex min-h-0">
        <Suspense fallback={<div className="hidden lg:block w-60 shrink-0 bg-[#111722] border-r border-white/10" />}>
          <Sidebar />
        </Suspense>

        <main className="flex-1 min-w-0 overflow-x-hidden pb-20 lg:pb-0">
          <div className="max-w-6xl mx-auto p-4 lg:p-6 space-y-6">
            <Suspense fallback={<div className="text-sm text-[#929BAA]">Carregando...</div>}>
              {children}
            </Suspense>
          </div>
          <Footer />
        </main>

        {/* Desktop BetSlip */}
        <div className="hidden xl:block w-80 shrink-0 sticky top-16 h-[calc(100vh-4rem)]">
          <BetSlipPanel />
        </div>
      </div>

      {/* Mobile / Tablet BetSlip Drawer */}
      {mobileSlipOpen && (
        <div className="xl:hidden fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm h-full bg-[#111722] flex flex-col">
            <div className="flex items-center justify-between px-4 py-2.5 bg-[#090B10] border-b border-white/10 shrink-0">
              <span className="text-xs font-extrabold tracking-wider text-[#F5C542]">
                OXEBET • BILHETE
              </span>
              <button
                type="button"
                onClick={() => setMobileSlipOpen(false)}
                aria-label="Fechar bilhete"
                className="p-1.5 rounded-lg bg-[#1B2430] text-[#929BAA] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <BetSlipPanel />
            </div>
          </div>
        </div>
      )}

      <Suspense fallback={null}>
        <MobileBottomNav />
      </Suspense>
    </div>
  );
}
