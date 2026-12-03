-- =============================================================================
-- OXEBET Migration 003: Demo Environment & Real Betting Tables (Strictly Separated)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- DEMO WALLETS & DEMO BETTING (Isolated from real financial tables)
-- -----------------------------------------------------------------------------
CREATE TABLE public.demo_wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  balance_cents BIGINT NOT NULL DEFAULT 100000 CHECK (balance_cents >= 0), -- R$ 1.000,00 fictícios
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
