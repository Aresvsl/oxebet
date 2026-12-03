# Instruções de Deploy — Supabase & Vercel

## 1. Supabase (Banco de Dados, Auth e RLS)

1. Crie um projeto no Supabase para cada ambiente (`development`, `staging`, `production`).
2. Aplique as migrations em ordem na pasta `supabase/migrations/`:
   - `20261203000001_init_core_auth_rbac.sql`
   - `20261203000002_sports_and_odds.sql`
   - `20261203000003_demo_and_real_betting.sql`
   - `20261203000004_wallet_ledger_payments.sql`
   - `20261203000005_risk_compliance_admin_auto.sql`
   - `20261203000006_rls_and_security_policies.sql`
3. Execute `supabase/seed.sql` para popular esportes, permissões e configurações iniciais.
4. No painel do Supabase Auth, habilite confirmação de e-mail e configure as URLs de redirecionamento.

## 2. Vercel (Frontend, APIs e Cron Jobs)

1. Conecte o repositório na Vercel.
2. Configure as variáveis de ambiente de `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (**apenas server-side, nunca `NEXT_PUBLIC_`**)
   - `CRON_SECRET` (segredo para autenticar chamadas do `vercel.json`)
   - Mantenha todas as flags `REAL_*` como `false`.
3. O arquivo `vercel.json` configura automaticamente o Cron Job `/api/cron/auto-engine` a cada 5 minutos.
