import { OddsEngine } from "@/modules/odds-engine/service";
import { recordAuditLog } from "@/lib/security/audit";

export interface RiskLimitConfig {
  maxStakeCents: number;
  maxPayoutCents: number;
  maxEventExposureCents: number;
}

export interface RiskAlert {
  id: string;
  severity: "low" | "medium" | "high" | "critical";
  alertType: "exposure_threshold" | "concentration" | "suspicious_pattern";
  matchId?: string;
  marketId?: string;
  description: string;
  status: "open" | "resolved";
  createdAt: string;
}

const DEFAULT_LIMITS: RiskLimitConfig = {
  maxStakeCents: 500_000, // R$ 5.000
  maxPayoutCents: 5_000_000, // R$ 50.000
  maxEventExposureCents: 25_000_000, // R$ 250.000
};

const eventExposureCents = new Map<string, number>();
const riskAlerts: RiskAlert[] = [];

export class RiskEngine {
  static getLimits(): RiskLimitConfig {
    return { ...DEFAULT_LIMITS };
  }

  static evaluateExposure(params: {
    matchId: string;
    marketId: string;
    stakeCents: number;
    potentialReturnCents: number;
    actorId?: string;
  }): { allowed: boolean; alert?: RiskAlert; reason?: string } {
    if (params.stakeCents > DEFAULT_LIMITS.maxStakeCents) {
      return {
        allowed: false,
        reason: `Valor excede o limite interno por bilhete.`,
      };
    }

    if (params.potentialReturnCents > DEFAULT_LIMITS.maxPayoutCents) {
      return {
        allowed: false,
        reason: `Retorno potencial excede o limite interno de pagamento.`,
      };
    }

    const currentExposure = eventExposureCents.get(params.matchId) ?? 0;
    const projected = currentExposure + (params.potentialReturnCents - params.stakeCents);
    eventExposureCents.set(params.matchId, projected);

    if (projected >= DEFAULT_LIMITS.maxEventExposureCents) {
      const alert: RiskAlert = {
        id: `rsk-${Date.now()}`,
        severity: "critical",
        alertType: "exposure_threshold",
        matchId: params.matchId,
        marketId: params.marketId,
        description: `Exposição do evento ${params.matchId} atingiu ${(projected / 100).toFixed(2)} BRL. Mercado suspenso preventivamente.`,
        status: "open",
        createdAt: new Date().toISOString(),
      };
      riskAlerts.unshift(alert);
      OddsEngine.suspendMarket(params.marketId, "Suspensão preventiva por exposição de risco");

      void recordAuditLog({
        actorId: params.actorId ?? null,
        action: "risk.preventive_suspension",
        entityType: "market",
        entityId: params.marketId,
        details: { projectedExposureCents: projected },
      });

      return {
        allowed: false,
        alert,
        reason: "Mercado suspenso preventivamente pelo motor de risco.",
      };
    }

    return { allowed: true };
  }

  static getAlerts(): RiskAlert[] {
    return [...riskAlerts];
  }

  static getEventExposures(): Array<{ matchId: string; exposureCents: number }> {
    return Array.from(eventExposureCents.entries()).map(([matchId, exposureCents]) => ({
      matchId,
      exposureCents,
    }));
  }
}
