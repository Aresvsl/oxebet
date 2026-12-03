import type { SportsDataAdapter } from "./base.adapter";
import type { MatchDTO } from "../types";

interface OddsApiOutcome {
  name: string;
  price: number;
}

interface OddsApiMarket {
  key: string;
  last_update: string;
  outcomes: OddsApiOutcome[];
}

interface OddsApiBookmaker {
  key: string;
  title: string;
  last_update: string;
  markets: OddsApiMarket[];
}

interface OddsApiEvent {
  id: string;
  sport_key: string;
  sport_title: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers: OddsApiBookmaker[];
}

const SPORT_CANDIDATES: Record<string, string[]> = {
  all: ["upcoming"],
  futebol: [
    "soccer_brazil_campeonato",
    "soccer_epl",
    "soccer_spain_la_liga",
    "soccer_argentina_primera_division",
  ],
  basquete: ["basketball_nba", "basketball_euroleague"],
  tenis: ["upcoming"],
  volei: ["upcoming"],
  esports: ["upcoming"],
};

function resolveSportMeta(sportKey: string): {
  slug: MatchDTO["sportSlug"];
  name: string;
} {
  if (sportKey.startsWith("soccer_")) return { slug: "futebol", name: "Futebol" };
  if (sportKey.startsWith("basketball_")) return { slug: "basquete", name: "Basquete" };
  if (sportKey.startsWith("tennis_")) return { slug: "tenis", name: "Tênis" };
  if (sportKey.startsWith("volleyball_")) return { slug: "volei", name: "Vôlei" };
  if (sportKey.startsWith("esports_")) return { slug: "esports", name: "eSports" };
  return { slug: "futebol", name: "Esportes" };
}

const cache = new Map<string, { data: MatchDTO[]; expiresAt: number }>();
const CACHE_TTL_MS = 120_000; // 2 min cache to protect API quota

export class TheOddsApiAdapter implements SportsDataAdapter {
  readonly providerKey = "the_odds_api";
  readonly isDemoProvider = false;

  constructor(
    private readonly apiKey: string,
    private readonly baseUrl: string = "https://api.the-odds-api.com/v4"
  ) {}

  private async fetchSportKey(apiKeySlug: string): Promise<OddsApiEvent[]> {
    const url = `${this.baseUrl}/sports/${apiKeySlug}/odds/?apiKey=${this.apiKey}&regions=eu&markets=h2h`;
    const res = await fetch(url, { next: { revalidate: 120 } });
    if (!res.ok) {
      return [];
    }
    return (await res.json()) as OddsApiEvent[];
  }

  async fetchMatches(sportSlug: string = "all"): Promise<MatchDTO[]> {
    const cached = cache.get(sportSlug);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const candidates = SPORT_CANDIDATES[sportSlug] ?? SPORT_CANDIDATES.all;
    let events: OddsApiEvent[] = [];

    for (const candidate of candidates) {
      const fetched = await this.fetchSportKey(candidate);
      if (fetched.length > 0) {
        events = [...events, ...fetched];
        if (events.length >= 12) break;
      }
    }

    // For tenis/volei/esports when using "upcoming", filter if any exist
    if (["tenis", "volei", "esports"].includes(sportSlug)) {
      const prefixMap: Record<string, string> = {
        tenis: "tennis_",
        volei: "volleyball_",
        esports: "esports_",
      };
      events = events.filter((e) => e.sport_key.startsWith(prefixMap[sportSlug]));
    }

    const now = new Date().toISOString();
    const mapped = events.slice(0, 14).map((ev) => {
      const bookmaker = ev.bookmakers[0];
      const h2h = bookmaker?.markets.find((m) => m.key === "h2h");
      const startsMs = new Date(ev.commence_time).getTime();
      const isLive = startsMs <= Date.now();
      const meta = resolveSportMeta(ev.sport_key);

      return {
        id: `toa-${ev.id}`,
        externalEventId: ev.id,
        sportSlug: meta.slug,
        sportName: meta.name,
        leagueName: ev.sport_title,
        leagueCountry: "Internacional",
        homeTeam: {
          id: `team-${ev.home_team.toLowerCase().replace(/\s+/g, "-")}`,
          name: ev.home_team,
          shortName: ev.home_team.slice(0, 3).toUpperCase(),
          badgeColor: "#F5C542",
        },
        awayTeam: {
          id: `team-${ev.away_team.toLowerCase().replace(/\s+/g, "-")}`,
          name: ev.away_team,
          shortName: ev.away_team.slice(0, 3).toUpperCase(),
          badgeColor: "#20C997",
        },
        startsAt: ev.commence_time,
        status: isLive ? ("live" as const) : ("scheduled" as const),
        homeScore: 0,
        awayScore: 0,
        isDemoData: false,
        dataSource: `the_odds_api:${bookmaker?.key ?? "consensus"}`,
        lastSyncedAt: now,
        markets: h2h
          ? [
              {
                id: `mkt-${ev.id}-h2h`,
                marketKey: "h2h",
                name: "Resultado Final",
                status: "open" as const,
                version: 1,
                selections: h2h.outcomes.map((o, idx) => ({
                  id: `sel-${ev.id}-h2h-${idx}`,
                  selectionKey:
                    o.name === ev.home_team
                      ? "home"
                      : o.name === ev.away_team
                      ? "away"
                      : "draw",
                  label: o.name === "Draw" ? "Empate" : o.name,
                  odds: Number(o.price.toFixed(2)),
                  isSuspended: false,
                  oddsUpdatedAt: h2h.last_update || now,
                  version: 1,
                })),
              },
            ]
          : [],
      };
    });

    cache.set(sportSlug, { data: mapped, expiresAt: Date.now() + CACHE_TTL_MS });
    return mapped;
  }

  async healthCheck() {
    const start = Date.now();
    try {
      const res = await fetch(`${this.baseUrl}/sports/?apiKey=${this.apiKey}`);
      return {
        ok: res.ok,
        latencyMs: Date.now() - start,
        message: res.ok ? "Conectado à The Odds API" : `HTTP ${res.status}`,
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
