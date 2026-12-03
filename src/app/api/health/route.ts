import { NextResponse } from "next/server";
import { getProductionFlags } from "@/config/feature-flags";
import { isSupabaseConfigured } from "@/config/env";
import { SportsEngine } from "@/modules/sports-engine/service";

export async function GET() {
  const flags = getProductionFlags();
  const sportsEngine = new SportsEngine();
  const providerHealth = await sportsEngine.checkProviderHealth();

  return NextResponse.json({
    status: "ok",
    service: "oxebet",
    timestamp: new Date().toISOString(),
    environment: process.env.NEXT_PUBLIC_APP_ENV ?? "development",
    supabaseConfigured: isSupabaseConfigured(),
    flags,
    sportsProvider: {
      ...sportsEngine.getAdapterInfo(),
      health: providerHealth,
    },
  });
}
