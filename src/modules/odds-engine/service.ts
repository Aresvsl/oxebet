import type { MarketStateOverride, OddsSnapshot } from "./types";

const snapshotHistory: OddsSnapshot[] = [];
const marketOverrides = new Map<string, MarketStateOverride>();

const DEFAULT_STALE_PREMATCH_MS = 15 * 60_000; // 15 min
const DEFAULT_STALE_LIVE_MS = 60_000; // 60 sec

export class OddsEngine {
  static recordSnapshot(input: Omit<OddsSnapshot, "id" | "capturedAt">): OddsSnapshot {
    if (input.odds < 1.01) {
      throw new Error(`Invalid odds value: ${input.odds}. Minimum allowed is 1.01.`);
    }

    const snapshot: OddsSnapshot = {
      ...input,
      id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      capturedAt: new Date().toISOString(),
    };

    snapshotHistory.unshift(snapshot);
    if (snapshotHistory.length > 1000) {
      snapshotHistory.pop();
    }
    return snapshot;
  }

  static getHistory(selectionId: string, limit = 20): OddsSnapshot[] {
    return snapshotHistory
      .filter((s) => s.selectionId === selectionId)
      .slice(0, limit);
  }

  static suspendMarket(marketId: string, reason: string): MarketStateOverride {
    const prev = marketOverrides.get(marketId);
    const next: MarketStateOverride = {
      marketId,
      status: "suspended",
      reason,
      updatedAt: new Date().toISOString(),
      version: (prev?.version ?? 1) + 1,
    };
    marketOverrides.set(marketId, next);
    return next;
  }

  static reopenMarket(marketId: string): MarketStateOverride {
    const prev = marketOverrides.get(marketId);
    const next: MarketStateOverride = {
      marketId,
      status: "open",
      updatedAt: new Date().toISOString(),
      version: (prev?.version ?? 1) + 1,
    };
    marketOverrides.set(marketId, next);
    return next;
  }

  static getMarketOverride(marketId: string): MarketStateOverride | undefined {
    return marketOverrides.get(marketId);
  }

  static isOddsStale(
    oddsUpdatedAt: string,
    isLive: boolean,
    nowMs: number = Date.now()
  ): boolean {
    const updatedMs = new Date(oddsUpdatedAt).getTime();
    if (Number.isNaN(updatedMs)) return true;
    const maxAge = isLive ? DEFAULT_STALE_LIVE_MS : DEFAULT_STALE_PREMATCH_MS;
    return nowMs - updatedMs > maxAge;
  }

  static hasOddsChanged(expectedOdds: number, currentOdds: number, tolerance = 0.001): boolean {
    return Math.abs(expectedOdds - currentOdds) > tolerance;
  }
}
