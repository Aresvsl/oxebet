-- =============================================================================
-- OXEBET Migration 002: Sports, Leagues, Teams, Matches, Stats, Markets & Odds
-- =============================================================================

CREATE TABLE public.sports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  external_key TEXT,
  icon_name TEXT NOT NULL DEFAULT 'trophy',
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.leagues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sport_id UUID NOT NULL REFERENCES public.sports(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Internacional',
  external_key TEXT,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_leagues_sport_id ON public.leagues(sport_id);

CREATE TABLE public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sport_id UUID NOT NULL REFERENCES public.sports(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  badge_url TEXT,
  external_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (sport_id, name)
);

CREATE INDEX idx_teams_sport_id ON public.teams(sport_id);

CREATE TABLE public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sport_id UUID NOT NULL REFERENCES public.sports(id) ON DELETE RESTRICT,
  league_id UUID NOT NULL REFERENCES public.leagues(id) ON DELETE RESTRICT,
  home_team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT,
  away_team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT,
  external_event_id TEXT UNIQUE,
  starts_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'live', 'halftime', 'finished', 'postponed', 'cancelled', 'suspended')),
  home_score INT NOT NULL DEFAULT 0 CHECK (home_score >= 0),
  away_score INT NOT NULL DEFAULT 0 CHECK (away_score >= 0),
  match_clock TEXT,
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE,
  data_source TEXT NOT NULL DEFAULT 'manual',
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (home_team_id <> away_team_id)
);

CREATE INDEX idx_matches_sport_status ON public.matches(sport_id, status);
CREATE INDEX idx_matches_league_id ON public.matches(league_id);
CREATE INDEX idx_matches_starts_at ON public.matches(starts_at);

CREATE TRIGGER trg_matches_updated_at
  BEFORE UPDATE ON public.matches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.match_statistics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  stat_key TEXT NOT NULL,
  home_value NUMERIC(10, 2) NOT NULL DEFAULT 0,
  away_value NUMERIC(10, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (match_id, stat_key)
);

CREATE INDEX idx_match_statistics_match_id ON public.match_statistics(match_id);

CREATE TABLE public.markets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  market_key TEXT NOT NULL, -- e.g. 'h2h', 'totals', 'btts'
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'suspended', 'closed', 'settled', 'void')),
  version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (match_id, market_key)
);

CREATE INDEX idx_markets_match_id ON public.markets(match_id);

CREATE TRIGGER trg_markets_updated_at
  BEFORE UPDATE ON public.markets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.market_selections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL REFERENCES public.markets(id) ON DELETE CASCADE,
  selection_key TEXT NOT NULL, -- e.g. 'home', 'draw', 'away', 'over_2_5'
  label TEXT NOT NULL,
  odds NUMERIC(10, 4) NOT NULL CHECK (odds >= 1.01),
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  is_winner BOOLEAN,
  odds_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  version INT NOT NULL DEFAULT 1,
  UNIQUE (market_id, selection_key)
);

CREATE INDEX idx_market_selections_market_id ON public.market_selections(market_id);

CREATE TABLE public.odds_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  market_id UUID NOT NULL REFERENCES public.markets(id) ON DELETE CASCADE,
  selection_id UUID NOT NULL REFERENCES public.market_selections(id) ON DELETE CASCADE,
  odds NUMERIC(10, 4) NOT NULL CHECK (odds >= 1.01),
  is_live BOOLEAN NOT NULL DEFAULT FALSE,
  source_provider TEXT NOT NULL,
  version INT NOT NULL,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_odds_snapshots_selection_time ON public.odds_snapshots(selection_id, captured_at DESC);
CREATE INDEX idx_odds_snapshots_match_id ON public.odds_snapshots(match_id);
