import type { MatchDTO, SyncResult } from "./types";
import type { SportsDataAdapter } from "./adapters/base.adapter";
import { TheOddsApiAdapter } from "./adapters/the-odds-api.adapter";
import { ApiFootballAdapter } from "./adapters/api-football.adapter";
import { DemoFeedAdapter } from "./adapters/demo-feed.adapter";
import { OddsEngine } from "@/modules/odds-engine/service";

const matchCache = new Map<string, MatchDTO>();

export class SportsEngine {
  private readonly adapter: SportsDataAdapter;

  constructor(adapter?: SportsDataAdapter) {
    if (adapter) {
      this.adapter = adapter;
    } else if (process.env.API_FOOTBALL_KEY) {
      this.adapter = new ApiFootballAdapter(process.env.API_FOOTBALL_KEY);
    } else if (process.env.THE_ODDS_API_KEY) {
      this.adapter = new TheOddsApiAdapter(
        process.env.THE_ODDS_API_KEY,
        process.env.THE_ODDS_API_BASE_URL
      );
    } else {
      this.adapter = new DemoFeedAdapter();
    }
  }

  getAdapterInfo() {
    return {
      providerKey: this.adapter.providerKey,
      isDemoProvider: this.adapter.isDemoProvider,
    };
  }

  async getMatches(options?: {
    sportSlug?: string;
    status?: "live" | "scheduled" | "all";
  }): Promise<{ matches: MatchDTO[]; isDemoData: boolean; provider: string }> {
    const fetched = await this.adapter.fetchMatches(options?.sportSlug);
    for (const match of fetched) {
      matchCache.set(match.id, match);
    }

    let filtered = fetched;
    if (options?.status === "live") {
      filtered = fetched.filter((m) => m.status === "live" || m.status === "halftime");
    } else if (options?.status === "scheduled") {
      filtered = fetched.filter((m) => m.status === "scheduled");
    }

    return {
      matches: filtered,
      isDemoData: this.adapter.isDemoProvider,
      provider: this.adapter.providerKey,
    };
  }

  async getMatchById(matchId: string): Promise<MatchDTO | null> {
    if (matchCache.has(matchId)) {
      return matchCache.get(matchId)!;
    }
    const { matches } = await this.getMatches();
    return matches.find((m) => m.id === matchId) ?? null;
  }

  async syncAll(): Promise<SyncResult> {
    const matches = await this.adapter.fetchMatches();
    let imported = 0;
    let updated = 0;
    let postponed = 0;
    let cancelled = 0;
    let snapshots = 0;

    for (const match of matches) {
      if (matchCache.has(match.id)) {
        updated += 1;
      } else {
        imported += 1;
      }
      if (match.status === "postponed") postponed += 1;
      if (match.status === "cancelled") cancelled += 1;

      matchCache.set(match.id, match);

      for (const market of match.markets) {
        for (const sel of market.selections) {
          OddsEngine.recordSnapshot({
            matchId: match.id,
            marketId: market.id,
            selectionId: sel.id,
            odds: sel.odds,
            isLive: match.status === "live",
            sourceProvider: match.dataSource,
            version: sel.version,
          });
          snapshots += 1;
        }
      }
    }

    return {
      provider: this.adapter.providerKey,
      isDemoData: this.adapter.isDemoProvider,
      matchesImported: imported,
      matchesUpdated: updated,
      postponedDetected: postponed,
      cancelledDetected: cancelled,
      oddsSnapshotsRecorded: snapshots,
      syncedAt: new Date().toISOString(),
    };
  }

  async checkProviderHealth() {
    return this.adapter.healthCheck();
  }
}
