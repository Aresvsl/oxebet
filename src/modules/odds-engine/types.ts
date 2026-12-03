export interface OddsSnapshot {
  id: string;
  matchId: string;
  marketId: string;
  selectionId: string;
  odds: number;
  isLive: boolean;
  sourceProvider: string;
  version: number;
  capturedAt: string;
}

export interface MarketStateOverride {
  marketId: string;
  status: "open" | "suspended" | "closed";
  reason?: string;
  updatedAt: string;
  version: number;
}
