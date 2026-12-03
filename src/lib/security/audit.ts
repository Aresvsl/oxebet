import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export interface AuditEventInput {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  ipAddress?: string | null;
  details?: Record<string, unknown>;
}

const inMemoryAuditBuffer: Array<AuditEventInput & { createdAt: string }> = [];

/**
 * Structured audit logger. Persists to `audit_logs` in Supabase when configured,
 * and emits structured JSON logs for Vercel Log Drains / observability.
 */
export async function recordAuditLog(event: AuditEventInput): Promise<void> {
  const entry = {
    ...event,
    createdAt: new Date().toISOString(),
  };

  inMemoryAuditBuffer.unshift(entry);
  if (inMemoryAuditBuffer.length > 200) {
    inMemoryAuditBuffer.pop();
  }

  // Structured log output
  console.info(
    JSON.stringify({
      level: "audit",
      service: "oxebet",
      ...entry,
    })
  );

  try {
    const admin = createSupabaseAdminClient();
    if (admin) {
      await admin.from("audit_logs").insert({
        actor_id: event.actorId ?? null,
        actor_role: event.actorRole ?? null,
        action: event.action,
        entity_type: event.entityType,
        entity_id: event.entityId ?? null,
        ip_address: event.ipAddress ?? null,
        details: event.details ?? {},
      });
    }
  } catch (err) {
    console.error("Failed to persist audit_log:", err);
  }
}

export function getRecentAuditLogs() {
  return [...inMemoryAuditBuffer];
}
