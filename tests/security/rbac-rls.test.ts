import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { hasRequiredRole, getHighestRoleRank } from "@/lib/security/rbac";
import { checkRateLimit, resetRateLimitStore } from "@/lib/security/rate-limit";
import { sanitizeText } from "@/lib/security/sanitize";

describe("Security, RBAC, Rate Limiting & RLS Verification", () => {
  it("enforces server-side RBAC role checks", () => {
    expect(hasRequiredRole(["user"], ["admin", "superadmin"])).toBe(false);
    expect(hasRequiredRole(["auditor"], ["admin", "auditor"])).toBe(true);
    expect(getHighestRoleRank(["superadmin"])).toBeGreaterThan(getHighestRoleRank(["operator"]));
  });

  it("enforces sliding-window rate limiting", () => {
    resetRateLimitStore();
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit("test-ip", 3, 60_000).allowed).toBe(true);
    }
    expect(checkRateLimit("test-ip", 3, 60_000).allowed).toBe(false);
  });

  it("escapes XSS payloads safely", () => {
    const cleaned = sanitizeText('<script>alert("xss")</script>');
    expect(cleaned).not.toContain("<script>");
    expect(cleaned).toContain("&lt;script&gt;");
  });

  it("enables RLS on all public tables in migration 006", () => {
    const rlsSql = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/20261203000006_rls_and_security_policies.sql"),
      "utf-8"
    );
    const requiredTables = [
      "profiles",
      "user_roles",
      "demo_wallets",
      "demo_tickets",
      "wallet_accounts",
      "ledger_entries",
      "payment_requests",
      "withdrawal_requests",
      "bet_tickets",
      "risk_limits",
      "risk_alerts",
      "audit_logs",
      "system_settings",
    ];
    for (const table of requiredTables) {
      expect(rlsSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
    }
    // Ensure deprecated auth.role() is NOT used
    expect(rlsSql).not.toContain("auth.role()");
  });
});
