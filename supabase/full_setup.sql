-- =============================================================================
-- OXEBET Migration 001: Core Auth, Profiles, RBAC & User Sessions
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper schema for internal security functions (not exposed via Data API)
CREATE SCHEMA IF NOT EXISTS oxebet_internal;

-- Updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. profiles (linked to auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  display_name TEXT,
  cpf_hash TEXT UNIQUE, -- Never store raw CPF in plain text where avoidable
  birth_date DATE,
  phone TEXT,
  phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  avatar_url TEXT,
  kyc_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (kyc_status IN ('unverified', 'pending', 'verified', 'rejected')),
  age_verified BOOLEAN NOT NULL DEFAULT FALSE,
  account_status TEXT NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'suspended', 'self_excluded', 'closed')),
  lgpd_consent_at TIMESTAMPTZ,
  marketing_consent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. permissions & user_roles (Server-verified RBAC)
-- -----------------------------------------------------------------------------
CREATE TABLE public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE, -- e.g. 'matches.manage', 'risk.view', 'compliance.audit'
  description TEXT NOT NULL,
  module TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('superadmin', 'admin', 'operator', 'support', 'auditor', 'user')),
  granted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role)
);

CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);

CREATE TABLE public.role_permissions (
  role TEXT NOT NULL CHECK (role IN ('superadmin', 'admin', 'operator', 'support', 'auditor', 'user')),
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role, permission_id)
);

-- Internal RBAC check function (used by RLS policies)
CREATE OR REPLACE FUNCTION oxebet_internal.has_admin_role(p_user_id UUID, p_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = p_user_id
      AND ur.role = ANY(p_roles)
  );
$$;

-- User session & connected device tracking (for Section 5)
CREATE TABLE public.user_sessions_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  device_label TEXT NOT NULL,
  ip_address INET,
  user_agent TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_sessions_log_user_id ON public.user_sessions_log(user_id);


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


-- =============================================================================
-- OXEBET Migration 003: Demo Environment & Real Betting Tables (Strictly Separated)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- DEMO WALLETS & DEMO BETTING (Isolated from real financial tables)
-- -----------------------------------------------------------------------------
CREATE TABLE public.demo_wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  balance_cents BIGINT NOT NULL DEFAULT 100000 CHECK (balance_cents >= 0), -- R$ 1.000,00 fictÃ­cios
  reserved_cents BIGINT NOT NULL DEFAULT 0 CHECK (reserved_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'BRL_DEMO',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_demo_wallets_updated_at
  BEFORE UPDATE ON public.demo_wallets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.demo_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  demo_wallet_id UUID NOT NULL REFERENCES public.demo_wallets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL UNIQUE,
  tx_type TEXT NOT NULL CHECK (tx_type IN ('demo_grant', 'bet_stake', 'bet_payout', 'bet_refund')),
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  balance_after_cents BIGINT NOT NULL CHECK (balance_after_cents >= 0),
  reference_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_demo_transactions_user_id ON public.demo_transactions(user_id, created_at DESC);

CREATE TABLE public.demo_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL UNIQUE,
  ticket_type TEXT NOT NULL CHECK (ticket_type IN ('single', 'multiple')),
  stake_cents BIGINT NOT NULL CHECK (stake_cents > 0),
  total_odds NUMERIC(12, 4) NOT NULL CHECK (total_odds >= 1.01),
  potential_return_cents BIGINT NOT NULL CHECK (potential_return_cents > 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'won', 'lost', 'void', 'cancelled')),
  settled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_demo_tickets_user_id ON public.demo_tickets(user_id, created_at DESC);

CREATE TABLE public.demo_ticket_selections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.demo_tickets(id) ON DELETE CASCADE,
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE RESTRICT,
  market_id UUID NOT NULL REFERENCES public.markets(id) ON DELETE RESTRICT,
  selection_id UUID NOT NULL REFERENCES public.market_selections(id) ON DELETE RESTRICT,
  odds_at_placement NUMERIC(10, 4) NOT NULL CHECK (odds_at_placement >= 1.01),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'won', 'lost', 'void'))
);

CREATE INDEX idx_demo_ticket_selections_ticket_id ON public.demo_ticket_selections(ticket_id);

-- -----------------------------------------------------------------------------
-- FUTURE REAL BETTING TABLES (Gated by REAL_BETTING_ENABLED=true)
-- -----------------------------------------------------------------------------
CREATE TABLE public.bet_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  idempotency_key TEXT NOT NULL UNIQUE,
  ticket_type TEXT NOT NULL CHECK (ticket_type IN ('single', 'multiple')),
  stake_cents BIGINT NOT NULL CHECK (stake_cents > 0),
  total_odds NUMERIC(12, 4) NOT NULL CHECK (total_odds >= 1.01),
  potential_return_cents BIGINT NOT NULL CHECK (potential_return_cents > 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'won', 'lost', 'void', 'cancelled')),
  ip_address INET,
  settled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_bet_tickets_user_id ON public.bet_tickets(user_id, created_at DESC);

CREATE TABLE public.bet_selections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.bet_tickets(id) ON DELETE CASCADE,
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE RESTRICT,
  market_id UUID NOT NULL REFERENCES public.markets(id) ON DELETE RESTRICT,
  selection_id UUID NOT NULL REFERENCES public.market_selections(id) ON DELETE RESTRICT,
  odds_at_placement NUMERIC(10, 4) NOT NULL CHECK (odds_at_placement >= 1.01),
  market_version INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'won', 'lost', 'void'))
);

CREATE INDEX idx_bet_selections_ticket_id ON public.bet_selections(ticket_id);
CREATE INDEX idx_bet_selections_match_id ON public.bet_selections(match_id);

CREATE TABLE public.settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL UNIQUE REFERENCES public.bet_tickets(id) ON DELETE RESTRICT,
  outcome TEXT NOT NULL CHECK (outcome IN ('won', 'lost', 'void')),
  payout_cents BIGINT NOT NULL DEFAULT 0 CHECK (payout_cents >= 0),
  settled_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason TEXT,
  is_re_settlement BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =============================================================================
-- OXEBET Migration 004: Real Wallet Accounts, Double-Entry Ledger & Payments
-- (Operations blocked until REAL_MONEY_ENABLED=true & regulatory approval)
-- =============================================================================

CREATE TABLE public.wallet_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT, -- NULL for system/house accounts
  account_code TEXT NOT NULL UNIQUE, -- e.g. 'USER:<uuid>', 'HOUSE:POOL', 'HOUSE:FEE', 'PSP:PIX'
  account_type TEXT NOT NULL CHECK (account_type IN ('user_available', 'user_reserved', 'user_blocked', 'house_pool', 'psp_clearing')),
  available_cents BIGINT NOT NULL DEFAULT 0 CHECK (available_cents >= 0),
  reserved_cents BIGINT NOT NULL DEFAULT 0 CHECK (reserved_cents >= 0),
  blocked_cents BIGINT NOT NULL DEFAULT 0 CHECK (blocked_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'BRL',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_wallet_accounts_user_id ON public.wallet_accounts(user_id);

CREATE TRIGGER trg_wallet_accounts_updated_at
  BEFORE UPDATE ON public.wallet_accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Double-entry immutable ledger
CREATE TABLE public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_group_id UUID NOT NULL, -- Pairs debit + credit rows; sum of signed amounts per group = 0
  idempotency_key TEXT NOT NULL UNIQUE,
  debit_account_id UUID NOT NULL REFERENCES public.wallet_accounts(id) ON DELETE RESTRICT,
  credit_account_id UUID NOT NULL REFERENCES public.wallet_accounts(id) ON DELETE RESTRICT,
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  entry_type TEXT NOT NULL CHECK (
    entry_type IN ('deposit', 'withdrawal', 'bet_reserve', 'bet_release', 'bet_payout', 'chargeback', 'refund', 'adjustment')
  ),
  origin TEXT NOT NULL,
  reference_type TEXT,
  reference_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (debit_account_id <> credit_account_id)
);

CREATE INDEX idx_ledger_entries_group ON public.ledger_entries(transaction_group_id);
CREATE INDEX idx_ledger_entries_debit ON public.ledger_entries(debit_account_id, created_at DESC);
CREATE INDEX idx_ledger_entries_credit ON public.ledger_entries(credit_account_id, created_at DESC);

-- Immutability guard: NEVER allow manual UPDATE or DELETE on accounted ledger entries
CREATE OR REPLACE FUNCTION oxebet_internal.prevent_immutable_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Immutability violation: % is not permitted on %', TG_OP, TG_TABLE_NAME;
END;
$$;

CREATE TRIGGER trg_ledger_entries_immutable
  BEFORE UPDATE OR DELETE ON public.ledger_entries
  FOR EACH ROW EXECUTE FUNCTION oxebet_internal.prevent_immutable_mutation();

-- -----------------------------------------------------------------------------
-- Payment Requests (Deposits) & Withdrawal Requests
-- -----------------------------------------------------------------------------
CREATE TABLE public.payment_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  idempotency_key TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL DEFAULT 'pix_sandbox',
  provider_tx_id TEXT UNIQUE,
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  currency TEXT NOT NULL DEFAULT 'BRL',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'failed', 'refunded', 'expired')),
  qr_code_payload TEXT,
  expires_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payment_requests_user_id ON public.payment_requests(user_id, created_at DESC);

CREATE TRIGGER trg_payment_requests_updated_at
  BEFORE UPDATE ON public.payment_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.withdrawal_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  idempotency_key TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL DEFAULT 'pix_sandbox',
  provider_payout_id TEXT UNIQUE,
  pix_key_type TEXT NOT NULL CHECK (pix_key_type IN ('cpf', 'email', 'phone', 'evp')),
  pix_key_masked TEXT NOT NULL,
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review', 'approved', 'processing', 'paid', 'rejected', 'failed')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  rejection_reason TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_withdrawal_requests_user_id ON public.withdrawal_requests(user_id, created_at DESC);

CREATE TRIGGER trg_withdrawal_requests_updated_at
  BEFORE UPDATE ON public.withdrawal_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- =============================================================================
-- OXEBET Migration 005: Risk, Compliance, Admin, Content, Audit & Auto Engine
-- =============================================================================

CREATE TABLE public.risk_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope TEXT NOT NULL CHECK (scope IN ('global', 'sport', 'league', 'match', 'market')),
  scope_id UUID,
  max_stake_cents BIGINT NOT NULL CHECK (max_stake_cents > 0),
  max_payout_cents BIGINT NOT NULL CHECK (max_payout_cents > 0),
  max_event_exposure_cents BIGINT NOT NULL CHECK (max_event_exposure_cents > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_risk_limits_updated_at
  BEFORE UPDATE ON public.risk_limits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.risk_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  alert_type TEXT NOT NULL, -- 'exposure_threshold', 'odd_anomaly', 'concentration', 'suspicious_pattern'
  match_id UUID REFERENCES public.matches(id) ON DELETE SET NULL,
  market_id UUID REFERENCES public.markets(id) ON DELETE SET NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved', 'dismissed')),
  resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_risk_alerts_status_severity ON public.risk_alerts(status, severity, created_at DESC);

CREATE TABLE public.favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('match', 'league', 'team', 'sport')),
  entity_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, entity_type, entity_id)
);

CREATE INDEX idx_favorites_user_id ON public.favorites(user_id);

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('match_alert', 'result_alert', 'security', 'system', 'compliance')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  action_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

CREATE TABLE public.banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  cta_label TEXT,
  cta_href TEXT,
  image_url TEXT,
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  content TEXT NOT NULL,
  sport_slug TEXT,
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_published BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  ip_address INET,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_actor ON public.audit_logs(actor_id);

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION oxebet_internal.prevent_immutable_mutation();

CREATE TABLE public.api_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_key TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('sports_data', 'odds', 'payments', 'kyc', 'notifications')),
  status TEXT NOT NULL DEFAULT 'healthy' CHECK (status IN ('healthy', 'degraded', 'down', 'unconfigured')),
  last_checked_at TIMESTAMPTZ,
  last_error TEXT,
  config_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.sync_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('running', 'success', 'failed', 'skipped')),
  interval_seconds INT NOT NULL DEFAULT 300 CHECK (interval_seconds >= 30),
  items_processed INT NOT NULL DEFAULT 0,
  duration_ms INT,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

CREATE INDEX idx_sync_jobs_name_started ON public.sync_jobs(job_name, started_at DESC);

CREATE TABLE public.responsible_gambling (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  daily_deposit_limit_cents BIGINT CHECK (daily_deposit_limit_cents > 0),
  weekly_deposit_limit_cents BIGINT CHECK (weekly_deposit_limit_cents > 0),
  daily_stake_limit_cents BIGINT CHECK (daily_stake_limit_cents > 0),
  session_timeout_minutes INT CHECK (session_timeout_minutes >= 15),
  self_excluded_until TIMESTAMPTZ,
  cool_off_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_responsible_gambling_updated_at
  BEFORE UPDATE ON public.responsible_gambling
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.system_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  is_protected BOOLEAN NOT NULL DEFAULT FALSE, -- Protected settings cannot be altered by operational admins
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =============================================================================
-- OXEBET Migration 006: Row Level Security (RLS) Policies & Grants
-- =============================================================================
-- Every table in `public` has RLS enabled.
-- Uses `(select auth.uid())` and explicit `TO authenticated` / `TO anon`.
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sessions_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.markets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_selections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.odds_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_ticket_selections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bet_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bet_selections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sync_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responsible_gambling ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- 1. Public read-only catalog & sports feed tables
CREATE POLICY "public_read_sports" ON public.sports FOR SELECT TO anon, authenticated USING (is_active = TRUE);
CREATE POLICY "public_read_leagues" ON public.leagues FOR SELECT TO anon, authenticated USING (is_active = TRUE);
CREATE POLICY "public_read_teams" ON public.teams FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "public_read_matches" ON public.matches FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "public_read_match_stats" ON public.match_statistics FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "public_read_markets" ON public.markets FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "public_read_selections" ON public.market_selections FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "public_read_odds_snapshots" ON public.odds_snapshots FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "public_read_banners" ON public.banners FOR SELECT TO anon, authenticated USING (is_active = TRUE);
CREATE POLICY "public_read_news" ON public.news FOR SELECT TO anon, authenticated USING (is_published = TRUE);

-- 2. Profiles & user-owned data
CREATE POLICY "users_select_own_profile" ON public.profiles
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = id OR oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'support', 'auditor']));

CREATE POLICY "users_update_own_profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "users_manage_own_sessions" ON public.user_sessions_log
  FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "users_manage_own_favorites" ON public.favorites
  FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "users_read_own_notifications" ON public.notifications
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "users_update_own_notifications" ON public.notifications
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "users_manage_own_rg" ON public.responsible_gambling
  FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- 3. Demo Wallets & Demo Tickets (User read own; writes via server RPC/service role)
CREATE POLICY "users_read_own_demo_wallet" ON public.demo_wallets
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "users_read_own_demo_tx" ON public.demo_transactions
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "users_read_own_demo_tickets" ON public.demo_tickets
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "users_read_own_demo_selections" ON public.demo_ticket_selections
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.demo_tickets dt
      WHERE dt.id = ticket_id AND dt.user_id = (select auth.uid())
    )
  );

-- 4. Real Financial & Betting Tables (Strict read-only for owner/auditor; writes strictly server-side)
CREATE POLICY "users_read_own_wallet_accounts" ON public.wallet_accounts
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'auditor']));

CREATE POLICY "auditors_read_ledger" ON public.ledger_entries
  FOR SELECT TO authenticated
  USING (
    oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'auditor'])
    OR EXISTS (
      SELECT 1 FROM public.wallet_accounts wa
      WHERE (wa.id = debit_account_id OR wa.id = credit_account_id)
        AND wa.user_id = (select auth.uid())
    )
  );

CREATE POLICY "users_read_own_payments" ON public.payment_requests
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'auditor']));

CREATE POLICY "users_read_own_withdrawals" ON public.withdrawal_requests
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'auditor']));

CREATE POLICY "users_read_own_bet_tickets" ON public.bet_tickets
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'auditor']));

CREATE POLICY "users_read_own_bet_selections" ON public.bet_selections
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bet_tickets bt
      WHERE bt.id = ticket_id AND bt.user_id = (select auth.uid())
    )
    OR oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'auditor'])
  );

CREATE POLICY "auditors_read_settlements" ON public.settlements
  FOR SELECT TO authenticated
  USING (oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'auditor']));

-- 5. Admin, Risk, Audit & System Tables
CREATE POLICY "users_read_own_roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin']));

CREATE POLICY "admins_read_permissions" ON public.permissions
  FOR SELECT TO authenticated
  USING (oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'operator', 'support', 'auditor']));

CREATE POLICY "admins_read_role_permissions" ON public.role_permissions
  FOR SELECT TO authenticated
  USING (oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'auditor']));

CREATE POLICY "admins_read_risk_limits" ON public.risk_limits
  FOR SELECT TO authenticated
  USING (oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'operator', 'auditor']));

CREATE POLICY "admins_read_risk_alerts" ON public.risk_alerts
  FOR SELECT TO authenticated
  USING (oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'operator', 'auditor']));

CREATE POLICY "auditors_read_audit_logs" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'auditor']));

CREATE POLICY "admins_read_integrations" ON public.api_integrations
  FOR SELECT TO authenticated
  USING (oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'operator', 'auditor']));

CREATE POLICY "admins_read_sync_jobs" ON public.sync_jobs
  FOR SELECT TO authenticated
  USING (oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'operator', 'auditor']));

CREATE POLICY "admins_read_system_settings" ON public.system_settings
  FOR SELECT TO authenticated
  USING (oxebet_internal.has_admin_role((select auth.uid()), ARRAY['superadmin', 'admin', 'auditor']));


-- =============================================================================
-- OXEBET Initial Seed Data (Sports, Permissions, Risk Limits, System Settings)
-- =============================================================================

INSERT INTO public.sports (slug, name, external_key, icon_name, display_order) VALUES
  ('futebol', 'Futebol', 'soccer', 'futbol', 1),
  ('basquete', 'Basquete', 'basketball', 'basketball', 2),
  ('tenis', 'TÃªnis', 'tennis', 'tennis', 3),
  ('volei', 'VÃ´lei', 'volleyball', 'volleyball', 4),
  ('esports', 'eSports', 'esports', 'gamepad', 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.permissions (code, description, module) VALUES
  ('admin.dashboard.view', 'Visualizar painel administrativo', 'admin'),
  ('users.manage', 'Gerenciar usuÃ¡rios e status de conta', 'users'),
  ('roles.manage', 'Atribuir papÃ©is administrativos', 'users'),
  ('sports.manage', 'Gerenciar esportes, ligas e partidas', 'sports'),
  ('odds.manage', 'Suspender/reabrir mercados e gerenciar odds', 'odds'),
  ('risk.view', 'Visualizar exposiÃ§Ã£o e alertas de risco', 'risk'),
  ('risk.manage', 'Configurar limites e suspensÃµes preventivas', 'risk'),
  ('compliance.audit', 'Auditar KYC, AML, LGPD e relatÃ³rios regulatÃ³rios', 'compliance'),
  ('auto_engine.manage', 'Configurar e disparar OXEBET AUTO ENGINE', 'automation'),
  ('content.manage', 'Gerenciar banners e notÃ­cias', 'content')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.risk_limits (scope, max_stake_cents, max_payout_cents, max_event_exposure_cents)
SELECT 'global', 500000, 5000000, 25000000
WHERE NOT EXISTS (SELECT 1 FROM public.risk_limits WHERE scope = 'global');

INSERT INTO public.system_settings (key, value, description, is_protected) VALUES
  ('DEMO_MODE_ENABLED', 'true'::jsonb, 'Modo demonstrativo ativo', true),
  ('REAL_BETTING_ENABLED', 'false'::jsonb, 'Apostas reais bloqueadas atÃ© autorizaÃ§Ã£o regulatÃ³ria', true),
  ('REAL_MONEY_ENABLED', 'false'::jsonb, 'OperaÃ§Ãµes com dinheiro real bloqueadas', true),
  ('REAL_DEPOSITS_ENABLED', 'false'::jsonb, 'DepÃ³sitos reais bloqueados', true),
  ('REAL_WITHDRAWALS_ENABLED', 'false'::jsonb, 'Saques reais bloqueados', true)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.api_integrations (provider_key, display_name, category, status) VALUES
  ('the_odds_api', 'The Odds API', 'odds', 'unconfigured'),
  ('sports_results_api', 'Sports Results Provider', 'sports_data', 'unconfigured'),
  ('pix_gateway', 'PIX Gateway (Sandbox)', 'payments', 'unconfigured'),
  ('kyc_provider', 'KYC & Age Verification Provider', 'kyc', 'unconfigured')
ON CONFLICT (provider_key) DO NOTHING;

