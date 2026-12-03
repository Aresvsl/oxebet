import type { MatchDTO } from "../types";

export interface SportsDataAdapter {
  readonly providerKey: string;
  readonly isDemoProvider: boolean;
  fetchMatches(sportSlug?: string): Promise<MatchDTO[]>;
  healthCheck(): Promise<{ ok: boolean; latencyMs: number; message?: string }>;
}
