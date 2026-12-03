import type { SportsDataAdapter } from "./base.adapter";
import type { MatchDTO } from "../types";

/**
 * Demonstrative Sports Feed Adapter.
 * Explicitly marks every record with `isDemoData: true` and `dataSource: "demo_feed"`
 * so simulated odds are NEVER presented as real market odds.
 */
export class DemoFeedAdapter implements SportsDataAdapter {
  readonly providerKey = "demo_feed";
  readonly isDemoProvider = true;

  async fetchMatches(sportSlug?: string): Promise<MatchDTO[]> {
    const now = Date.now();
    const iso = (offsetMinutes: number) =>
      new Date(now + offsetMinutes * 60_000).toISOString();
    const synced = new Date(now).toISOString();

    const allMatches: MatchDTO[] = [
      {
        id: "demo-match-1",
        externalEventId: "demo-br-fla-pal",
        sportSlug: "futebol",
        sportName: "Futebol",
        leagueName: "Brasileirão Série A",
        leagueCountry: "Brasil",
        homeTeam: { id: "t-fla", name: "Flamengo", shortName: "FLA", badgeColor: "#EF4444" },
        awayTeam: { id: "t-pal", name: "Palmeiras", shortName: "PAL", badgeColor: "#20C997" },
        startsAt: iso(-58),
        status: "live",
        homeScore: 2,
        awayScore: 1,
        matchClock: "64'",
        isDemoData: true,
        dataSource: "demo_feed",
        lastSyncedAt: synced,
        markets: [
          {
            id: "mkt-1-h2h",
            marketKey: "h2h",
            name: "Resultado Final (1X2)",
            status: "open",
            version: 3,
            selections: [
              { id: "sel-1-1", selectionKey: "home", label: "Flamengo", odds: 1.55, isSuspended: false, oddsUpdatedAt: synced, version: 3 },
              { id: "sel-1-x", selectionKey: "draw", label: "Empate", odds: 3.90, isSuspended: false, oddsUpdatedAt: synced, version: 3 },
              { id: "sel-1-2", selectionKey: "away", label: "Palmeiras", odds: 5.40, isSuspended: false, oddsUpdatedAt: synced, version: 3 },
            ],
          },
          {
            id: "mkt-1-ou",
            marketKey: "totals_3_5",
            name: "Total de Gols (3.5)",
            status: "open",
            version: 2,
            selections: [
              { id: "sel-1-o", selectionKey: "over_3_5", label: "Mais de 3.5", odds: 2.15, isSuspended: false, oddsUpdatedAt: synced, version: 2 },
              { id: "sel-1-u", selectionKey: "under_3_5", label: "Menos de 3.5", odds: 1.68, isSuspended: false, oddsUpdatedAt: synced, version: 2 },
            ],
          },
        ],
        statistics: [
          { statKey: "possession", label: "Posse de Bola (%)", homeValue: 56, awayValue: 44 },
          { statKey: "shots_on_target", label: "Chutes no Gol", homeValue: 6, awayValue: 3 },
          { statKey: "corners", label: "Escanteios", homeValue: 7, awayValue: 4 },
        ],
      },
      {
        id: "demo-match-2",
        externalEventId: "demo-br-bah-bot",
        sportSlug: "futebol",
        sportName: "Futebol",
        leagueName: "Brasileirão Série A",
        leagueCountry: "Brasil",
        homeTeam: { id: "t-bah", name: "Bahia", shortName: "BAH", badgeColor: "#3B82F6" },
        awayTeam: { id: "t-bot", name: "Botafogo", shortName: "BOT", badgeColor: "#FFFFFF" },
        startsAt: iso(135),
        status: "scheduled",
        homeScore: 0,
        awayScore: 0,
        isDemoData: true,
        dataSource: "demo_feed",
        lastSyncedAt: synced,
        markets: [
          {
            id: "mkt-2-h2h",
            marketKey: "h2h",
            name: "Resultado Final (1X2)",
            status: "open",
            version: 1,
            selections: [
              { id: "sel-2-1", selectionKey: "home", label: "Bahia", odds: 2.35, isSuspended: false, oddsUpdatedAt: synced, version: 1 },
              { id: "sel-2-x", selectionKey: "draw", label: "Empate", odds: 3.20, isSuspended: false, oddsUpdatedAt: synced, version: 1 },
              { id: "sel-2-2", selectionKey: "away", label: "Botafogo", odds: 3.05, isSuspended: false, oddsUpdatedAt: synced, version: 1 },
            ],
          },
        ],
      },
      {
        id: "demo-match-3",
        externalEventId: "demo-ucl-rma-mci",
        sportSlug: "futebol",
        sportName: "Futebol",
        leagueName: "UEFA Champions League",
        leagueCountry: "Europa",
        homeTeam: { id: "t-rma", name: "Real Madrid", shortName: "RMA", badgeColor: "#F5C542" },
        awayTeam: { id: "t-mci", name: "Manchester City", shortName: "MCI", badgeColor: "#38BDF8" },
        startsAt: iso(240),
        status: "scheduled",
        homeScore: 0,
        awayScore: 0,
        isDemoData: true,
        dataSource: "demo_feed",
        lastSyncedAt: synced,
        markets: [
          {
            id: "mkt-3-h2h",
            marketKey: "h2h",
            name: "Resultado Final (1X2)",
            status: "open",
            version: 1,
            selections: [
              { id: "sel-3-1", selectionKey: "home", label: "Real Madrid", odds: 2.45, isSuspended: false, oddsUpdatedAt: synced, version: 1 },
              { id: "sel-3-x", selectionKey: "draw", label: "Empate", odds: 3.50, isSuspended: false, oddsUpdatedAt: synced, version: 1 },
              { id: "sel-3-2", selectionKey: "away", label: "Man City", odds: 2.75, isSuspended: false, oddsUpdatedAt: synced, version: 1 },
            ],
          },
        ],
      },
      {
        id: "demo-match-4",
        externalEventId: "demo-nba-lal-bos",
        sportSlug: "basquete",
        sportName: "Basquete",
        leagueName: "NBA",
        leagueCountry: "EUA",
        homeTeam: { id: "t-lal", name: "LA Lakers", shortName: "LAL", badgeColor: "#F5C542" },
        awayTeam: { id: "t-bos", name: "Boston Celtics", shortName: "BOS", badgeColor: "#20C997" },
        startsAt: iso(-32),
        status: "live",
        homeScore: 78,
        awayScore: 81,
        matchClock: "Q3 04:18",
        isDemoData: true,
        dataSource: "demo_feed",
        lastSyncedAt: synced,
        markets: [
          {
            id: "mkt-4-h2h",
            marketKey: "h2h",
            name: "Vencedor da Partida",
            status: "open",
            version: 4,
            selections: [
              { id: "sel-4-1", selectionKey: "home", label: "LA Lakers", odds: 2.20, isSuspended: false, oddsUpdatedAt: synced, version: 4 },
              { id: "sel-4-2", selectionKey: "away", label: "Boston Celtics", odds: 1.66, isSuspended: false, oddsUpdatedAt: synced, version: 4 },
            ],
          },
        ],
        statistics: [
          { statKey: "fg_pct", label: "Aproveitamento FG (%)", homeValue: 48, awayValue: 51 },
          { statKey: "rebounds", label: "Rebotes", homeValue: 31, awayValue: 34 },
        ],
      },
      {
        id: "demo-match-5",
        externalEventId: "demo-atp-alc-sin",
        sportSlug: "tenis",
        sportName: "Tênis",
        leagueName: "ATP Tour Masters 1000",
        leagueCountry: "Internacional",
        homeTeam: { id: "t-alc", name: "C. Alcaraz", shortName: "ALC", badgeColor: "#F5C542" },
        awayTeam: { id: "t-sin", name: "J. Sinner", shortName: "SIN", badgeColor: "#EF4444" },
        startsAt: iso(90),
        status: "scheduled",
        homeScore: 0,
        awayScore: 0,
        isDemoData: true,
        dataSource: "demo_feed",
        lastSyncedAt: synced,
        markets: [
          {
            id: "mkt-5-h2h",
            marketKey: "h2h",
            name: "Vencedor do Jogo",
            status: "open",
            version: 1,
            selections: [
              { id: "sel-5-1", selectionKey: "home", label: "C. Alcaraz", odds: 1.92, isSuspended: false, oddsUpdatedAt: synced, version: 1 },
              { id: "sel-5-2", selectionKey: "away", label: "J. Sinner", odds: 1.88, isSuspended: false, oddsUpdatedAt: synced, version: 1 },
            ],
          },
        ],
      },
      {
        id: "demo-match-6",
        externalEventId: "demo-vol-sad-ses",
        sportSlug: "volei",
        sportName: "Vôlei",
        leagueName: "Superliga Masculina",
        leagueCountry: "Brasil",
        homeTeam: { id: "t-sad", name: "Sada Cruzeiro", shortName: "SAD", badgeColor: "#3B82F6" },
        awayTeam: { id: "t-ses", name: "SESI Bauru", shortName: "SES", badgeColor: "#EF4444" },
        startsAt: iso(180),
        status: "scheduled",
        homeScore: 0,
        awayScore: 0,
        isDemoData: true,
        dataSource: "demo_feed",
        lastSyncedAt: synced,
        markets: [
          {
            id: "mkt-6-h2h",
            marketKey: "h2h",
            name: "Vencedor (Sets)",
            status: "open",
            version: 1,
            selections: [
              { id: "sel-6-1", selectionKey: "home", label: "Sada Cruzeiro", odds: 1.48, isSuspended: false, oddsUpdatedAt: synced, version: 1 },
              { id: "sel-6-2", selectionKey: "away", label: "SESI Bauru", odds: 2.55, isSuspended: false, oddsUpdatedAt: synced, version: 1 },
            ],
          },
        ],
      },
      {
        id: "demo-match-7",
        externalEventId: "demo-cs2-fur-nav",
        sportSlug: "esports",
        sportName: "eSports",
        leagueName: "CS2 Major Series",
        leagueCountry: "Global",
        homeTeam: { id: "t-fur", name: "FURIA", shortName: "FUR", badgeColor: "#FFFFFF" },
        awayTeam: { id: "t-nav", name: "Natus Vincere", shortName: "NAVI", badgeColor: "#F5C542" },
        startsAt: iso(-18),
        status: "live",
        homeScore: 1,
        awayScore: 1,
        matchClock: "Mapa 3 • 9-8",
        isDemoData: true,
        dataSource: "demo_feed",
        lastSyncedAt: synced,
        markets: [
          {
            id: "mkt-7-h2h",
            marketKey: "h2h",
            name: "Vencedor da Série (MD3)",
            status: "open",
            version: 2,
            selections: [
              { id: "sel-7-1", selectionKey: "home", label: "FURIA", odds: 1.85, isSuspended: false, oddsUpdatedAt: synced, version: 2 },
              { id: "sel-7-2", selectionKey: "away", label: "NAVI", odds: 1.95, isSuspended: false, oddsUpdatedAt: synced, version: 2 },
            ],
          },
        ],
      },
    ];

    if (sportSlug && sportSlug !== "all") {
      return allMatches.filter((m) => m.sportSlug === sportSlug);
    }
    return allMatches;
  }

  async healthCheck() {
    return {
      ok: true,
      latencyMs: 2,
      message: "Feed demonstrativo ativo (configure THE_ODDS_API_KEY para cotações reais)",
    };
  }
}
