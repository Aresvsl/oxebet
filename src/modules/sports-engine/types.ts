export type MatchStatus =
  | "scheduled"
  | "live"
  | "halftime"
  | "finished"
  | "postponed"
  | "cancelled"
  | "suspended";

export interface TeamInfo {
  id: string;
  name: string;
  shortName: string;
  badgeColor: string;
}

export interface MarketSelectionDTO {
  id: string;
  selectionKey: string;
  label: string;
  odds: number;
  isSuspended: boolean;
  oddsUpdatedAt: string;
  version: number;
}

export interface MarketDTO {
  id: string;
  marketKey: string;
  name: string;
  status: "open" | "suspended" | "closed" | "settled" | "void";
  version: number;
  selections: MarketSelectionDTO[];
}

export interface MatchStatisticDTO {
  statKey: string;
  label: string;
  homeValue: number;
  awayValue: number;
}

export interface MatchDTO {
  id: string;
  externalEventId: string;
  sportSlug:
    | "futebol"
    | "basquete"
    | "tenis"
    | "volei"
    | "esports"
    | "mma"
    | "boxe"
    | "nfl"
    | "hoquei"
    | "handebol";
  sportName: string;
  leagueName: string;
  leagueCountry: string;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  startsAt: string;
  status: MatchStatus;
  homeScore: number;
  awayScore: number;
  matchClock?: string;
  isDemoData: boolean;
  dataSource: string;
  lastSyncedAt: string;
  markets: MarketDTO[];
  statistics?: MatchStatisticDTO[];
}

export interface SyncResult {
  provider: string;
  isDemoData: boolean;
  matchesImported: number;
  matchesUpdated: number;
  postponedDetected: number;
  cancelledDetected: number;
  oddsSnapshotsRecorded: number;
  syncedAt: string;
}
