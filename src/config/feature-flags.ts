/**
 * OXEBET Centralized Production Control Flags
 *
 * SECURITY INVARIANT:
 * - Real money and real betting flags default to `false` and CANNOT be mutated
 *   by regular users, operational admins, or runtime UI requests.
 * - Enabling real operations requires explicit environment configuration AND
 *   documented legal, regulatory (SPA/MF & SIGAP), technical, and security sign-off.
 */

export interface ProductionFlags {
  readonly DEMO_MODE_ENABLED: boolean;
  readonly REAL_BETTING_ENABLED: boolean;
  readonly REAL_MONEY_ENABLED: boolean;
  readonly REAL_DEPOSITS_ENABLED: boolean;
  readonly REAL_WITHDRAWALS_ENABLED: boolean;
}

export interface ReleaseGateChecklist {
  legalApproval: boolean;
  regulatoryAuthorization: boolean;
  sigapIntegrationVerified: boolean;
  technicalAuditPassed: boolean;
  securityPentestPassed: boolean;
}

function parseBooleanFlag(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) return defaultValue;
  return value.toLowerCase() === "true";
}

export function getProductionFlags(): ProductionFlags {
  return Object.freeze({
    DEMO_MODE_ENABLED: parseBooleanFlag(process.env.DEMO_MODE_ENABLED, true),
    REAL_BETTING_ENABLED: parseBooleanFlag(process.env.REAL_BETTING_ENABLED, false),
    REAL_MONEY_ENABLED: parseBooleanFlag(process.env.REAL_MONEY_ENABLED, false),
    REAL_DEPOSITS_ENABLED: parseBooleanFlag(process.env.REAL_DEPOSITS_ENABLED, false),
    REAL_WITHDRAWALS_ENABLED: parseBooleanFlag(process.env.REAL_WITHDRAWALS_ENABLED, false),
  });
}

export function assertRealBettingAllowed(): { allowed: boolean; reason?: string } {
  const flags = getProductionFlags();
  if (!flags.REAL_BETTING_ENABLED || !flags.REAL_MONEY_ENABLED) {
    return {
      allowed: false,
      reason:
        "Operações com dinheiro real e apostas reais estão bloqueadas até a obtenção da autorização regulatória aplicável e conclusão do processo de liberação.",
    };
  }
  return { allowed: true };
}

export function assertRealPaymentAllowed(kind: "deposit" | "withdrawal"): {
  allowed: boolean;
  reason?: string;
} {
  const flags = getProductionFlags();
  if (!flags.REAL_MONEY_ENABLED) {
    return {
      allowed: false,
      reason: "Carteira financeira real desabilitada (REAL_MONEY_ENABLED=false).",
    };
  }
  if (kind === "deposit" && !flags.REAL_DEPOSITS_ENABLED) {
    return {
      allowed: false,
      reason: "Depósitos reais desabilitados (REAL_DEPOSITS_ENABLED=false).",
    };
  }
  if (kind === "withdrawal" && !flags.REAL_WITHDRAWALS_ENABLED) {
    return {
      allowed: false,
      reason: "Saques reais desabilitados (REAL_WITHDRAWALS_ENABLED=false).",
    };
  }
  return { allowed: true };
}

export function isReleaseGateSatisfied(checklist: ReleaseGateChecklist): boolean {
  return (
    checklist.legalApproval &&
    checklist.regulatoryAuthorization &&
    checklist.sigapIntegrationVerified &&
    checklist.technicalAuditPassed &&
    checklist.securityPentestPassed
  );
}
