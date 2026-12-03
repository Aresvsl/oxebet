import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const bookingMemoryStore = new Map<string, unknown[]>();

const createBookingSchema = z.object({
  selections: z.array(z.record(z.string(), z.unknown())).min(1).max(15),
});

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code")?.trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "Código obrigatório." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (admin) {
    const { data } = await admin
      .from("system_settings")
      .select("value")
      .eq("key", `booking:${code}`)
      .maybeSingle();

    if (data?.value) {
      return NextResponse.json({ code, selections: data.value });
    }
  }

  if (bookingMemoryStore.has(code)) {
    return NextResponse.json({ code, selections: bookingMemoryStore.get(code) });
  }

  return NextResponse.json({ error: `Código ${code} não encontrado.` }, { status: 404 });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Seleções inválidas." }, { status: 400 });
  }

  const code = `OXE-${parsed.data.selections.length}X-${Math.random()
    .toString(36)
    .slice(2, 7)
    .toUpperCase()}`;

  bookingMemoryStore.set(code, parsed.data.selections);

  const admin = createSupabaseAdminClient();
  if (admin) {
    await admin.from("system_settings").upsert({
      key: `booking:${code}`,
      value: parsed.data.selections,
      description: "Código de bilhete compartilhável",
      is_protected: false,
    });
  }

  return NextResponse.json({ code }, { status: 201 });
}
