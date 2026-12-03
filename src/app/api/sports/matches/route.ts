import { NextRequest, NextResponse } from "next/server";
import { SportsEngine } from "@/modules/sports-engine/service";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`matches:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Muitas requisições. Tente em instantes." }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const sport = searchParams.get("sport") ?? "all";
  const status = (searchParams.get("status") as "live" | "scheduled" | "all") ?? "all";

  try {
    const engine = new SportsEngine();
    const data = await engine.getMatches({ sportSlug: sport, status });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao buscar partidas." },
      { status: 500 }
    );
  }
}
