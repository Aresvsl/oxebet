import type { MatchDTO } from "@/modules/sports-engine/types";
import type { PlaceBetInput } from "./types";
import { OddsEngine } from "@/modules/odds-engine/service";

export interface TicketValidationResult {
  valid: boolean;
  errorCode?:
    | "EMPTY_SELECTIONS"
    | "INVALID_STAKE"
    | "DUPLICATE_MATCH_IN_MULTIPLE"
    | "MATCH_NOT_FOUND"
    | "EVENT_SUSPENDED_OR_CLOSED"
    | "MARKET_SUSPENDED"
    | "MARKET_CLOSED"
    | "ODDS_CHANGED"
    | "ODDS_STALE";
  message?: string;
  resolvedOdds?: number[];
}

export function calculateCombinedOdds(oddsList: number[]): number {
  if (oddsList.length === 0) return 0;
  const raw = oddsList.reduce((acc, odd) => acc * odd, 1);
  return Number(raw.toFixed(4));
}

export function calculateMultiBonusRate(selectionsCount: number, ticketType: string): number {
  if (ticketType !== "multiple" || selectionsCount < 3) return 0;
  if (selectionsCount === 3) return 0.05;
  if (selectionsCount === 4) return 0.1;
  return 0.15;
}

export function calculateSystemCombinations(oddsList: number[], size = 2): number[][] {
  if (oddsList.length < size) return [];
  const results: number[][] = [];
  function backtrack(start: number, current: number[]) {
    if (current.length === size) {
      results.push([...current]);
      return;
    }
    for (let i = start; i < oddsList.length; i++) {
      current.push(oddsList[i]);
      backtrack(i + 1, current);
      current.pop();
    }
  }
  backtrack(0, []);
  return results;
}

export function calculateNamedSystemLines(
  oddsList: number[],
  systemName: "trixie" | "patent" | "yankee"
): { totalBets: number; combinedMultiplierSum: number } {
  if (systemName === "trixie" && oddsList.length >= 3) {
    const sub = oddsList.slice(0, 3);
    const doubles = calculateSystemCombinations(sub, 2);
    const trebles = calculateSystemCombinations(sub, 3);
    const all = [...doubles, ...trebles];
    return {
      totalBets: all.length, // 4 bets
      combinedMultiplierSum: all.reduce((acc, g) => acc + g.reduce((a, b) => a * b, 1), 0),
    };
  }
  if (systemName === "patent" && oddsList.length >= 3) {
    const sub = oddsList.slice(0, 3);
    const singles = sub.map((o) => [o]);
    const doubles = calculateSystemCombinations(sub, 2);
    const trebles = calculateSystemCombinations(sub, 3);
    const all = [...singles, ...doubles, ...trebles];
    return {
      totalBets: all.length, // 7 bets
      combinedMultiplierSum: all.reduce((acc, g) => acc + g.reduce((a, b) => a * b, 1), 0),
    };
  }
  if (systemName === "yankee" && oddsList.length >= 4) {
    const sub = oddsList.slice(0, 4);
    const doubles = calculateSystemCombinations(sub, 2);
    const trebles = calculateSystemCombinations(sub, 3);
    const fourfolds = calculateSystemCombinations(sub, 4);
    const all = [...doubles, ...trebles, ...fourfolds];
    return {
      totalBets: all.length, // 11 bets
      combinedMultiplierSum: all.reduce((acc, g) => acc + g.reduce((a, b) => a * b, 1), 0),
    };
  }
  return { totalBets: 0, combinedMultiplierSum: 0 };
}

export function calculatePotentialReturnCents(stakeCents: number, totalOdds: number): number {
  return Math.round(stakeCents * totalOdds);
}

export function validateBetTicket(
  input: PlaceBetInput,
  matchesMap: Map<string, MatchDTO>
): TicketValidationResult {
  if (!input.selections || input.selections.length === 0) {
    return { valid: false, errorCode: "EMPTY_SELECTIONS", message: "Selecione ao menos um palpite." };
  }

  if (input.stakeCents < 100) {
    return { valid: false, errorCode: "INVALID_STAKE", message: "Valor mínimo é R$ 1,00." };
  }

  if (input.ticketType === "bet_builder") {
    const marketIds = new Set<string>();
    for (const sel of input.selections) {
      if (marketIds.has(sel.marketId)) {
        return {
          valid: false,
          errorCode: "DUPLICATE_MATCH_IN_MULTIPLE",
          message: "No Criar Aposta, escolha apenas 1 seleção por mercado.",
        };
      }
      marketIds.add(sel.marketId);
    }
  } else if (input.ticketType === "multiple" || input.ticketType === "system") {
    const matchIds = new Set<string>();
    for (const sel of input.selections) {
      if (matchIds.has(sel.matchId)) {
        return {
          valid: false,
          errorCode: "DUPLICATE_MATCH_IN_MULTIPLE",
          message: "Apostas múltiplas não podem combinar seleções da mesma partida (use Criar Aposta).",
        };
      }
      matchIds.add(sel.matchId);
    }
  }

  const resolvedOdds: number[] = [];

  for (const selInput of input.selections) {
    const match = matchesMap.get(selInput.matchId);
    if (!match) {
      return { valid: false, errorCode: "MATCH_NOT_FOUND", message: `Partida ${selInput.matchTitle} não encontrada.` };
    }

    if (["finished", "postponed", "cancelled", "suspended"].includes(match.status)) {
      return {
        valid: false,
        errorCode: "EVENT_SUSPENDED_OR_CLOSED",
        message: `Evento ${selInput.matchTitle} está ${match.status}.`,
      };
    }

    const market = match.markets.find((m) => m.id === selInput.marketId);
    if (!market) {
      return { valid: false, errorCode: "MARKET_CLOSED", message: `Mercado ${selInput.marketName} indisponível.` };
    }

    const override = OddsEngine.getMarketOverride(market.id);
    const effectiveStatus = override?.status ?? market.status;

    if (effectiveStatus === "suspended") {
      return { valid: false, errorCode: "MARKET_SUSPENDED", message: `Mercado ${selInput.marketName} suspenso.` };
    }
    if (effectiveStatus !== "open") {
      return { valid: false, errorCode: "MARKET_CLOSED", message: `Mercado ${selInput.marketName} encerrado.` };
    }

    const selection = market.selections.find((s) => s.id === selInput.selectionId);
    if (!selection || selection.isSuspended) {
      return { valid: false, errorCode: "MARKET_SUSPENDED", message: `Seleção ${selInput.selectionLabel} suspensa.` };
    }

    if (
      !input.acceptOddsChange &&
      OddsEngine.hasOddsChanged(selInput.expectedOdds, selection.odds)
    ) {
      return {
        valid: false,
        errorCode: "ODDS_CHANGED",
        message: `A odd de ${selInput.selectionLabel} mudou de ${selInput.expectedOdds.toFixed(2)} para ${selection.odds.toFixed(2)}.`,
      };
    }

    resolvedOdds.push(selection.odds);
  }

  return { valid: true, resolvedOdds };
}
