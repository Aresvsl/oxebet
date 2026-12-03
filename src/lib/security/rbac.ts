import type { AdminRole } from "@/config/constants";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type AppRole = AdminRole | "user";

const ROLE_HIERARCHY: Record<AppRole, number> = {
  user: 0,
  support: 1,
  operator: 2,
  auditor: 2,
  admin: 3,
  superadmin: 4,
};

export interface VerifiedActor {
  userId: string;
  email?: string;
  roles: AppRole[];
}

/**
 * Server-side RBAC verification.
 * Never trusts client headers or JWT user_metadata; always verifies via Supabase Auth + user_roles table.
 */
export async function getVerifiedActor(): Promise<VerifiedActor | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return { userId: user.id, email: user.email, roles: ["user"] };
  }

  const { data: roleRows } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);

  const roles: AppRole[] =
    roleRows && roleRows.length > 0
      ? roleRows.map((r) => r.role as AppRole)
      : ["user"];

  return {
    userId: user.id,
    email: user.email,
    roles,
  };
}

export function hasRequiredRole(actorRoles: AppRole[], allowedRoles: AppRole[]): boolean {
  return actorRoles.some((r) => allowedRoles.includes(r));
}

export function getHighestRoleRank(roles: AppRole[]): number {
  return Math.max(0, ...roles.map((r) => ROLE_HIERARCHY[r] ?? 0));
}
