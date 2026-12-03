import { NextRequest, NextResponse } from "next/server";
import { OxebetAutoEngine } from "@/modules/auto-engine/service";
import { z } from "zod";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized cron trigger" }, { status: 401 });
  }

  const result = await OxebetAutoEngine.runCycle("vercel-cron");
  return NextResponse.json({ ok: true, ...result });
}

const configSchema = z.object({
  jobName: z.string().min(1),
  intervalSeconds: z.number().int().min(30).max(86400).optional(),
  enabled: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = configSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Configuração inválida." }, { status: 400 });
  }

  const updated = OxebetAutoEngine.updateJobConfig(parsed.data.jobName, {
    intervalSeconds: parsed.data.intervalSeconds,
    enabled: parsed.data.enabled,
  });

  if (!updated) {
    return NextResponse.json({ error: "Job não encontrado." }, { status: 404 });
  }

  return NextResponse.json({ job: updated });
}
