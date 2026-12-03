-- =============================================================================
-- OXEBET Initial Seed Data (Sports, Permissions, Risk Limits, System Settings)
-- =============================================================================

INSERT INTO public.sports (slug, name, external_key, icon_name, display_order) VALUES
  ('futebol', 'Futebol', 'soccer', 'futbol', 1),
  ('basquete', 'Basquete', 'basketball', 'basketball', 2),
  ('tenis', 'Tênis', 'tennis', 'tennis', 3),
  ('volei', 'Vôlei', 'volleyball', 'volleyball', 4),
  ('esports', 'eSports', 'esports', 'gamepad', 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.permissions (code, description, module) VALUES
  ('admin.dashboard.view', 'Visualizar painel administrativo', 'admin'),
  ('users.manage', 'Gerenciar usuários e status de conta', 'users'),
  ('roles.manage', 'Atribuir papéis administrativos', 'users'),
  ('sports.manage', 'Gerenciar esportes, ligas e partidas', 'sports'),
  ('odds.manage', 'Suspender/reabrir mercados e gerenciar odds', 'odds'),
  ('risk.view', 'Visualizar exposição e alertas de risco', 'risk'),
  ('risk.manage', 'Configurar limites e suspensões preventivas', 'risk'),
  ('compliance.audit', 'Auditar KYC, AML, LGPD e relatórios regulatórios', 'compliance'),
  ('auto_engine.manage', 'Configurar e disparar OXEBET AUTO ENGINE', 'automation'),
  ('content.manage', 'Gerenciar banners e notícias', 'content')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.risk_limits (scope, max_stake_cents, max_payout_cents, max_event_exposure_cents)
SELECT 'global', 500000, 5000000, 25000000
WHERE NOT EXISTS (SELECT 1 FROM public.risk_limits WHERE scope = 'global');

INSERT INTO public.system_settings (key, value, description, is_protected) VALUES
  ('DEMO_MODE_ENABLED', 'true'::jsonb, 'Modo demonstrativo ativo', true),
  ('REAL_BETTING_ENABLED', 'false'::jsonb, 'Apostas reais bloqueadas até autorização regulatória', true),
  ('REAL_MONEY_ENABLED', 'false'::jsonb, 'Operações com dinheiro real bloqueadas', true),
  ('REAL_DEPOSITS_ENABLED', 'false'::jsonb, 'Depósitos reais bloqueados', true),
  ('REAL_WITHDRAWALS_ENABLED', 'false'::jsonb, 'Saques reais bloqueados', true)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.api_integrations (provider_key, display_name, category, status) VALUES
  ('the_odds_api', 'The Odds API', 'odds', 'unconfigured'),
  ('sports_results_api', 'Sports Results Provider', 'sports_data', 'unconfigured'),
  ('pix_gateway', 'PIX Gateway (Sandbox)', 'payments', 'unconfigured'),
  ('kyc_provider', 'KYC & Age Verification Provider', 'kyc', 'unconfigured')
ON CONFLICT (provider_key) DO NOTHING;
