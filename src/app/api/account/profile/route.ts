import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedActor } from "@/lib/security/rbac";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/security/audit";

const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  displayName: z.string().min(2).max(60).optional(),
  phone: z.string().min(8).max(30).optional(),
  marketingConsent: z.boolean().optional(),
  requestKyc: z.boolean().optional(),
});

export async function GET() {
  const actor = await getVerifiedActor();
  if (!actor) {
    return NextResponse.json({ authenticated: false, profile: null });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ authenticated: true, profile: null });
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("id, full_name, display_name, phone, phone_verified, email_verified, kyc_status, age_verified, account_status, marketing_consent, created_at")
    .eq("id", actor.userId)
    .maybeSingle();

  return NextResponse.json({ authenticated: true, profile });
}

export async function PUT(req: NextRequest) {
  const actor = await getVerifiedActor();
  if (!actor) {
    return NextResponse.json({ error: "Faça login para editar seu perfil." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados de perfil inválidos." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase não configurado." }, { status: 500 });
  }

  const patch: Record<string, unknown> = {};
  if (parsed.data.fullName !== undefined) patch.full_name = parsed.data.fullName;
  if (parsed.data.displayName !== undefined) patch.display_name = parsed.data.displayName;
  if (parsed.data.phone !== undefined) patch.phone = parsed.data.phone;
  if (parsed.data.marketingConsent !== undefined) patch.marketing_consent = parsed.data.marketingConsent;
  if (parsed.data.requestKyc) patch.kyc_status = "pending";

  const { data: updated, error } = await admin
    .from("profiles")
    .upsert({ id: actor.userId, ...patch }, { onConflict: "id" })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await recordAuditLog({
    actorId: actor.userId,
    action: parsed.data.requestKyc ? "account.kyc_requested" : "account.profile_updated",
    entityType: "profile",
    entityId: actor.userId,
  });

  return NextResponse.json({ profile: updated });
}
