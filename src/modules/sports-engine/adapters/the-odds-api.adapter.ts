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

const SPORT_KEY_MAP: Record<string, { slug: MatchDTO["sportSlug"]; name: string; apiKey: string }> = {
  all: { slug: "futebol", name: "Destaques", apiKey: "upcoming" },
  futebol: { slug: "futebol", name: "Futebol", apiKey: "soccer_brazil_campeonato" },
  basquete: { slug: "basquete", name: "Basquete", apiKey: "basketball_nba" },
  tenis: { slug: "tenis", name: "Tênis", apiKey: "tennis_atp_french_open" },
};

export class TheOddsApiAdapter implements SportsDataAdapter {
  readonly providerKey = "the_odds_api";
  readonly isDemoProvider = false;

  constructor(
    private readonly apiKey: string,
    private readonly baseUrl: string = "https://api.the-odds-api.com/v4"
  ) {}

  async fetchMatches(sportSlug: string = "futebol"): Promise<MatchDTO[]> {
    const mapped = SPORT_KEY_MAP[sportSlug] ?? SPORT_KEY_MAP.futebol;
    const url = `${this.baseUrl}/sports/${mapped.apiKey}/odds/?apiKey=${this.apiKey}&regions=eu&markets=h2h`;

    const res = await fetch(url, { next: { revalidate: 60 } });
    if (!res.ok) {
      throw new Error(`TheOddsApi error ${res.status}: ${res.statusText}`);
    }

    const events = (await res.json()) as OddsApiEvent[];
    const now = new Date().toISOString();

    return events.slice(0, 12).map((ev) => {
      const bookmaker = ev.bookmakers[0];
      const h2h = bookmaker?.markets.find((m) => m.key === "h2h");
      const startsMs = new Date(ev.commence_time).getTime();
      const isLive = startsMs <= Date.now();

      return {
        id: `toa-${ev.id}`,
        externalEventId: ev.id,
        sportSlug: mapped.slug,
        sportName: mapped.name,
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
        status: isLive ? "live" : "scheduled",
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
                status: "open",
                version: 1,
                selections: h2h.outcomes.map((o, idx) => ({
                  id: `sel-${ev.id}-h2h-${idx}`,
                  selectionKey: o.name === ev.home_team ? "home" : o.name === ev.away_team ? "away" : "draw",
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
