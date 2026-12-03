"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { calculateCombinedOdds, calculatePotentialReturnCents } from "@/modules/betting-engine/validator";

export interface SlipSelection {
  matchId: string;
  marketId: string;
  selectionId: string;
  matchTitle: string;
  marketName: string;
  selectionLabel: string;
  odds: number;
  marketVersion: number;
  isDemoData: boolean;
}

interface BetSlipContextValue {
  selections: SlipSelection[];
  ticketType: "single" | "multiple" | "system" | "bet_builder";
  setTicketType: (t: "single" | "multiple" | "system" | "bet_builder") => void;
  stakeReais: string;
  setStakeReais: (v: string) => void;
  totalOdds: number;
  potentialReturnCents: number;
  demoBalanceCents: number;
  refreshWallet: () => Promise<void>;
  grantDemoCredits: () => Promise<void>;
  toggleSelection: (sel: SlipSelection) => void;
  setAllSelections: (sels: SlipSelection[]) => void;
  removeSelection: (selectionId: string) => void;
  clearSlip: () => void;
  isSelected: (selectionId: string) => boolean;
  favorites: string[];
  toggleFavorite: (matchId: string) => void;
  mobileSlipOpen: boolean;
  setMobileSlipOpen: (open: boolean) => void;
  hideBalance: boolean;
  toggleHideBalance: () => void;
}

const BetSlipContext = createContext<BetSlipContextValue | null>(null);

export function BetSlipProvider({ children }: { children: React.ReactNode }) {
  const [selections, setSelections] = useState<SlipSelection[]>([]);
  const [ticketType, setTicketType] = useState<"single" | "multiple" | "system" | "bet_builder">("single");
  const [stakeReais, setStakeReais] = useState<string>("20");
  const [demoBalanceCents, setDemoBalanceCents] = useState<number>(100_000);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [mobileSlipOpen, setMobileSlipOpen] = useState(false);
  const [hideBalance, setHideBalance] = useState(false);

  const refreshWallet = useCallback(async () => {
    try {
      const res = await fetch("/api/wallet", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.demoWallet?.balanceCents === "number") {
          setDemoBalanceCents(data.demoWallet.balanceCents);
        }
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  const grantDemoCredits = useCallback(async () => {
    try {
      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grant_demo_credits",
          idempotencyKey: `grant-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.demoWallet?.balanceCents === "number") {
          setDemoBalanceCents(data.demoWallet.balanceCents);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void refreshWallet();
    try {
      const savedFavs = localStorage.getItem("oxebet_favorites");
      if (savedFavs) setFavorites(JSON.parse(savedFavs));
      const savedSlip = localStorage.getItem("oxebet_betslip");
      if (savedSlip) {
        const parsed = JSON.parse(savedSlip) as SlipSelection[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSelections(parsed);
          if (parsed.length > 1) setTicketType("multiple");
        }
      }
      if (localStorage.getItem("oxebet_hide_balance") === "1") {
        setHideBalance(true);
      }
    } catch {
      // ignore
    }
  }, [refreshWallet]);

  useEffect(() => {
    try {
      localStorage.setItem("oxebet_betslip", JSON.stringify(selections));
    } catch {
      // ignore
    }
  }, [selections]);

  const toggleSelection = useCallback((sel: SlipSelection) => {
    setSelections((prev) => {
      const exists = prev.some((s) => s.selectionId === sel.selectionId);
      if (exists) {
        const next = prev.filter((s) => s.selectionId !== sel.selectionId);
        if (next.length <= 1) setTicketType("single");
        return next;
      }
      // Replace selection from the same market (allowing Bet Builder across different markets of the same match)
      const withoutSameMarket = prev.filter((s) => s.marketId !== sel.marketId);
      const next = [...withoutSameMarket, sel];
      const allSameMatch = next.length > 1 && next.every((s) => s.matchId === next[0].matchId);
      if (allSameMatch) setTicketType("bet_builder");
      else if (next.length > 1) setTicketType("multiple");
      return next;
    });
  }, []);

  const removeSelection = useCallback((selectionId: string) => {
    setSelections((prev) => {
      const next = prev.filter((s) => s.selectionId !== selectionId);
      if (next.length <= 1) setTicketType("single");
      return next;
    });
  }, []);

  const clearSlip = useCallback(() => {
    setSelections([]);
    setTicketType("single");
  }, []);

  const setAllSelections = useCallback((sels: SlipSelection[]) => {
    setSelections(sels);
    const allSameMatch = sels.length > 1 && sels.every((s) => s.matchId === sels[0].matchId);
    setTicketType(allSameMatch ? "bet_builder" : sels.length > 1 ? "multiple" : "single");
  }, []);

  const isSelected = useCallback(
    (selectionId: string) => selections.some((s) => s.selectionId === selectionId),
    [selections]
  );

  const toggleFavorite = useCallback((matchId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(matchId)
        ? prev.filter((id) => id !== matchId)
        : [...prev, matchId];
      try {
        localStorage.setItem("oxebet_favorites", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleHideBalance = useCallback(() => {
    setHideBalance((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("oxebet_hide_balance", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const totalOdds = useMemo(() => {
    if (selections.length === 0) return 0;
    if (ticketType === "single") {
      return selections[0]?.odds ?? 0;
    }
    return calculateCombinedOdds(selections.map((s) => s.odds));
  }, [selections, ticketType]);

  const stakeCents = useMemo(() => {
    const parsed = Number(stakeReais.replace(",", "."));
    if (Number.isNaN(parsed) || parsed <= 0) return 0;
    return Math.round(parsed * 100);
  }, [stakeReais]);

  const potentialReturnCents = useMemo(
    () => calculatePotentialReturnCents(stakeCents, totalOdds),
    [stakeCents, totalOdds]
  );

  return (
    <BetSlipContext.Provider
      value={{
        selections,
        ticketType,
        setTicketType,
        stakeReais,
        setStakeReais,
        totalOdds,
        potentialReturnCents,
        demoBalanceCents,
        refreshWallet,
        grantDemoCredits,
        toggleSelection,
        setAllSelections,
        removeSelection,
        clearSlip,
        isSelected,
        favorites,
        toggleFavorite,
        mobileSlipOpen,
        setMobileSlipOpen,
        hideBalance,
        toggleHideBalance,
      }}
    >
      {children}
    </BetSlipContext.Provider>
  );
}

export function useBetSlip() {
  const ctx = useContext(BetSlipContext);
  if (!ctx) throw new Error("useBetSlip must be used inside BetSlipProvider");
  return ctx;
}
