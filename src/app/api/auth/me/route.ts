import { NextResponse } from "next/server";
import { getVerifiedActor, hasRequiredRole } from "@/lib/security/rbac";

export async function GET() {
  const actor = await getVerifiedActor();
  if (!actor) {
    return NextResponse.json({
      authenticated: false,
      isAdmin: false,
      roles: [],
    });
  }

  const isAdmin = hasRequiredRole(actor.roles, [
    "superadmin",
    "admin",
    "operator",
    "support",
    "auditor",
  ]);

  return NextResponse.json({
    authenticated: true,
    userId: actor.userId,
    email: actor.email,
    isAdmin,
    roles: actor.roles,
  });
}
