# OXEBET — SUA JOGADA. SUA EMOÇÃO.

Plataforma esportiva proprietária construída com arquitetura modular, Next.js App Router, TypeScript, Tailwind CSS, Supabase/PostgreSQL e deploy preparado para Vercel.

> **AVISO REGULATÓRIO:** Operações financeiras reais (`REAL_MONEY_ENABLED=false`) e apostas com dinheiro real (`REAL_BETTING_ENABLED=false`) permanecem bloqueadas por padrão até a obtenção da autorização regulatória aplicável e conclusão do processo formal de liberação.

## Arquitetura Modular (`src/modules/`)

- **Sports Engine (`sports-engine/`)**: Adaptadores desacoplados (`TheOddsApiAdapter`, `DemoFeedAdapter`), importação de ligas/partidas, detecção de jogos ao vivo, adiados e cancelados.
- **Odds Engine (`odds-engine/`)**: Cotações pré-jogo e ao vivo, histórico imutável de snapshots, controle de versão, detecção de cotações desatualizadas e suspensão/reabertura de mercados.
- **Betting Engine (`betting-engine/`)**: Apostas simples e múltiplas, validação de bilhetes, cálculo de odds combinadas, liquidação e isolamento estrito entre modo demonstrativo e real.
- **Wallet Engine (`wallet-engine/`)**: Contabilidade de partidas dobradas (`DoubleEntryLedger`), lançamentos imutáveis, idempotência, reconciliação e separação total entre `demo_wallets` e `wallet_accounts`.
- **Payments (`payments/`)**: Adaptadores PIX independentes de provedor (`PixSandboxAdapter`), verificação HMAC-SHA256 de webhooks e trava de segurança para ambiente não autorizado.
- **Risk Engine (`risk-engine/`)**: Limites internos, exposição por evento/mercado e suspensão preventiva automática.
- **Compliance Engine (`compliance-engine/`)**: Preparação KYC, AML, LGPD, verificação de maioridade (18+), autoexclusão, jogo responsável e prontidão SIGAP.
- **OXEBET Auto Engine (`auto-engine/`)**: Orquestração automática via Vercel Cron (`/api/cron/auto-engine`) para sincronização esportiva, monitoramento de APIs e integridade.

## Executando Localmente

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Testes Automatizados

```bash
npm test
npm run build
```

Consulte também:
- [docs/SIGAP_COMPLIANCE_READINESS.md](docs/SIGAP_COMPLIANCE_READINESS.md)
- [docs/DEPLOYMENT_VERCEL_SUPABASE.md](docs/DEPLOYMENT_VERCEL_SUPABASE.md)
