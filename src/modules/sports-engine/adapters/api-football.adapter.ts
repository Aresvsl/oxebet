import type { SportsDataAdapter } from "./base.adapter";
import type { MatchDTO, MatchStatus } from "../types";

interface ApiFootballFixtureItem {
  fixture: {
    id: number;
    date: string;
    status: {
      short: string;
      elapsed: number | null;
    };
  };
  league: {
    id: number;
    name: string;
    country: string;
  };
  teams: {
    home: { id: number; name: string; logo?: string };
    away: { id: number; name: string; logo?: string };
  };
  goals: {
    home: number | null;
    away: number | null;
  };
}

interface ApiFootballFixturesResponse {
  response?: ApiFootballFixtureItem[];
  errors?: Record<string, string> | string[];
}

interface ApiFootballOddsResponse {
  response?: Array<{
    fixture: { id: number };
    bookmakers?: Array<{
      id: number;
      name: string;
      bets?: Array<{
        id: number;
        name: string;
        values: Array<{ value: string; odd: string }>;
      }>;
    }>;
  }>;
}

const CACHE_TTL_MS = 5 * 60_000; // 5 min cache to protect 100 req/day free quota
let cachedMatches: { data: MatchDTO[]; expiresAt: number } | null = null;

function mapStatus(short: string): MatchStatus {
  if (["1H", "2H", "ET", "P", "LIVE"].includes(short)) return "live";
  if (short === "HT" || short === "BT") return "halftime";
  if (["FT", "AET", "PEN"].includes(short)) return "finished";
  if (["PST", "SUSP", "INT"].includes(short)) return "postponed";
  if (["CANC", "ABD", "AWD", "WO"].includes(short)) return "cancelled";
  return "scheduled";
}

export class ApiFootballAdapter implements SportsDataAdapter {
  readonly providerKey = "api_football";
  readonly isDemoProvider = false;
  private readonly baseUrl = "https://v3.football.api-sports.io";

  constructor(private readonly apiKey: string) {}

  private async request<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        "x-apisports-key": this.apiKey,
      },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`API-Football HTTP ${res.status}: ${res.statusText}`);
    }
    return (await res.json()) as T;
  }

  async fetchMatches(sportSlug?: string): Promise<MatchDTO[]> {
    if (sportSlug && sportSlug !== "all" && sportSlug !== "futebol") {
      return [];
    }

    if (cachedMatches && cachedMatches.expiresAt > Date.now()) {
      return cachedMatches.data;
    }

    const nowIso = new Date().toISOString();

    // 1. Fetch live fixtures first, then upcoming today's fixtures (max 2 requests)
    const liveRes = await this.request<ApiFootballFixturesResponse>("/fixtures?live=all");
    const today = new Date().toISOString().slice(0, 10);
    const todayRes = await this.request<ApiFootballFixturesResponse>(
      `/fixtures?date=${today}`
    );

    const combined = [...(liveRes.response ?? []), ...(todayRes.response ?? [])];
    const uniqueMap = new Map<number, ApiFootballFixtureItem>();
    for (const item of combined) {
      if (!uniqueMap.has(item.fixture.id)) {
        uniqueMap.set(item.fixture.id, item);
      }
    }

    const selected = Array.from(uniqueMap.values()).slice(0, 14);

    // Fetch odds for the first 3 fixtures to stay well within 100 req/day
    const oddsByFixture = new Map<number, MatchDTO["markets"]>();
    for (const item of selected.slice(0, 3)) {
      try {
        const oddsRes = await this.request<ApiFootballOddsResponse>(
          `/odds?fixture=${item.fixture.id}`
        );
        const bookmaker = oddsRes.response?.[0]?.bookmakers?.[0];
        const matchWinner = bookmaker?.bets?.find(
          (b) => b.name === "Match Winner" || b.id === 1
        );
        if (matchWinner && matchWinner.values.length > 0) {
          oddsByFixture.set(item.fixture.id, [
            {
              id: `af-mkt-${item.fixture.id}-1x2`,
              marketKey: "h2h",
              name: "Resultado Final (1X2)",
              status: "open",
              version: 1,
              selections: matchWinner.values.slice(0, 3).map((v) => ({
                id: `af-sel-${item.fixture.id}-${v.value}`,
                selectionKey: v.value.toLowerCase(),
                label:
                  v.value === "Home"
                    ? item.teams.home.name
                    : v.value === "Away"
                    ? item.teams.away.name
                    : "Empate",
                odds: Math.max(1.01, Number(parseFloat(v.odd).toFixed(2)) || 1.01),
                isSuspended: false,
                oddsUpdatedAt: nowIso,
                version: 1,
              })),
            },
          ]);
        }
      } catch {
        // Odds optional per fixture if bookmaker not yet listed
      }
    }

    const matches: MatchDTO[] = selected.map((item) => {
      const status = mapStatus(item.fixture.status.short);
      return {
        id: `af-${item.fixture.id}`,
        externalEventId: String(item.fixture.id),
        sportSlug: "futebol",
        sportName: "Futebol",
        leagueName: item.league.name,
        leagueCountry: item.league.country,
        homeTeam: {
          id: `af-team-${item.teams.home.id}`,
          name: item.teams.home.name,
          shortName: item.teams.home.name.slice(0, 3).toUpperCase(),
          badgeColor: "#F5C542",
        },
        awayTeam: {
          id: `af-team-${item.teams.away.id}`,
          name: item.teams.away.name,
          shortName: item.teams.away.name.slice(0, 3).toUpperCase(),
          badgeColor: "#20C997",
        },
        startsAt: item.fixture.date,
        status,
        homeScore: item.goals.home ?? 0,
        awayScore: item.goals.away ?? 0,
        matchClock:
          item.fixture.status.elapsed !== null ? `${item.fixture.status.elapsed}'` : undefined,
        isDemoData: false,
        dataSource: "api_football",
        lastSyncedAt: nowIso,
        markets: oddsByFixture.get(item.fixture.id) ?? [],
      };
    });

    cachedMatches = {
      data: matches,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };

    return matches;
  }

  async healthCheck() {
    const start = Date.now();
    try {
      const res = await fetch(`${this.baseUrl}/status`, {
        headers: { "x-apisports-key": this.apiKey },
      });
      return {
        ok: res.ok,
        latencyMs: Date.now() - start,
        message: res.ok ? "Conectado à API-Football (v3)" : `HTTP ${res.status}`,
      };
    } catch (err) {
      return {
        ok: false,
        latencyMs: Date.now() - start,
        message: err instanceof Error ? err.message : "Erro de rede",
      };
    }
  }
}
