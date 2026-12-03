import { SportsEngine } from "@/modules/sports-engine/service";
import { recordAuditLog } from "@/lib/security/audit";

export interface AutoJobConfig {
  jobName: string;
  description: string;
  intervalSeconds: number;
  enabled: boolean;
  lastRunAt?: string;
  lastStatus?: "success" | "failed";
  lastDurationMs?: number;
  lastSummary?: string;
}

const jobConfigs = new Map<string, AutoJobConfig>([
  [
    "sync_sports_and_odds",
    {
      jobName: "sync_sports_and_odds",
      description: "Sincronização de partidas, ligas, placares ao vivo e snapshots de odds",
      intervalSeconds: 300,
      enabled: true,
    },
  ],
  [
    "api_health_monitor",
    {
      jobName: "api_health_monitor",
      description: "Monitoramento de latência e disponibilidade dos provedores esportivos",
      intervalSeconds: 180,
      enabled: true,
    },
  ],
  [
    "integrity_and_reconciliation",
    {
      jobName: "integrity_and_reconciliation",
      description: "Verificação de integridade do ledger de partidas dobradas e limpeza de cache",
      intervalSeconds: 3600,
      enabled: true,
    },
  ],
]);

export class OxebetAutoEngine {
  static getJobs(): AutoJobConfig[] {
    return Array.from(jobConfigs.values());
  }

  static updateJobConfig(
    jobName: string,
    patch: { intervalSeconds?: number; enabled?: boolean }
  ): AutoJobConfig | null {
    const existing = jobConfigs.get(jobName);
    if (!existing) return null;
    const updated: AutoJobConfig = {
      ...existing,
      intervalSeconds:
        patch.intervalSeconds !== undefined
          ? Math.max(30, patch.intervalSeconds)
          : existing.intervalSeconds,
      enabled: patch.enabled !== undefined ? patch.enabled : existing.enabled,
    };
    jobConfigs.set(jobName, updated);
    return updated;
  }

  static async runCycle(actorId?: string) {
    const start = Date.now();
    const sportsEngine = new SportsEngine();

    const syncResult = await sportsEngine.syncAll();
    const health = await sportsEngine.checkProviderHealth();

    const syncJob = jobConfigs.get("sync_sports_and_odds")!;
    syncJob.lastRunAt = syncResult.syncedAt;
    syncJob.lastStatus = "success";
    syncJob.lastDurationMs = Date.now() - start;
    syncJob.lastSummary = `${syncResult.matchesImported} importadas, ${syncResult.matchesUpdated} atualizadas, ${syncResult.oddsSnapshotsRecorded} snapshots`;

    const healthJob = jobConfigs.get("api_health_monitor")!;
    healthJob.lastRunAt = new Date().toISOString();
    healthJob.lastStatus = health.ok ? "success" : "failed";
    healthJob.lastDurationMs = health.latencyMs;
    healthJob.lastSummary = health.message;

    await recordAuditLog({
      actorId: actorId ?? "system:auto-engine",
      action: "auto_engine.cycle_completed",
      entityType: "sync_job",
      details: {
        provider: syncResult.provider,
        isDemoData: syncResult.isDemoData,
        snapshots: syncResult.oddsSnapshotsRecorded,
        healthOk: health.ok,
      },
    });

    return {
      syncResult,
      health,
      jobs: this.getJobs(),
    };
  }
}
