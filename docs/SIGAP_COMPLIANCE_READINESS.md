# OXEBET — Preparação Regulatória, Compliance e SIGAP

Este documento descreve a arquitetura técnica de conformidade preparada na OXEBET. **Nenhuma certificação ou autorização governamental ativa é afirmada neste repositório.**

## Controles Implementados

1. **Bloqueio Centralizado de Produção (`src/config/feature-flags.ts`)**
   - `DEMO_MODE_ENABLED=true`
   - `REAL_BETTING_ENABLED=false`
   - `REAL_MONEY_ENABLED=false`
   - `REAL_DEPOSITS_ENABLED=false`
   - `REAL_WITHDRAWALS_ENABLED=false`
   - Essas flags não podem ser alteradas por usuários comuns ou administradores operacionais.

2. **Processo Obrigatório de Liberação (`isReleaseGateSatisfied`)**
   - Aprovação jurídica formal.
   - Autorização regulatória aplicável (SPA/MF).
   - Integração homologada com o SIGAP (Sistema de Gestão de Apostas).
   - Auditoria técnica e de integridade contábil aprovada.
   - Pentest e auditoria de segurança aprovados.

3. **Módulos de Conformidade**
   - **KYC & Maioridade (18+)**: Verificação de data de nascimento no cadastro (`ComplianceEngine.verifyMinimumAge`) e status de KYC em `profiles`.
   - **AML & Prevenção à Fraude**: Trilha de auditoria imutável em `audit_logs` e monitoramento de exposição em `risk_alerts`.
   - **LGPD**: Registro explícito de consentimento (`lgpd_consent_at`, `marketing_consent`).
   - **Jogo Responsável**: Limites diários/semanais, tempo de sessão e autoexclusão em `responsible_gambling`.
