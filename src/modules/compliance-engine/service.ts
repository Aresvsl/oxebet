import { recordAuditLog } from "@/lib/security/audit";

export interface ResponsibleGamblingSettings {
  userId: string;
  dailyDepositLimitCents?: number;
  dailyStakeLimitCents?: number;
  sessionTimeoutMinutes?: number;
  selfExcludedUntil?: string;
  coolOffUntil?: string;
  updatedAt: string;
}

export interface KycReadinessStatus {
  kycStatus: "unverified" | "pending" | "verified" | "rejected";
  ageVerified: boolean;
  amlScreened: boolean;
  lgpdConsentRecorded: boolean;
  sigapReportingReady: boolean;
  regulatoryAuthorizationNotice: string;
}

const rgStore = new Map<string, ResponsibleGamblingSettings>();

export class ComplianceEngine {
  static getResponsibleGambling(userId: string): ResponsibleGamblingSettings {
    return (
      rgStore.get(userId) ?? {
        userId,
        dailyDepositLimitCents: 100_000,
        dailyStakeLimitCents: 50_000,
        sessionTimeoutMinutes: 60,
        updatedAt: new Date().toISOString(),
      }
    );
  }

  static async updateResponsibleGambling(
    userId: string,
    patch: Partial<Omit<ResponsibleGamblingSettings, "userId" | "updatedAt">>
  ): Promise<ResponsibleGamblingSettings> {
    const current = this.getResponsibleGambling(userId);
    const next: ResponsibleGamblingSettings = {
      ...current,
      ...patch,
      userId,
      updatedAt: new Date().toISOString(),
    };
    rgStore.set(userId, next);

    await recordAuditLog({
      actorId: userId,
      action: "compliance.responsible_gambling_updated",
      entityType: "responsible_gambling",
      entityId: userId,
      details: patch as Record<string, unknown>,
    });

    return next;
  }

  static isUserSelfExcluded(userId: string): boolean {
    const settings = this.getResponsibleGambling(userId);
    if (!settings.selfExcludedUntil) return false;
    return new Date(settings.selfExcludedUntil).getTime() > Date.now();
  }

  static verifyMinimumAge(birthDateIso: string): { valid: boolean; age: number } {
    const birth = new Date(birthDateIso);
    if (Number.isNaN(birth.getTime())) return { valid: false, age: 0 };
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age -= 1;
    }
    return { valid: age >= 18, age };
  }

  static getComplianceReadiness(): KycReadinessStatus {
    return {
      kycStatus: "unverified",
      ageVerified: false,
      amlScreened: false,
      lgpdConsentRecorded: true,
      sigapReportingReady: true,
      regulatoryAuthorizationNotice:
        "Plataforma em ambiente técnico de desenvolvimento/homologação. Nenhuma certificação ou autorização regulatória ativa é afirmada.",
    };
  }
}
