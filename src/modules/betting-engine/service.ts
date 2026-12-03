import { assertRealBettingAllowed, getProductionFlags } from "@/config/feature-flags";
import { SportsEngine } from "@/modules/sports-engine/service";
import type { MatchDTO } from "@/modules/sports-engine/types";
import { WalletEngine } from "@/modules/wallet-engine/service";
import { recordAuditLog } from "@/lib/security/audit";
import type { BetTicketDTO, PlaceBetInput } from "./types";
import {
  calculateCombinedOdds,
  calculatePotentialReturnCents,
  validateBetTicket,
} from "./validator";

const demoTicketsStore = new Map<string, BetTicketDTO>();
const idempotencyTicketIndex = new Map<string, string>();

export class BettingEngine {
  static async placeBet(
    input: PlaceBetInput,
    mode: "demo" | "real"
  ): Promise<{ ok: true; ticket: BetTicketDTO } | { ok: false; code: string; message: string }> {
    // 1. Idempotency check: prevent duplicate bets on retry
    const existingTicketId = idempotencyTicketIndex.get(input.idempotencyKey);
    if (existingTicketId && demoTicketsStore.has(existingTicketId)) {
      return { ok: true, ticket: demoTicketsStore.get(existingTicketId)! };
    }

    // 2. Production Gate: block real betting unless authorized
    if (mode === "real") {
      const gate = assertRealBettingAllowed();
      if (!gate.allowed) {
        return { ok: false, code: "REAL_BETTING_BLOCKED", message: gate.reason! };
      }
    } else {
      const flags = getProductionFlags();
      if (!flags.DEMO_MODE_ENABLED) {
        return { ok: false, code: "DEMO_DISABLED", message: "Modo demonstrativo desativado." };
      }
    }

    // 3. Load current matches & validate ticket
    const sportsEngine = new SportsEngine();
    const { matches } = await sportsEngine.getMatches();
    const matchesMap = new Map<string, MatchDTO>(matches.map((m) => [m.id, m]));

    const validation = validateBetTicket(input, matchesMap);
    if (!validation.valid || !validation.resolvedOdds) {
      return {
        ok: false,
        code: validation.errorCode ?? "INVALID_TICKET",
        message: validation.message ?? "Bilhete inválido.",
      };
    }

    const totalOdds = calculateCombinedOdds(validation.resolvedOdds);
    const potentialReturnCents = calculatePotentialReturnCents(input.stakeCents, totalOdds);

    // 4. Debit Demo Wallet (completely isolated from real wallet)
    if (mode === "demo") {
      const debit = WalletEngine.debitDemoWallet({
        userId: input.userId,
        amountCents: input.stakeCents,
        idempotencyKey: `stake:${input.idempotencyKey}`,
        txType: "bet_stake",
      });
      if (!debit.ok) {
        return { ok: false, code: "INSUFFICIENT_DEMO_BALANCE", message: debit.message };
      }
    }

    const ticketId = `tkt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const ticket: BetTicketDTO = {
      id: ticketId,
      userId: input.userId,
      idempotencyKey: input.idempotencyKey,
      mode,
      ticketType: input.ticketType,
      stakeCents: input.stakeCents,
      totalOdds,
      potentialReturnCents,
      status: "pending",
      selections: input.selections.map((s, idx) => ({
        ...s,
        oddsAtPlacement: validation.resolvedOdds![idx],
        status: "pending",
      })),
      createdAt: new Date().toISOString(),
    };

    demoTicketsStore.set(ticketId, ticket);
    idempotencyTicketIndex.set(input.idempotencyKey, ticketId);

    await recordAuditLog({
      actorId: input.userId,
      action: mode === "demo" ? "demo_bet.placed" : "real_bet.placed",
      entityType: "bet_ticket",
      entityId: ticketId,
      details: {
        stakeCents: input.stakeCents,
        totalOdds,
        ticketType: input.ticketType,
        selectionsCount: input.selections.length,
      },
    });

    return { ok: true, ticket };
  }

  static settleDemoTicket(
    ticketId: string,
    outcome: "won" | "lost" | "void",
    reason?: string
  ): { ok: true; ticket: BetTicketDTO } | { ok: false; message: string } {
    const ticket = demoTicketsStore.get(ticketId);
    if (!ticket) {
      return { ok: false, message: "Bilhete não encontrado." };
    }
    if (ticket.status !== "pending") {
      return { ok: false, message: `Bilhete já liquidado com status ${ticket.status}.` };
    }

    ticket.status = outcome;
    ticket.settledAt = new Date().toISOString();
    ticket.selections = ticket.selections.map((s) => ({ ...s, status: outcome }));

    if (outcome === "won") {
      WalletEngine.creditDemoWallet({
        userId: ticket.userId,
        amountCents: ticket.potentialReturnCents,
        idempotencyKey: `payout:${ticket.id}`,
        txType: "bet_payout",
        referenceId: ticket.id,
      });
    } else if (outcome === "void") {
      WalletEngine.creditDemoWallet({
        userId: ticket.userId,
        amountCents: ticket.stakeCents,
        idempotencyKey: `refund:${ticket.id}`,
        txType: "bet_refund",
        referenceId: ticket.id,
      });
    }

    void recordAuditLog({
      actorId: ticket.userId,
      action: "demo_bet.settled",
      entityType: "bet_ticket",
      entityId: ticket.id,
      details: { outcome, reason },
    });

    return { ok: true, ticket };
  }

  static getUserDemoTickets(userId: string): BetTicketDTO[] {
    return Array.from(demoTicketsStore.values())
      .filter((t) => t.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}
