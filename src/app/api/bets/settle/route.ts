import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { BettingEngine } from "@/modules/betting-engine/service";
import { WalletEngine } from "@/modules/wallet-engine/service";

const settleSchema = z.object({
  ticketId: z.string().min(1),
  outcome: z.enum(["won", "lost", "void"]),
  reason: z.string().max(200).optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = settleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
  }

  const res = BettingEngine.settleDemoTicket(
    parsed.data.ticketId,
    parsed.data.outcome,
    parsed.data.reason
  );

  if (!res.ok) {
    return NextResponse.json({ error: res.message }, { status: 400 });
  }

  const demoWallet = WalletEngine.getOrCreateDemoWallet(res.ticket.userId);
  return NextResponse.json({ ticket: res.ticket, demoWallet });
}
