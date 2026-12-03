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
