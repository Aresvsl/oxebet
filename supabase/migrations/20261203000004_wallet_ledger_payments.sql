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
