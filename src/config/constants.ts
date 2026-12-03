export const OXEBET_BRAND = {
  name: "OXEBET",
  slogan: "SUA JOGADA. SUA EMOÇÃO.",
  colors: {
    black: "#090B10",
    graphite: "#111722",
    card: "#1B2430",
    yellow: "#F5C542",
    white: "#FFFFFF",
    gray: "#929BAA",
    green: "#20C997",
    red: "#EF4444",
  },
} as const;

export const SUPPORTED_SPORTS = [
  { slug: "futebol", name: "Futebol", apiKey: "soccer_brazil_campeonato" },
  { slug: "basquete", name: "Basquete", apiKey: "basketball_nba" },
  { slug: "tenis", name: "Tênis", apiKey: "tennis_atp_french_open" },
  { slug: "volei", name: "Vôlei", apiKey: "volleyball_superliga" },
  { slug: "esports", name: "eSports", apiKey: "esports_cs2" },
  { slug: "mma", name: "MMA / UFC", apiKey: "mma_mixed_martial_arts" },
  { slug: "boxe", name: "Boxe", apiKey: "boxing_boxing" },
  { slug: "nfl", name: "Futebol Americano", apiKey: "americanfootball_nfl" },
  { slug: "hoquei", name: "Hóquei (NHL)", apiKey: "icehockey_nhl" },
  { slug: "handebol", name: "Handebol", apiKey: "handball_germany_bundesliga" },
] as const;

export const ADMIN_ROLES = [
  "superadmin",
  "admin",
  "operator",
  "support",
  "auditor",
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];
