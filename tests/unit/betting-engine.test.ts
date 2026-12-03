import { describe, it, expect } from "vitest";
import {
  calculateCombinedOdds,
  calculatePotentialReturnCents,
  calculateNamedSystemLines,
  validateBetTicket,
} from "@/modules/betting-engine/validator";
import { evaluateEarlyPayout, evaluateBoreDrawRefund } from "@/modules/betting-engine/rules";
import { BettingEngine } from "@/modules/betting-engine/service";
import type { MatchDTO } from "@/modules/sports-engine/types";

describe("BettingEngine & Ticket Validator", () => {
  it("calculates combined odds and potential returns accurately", () => {
    const total = calculateCombinedOdds([1.5, 2.0, 2.5]);
    expect(total).toBe(7.5);
    expect(calculatePotentialReturnCents(1000, total)).toBe(7500);
  });

  it("rejects multiple bets with duplicate matches", () => {
    const matchesMap = new Map<string, MatchDTO>();
    const res = validateBetTicket(
      {
        userId: "u1",
        idempotencyKey: "idem-dup-1",
        ticketType: "multiple",
        stakeCents: 1000,
        selections: [
          {
            matchId: "m1",
            marketId: "mk1",
            selectionId: "s1",
            matchTitle: "A vs B",
            marketName: "1X2",
            selectionLabel: "A",
            expectedOdds: 2.0,
            marketVersion: 1,
          },
          {
            matchId: "m1",
            marketId: "mk2",
            selectionId: "s2",
            matchTitle: "A vs B",
            marketName: "O/U",
            selectionLabel: "Over",
            expectedOdds: 1.8,
            marketVersion: 1,
          },
        ],
      },
      matchesMap
    );
    expect(res.valid).toBe(false);
    expect(res.errorCode).toBe("DUPLICATE_MATCH_IN_MULTIPLE");
  });

  it("blocks real betting when REAL_BETTING_ENABLED=false", async () => {
    const res = await BettingEngine.placeBet(
      {
        userId: "u-real-test",
        idempotencyKey: `real-block-${Date.now()}`,
        ticketType: "single",
        stakeCents: 1000,
        selections: [
          {
            matchId: "demo-match-1",
            marketId: "mkt-1-h2h",
            selectionId: "sel-1-1",
            matchTitle: "Flamengo vs Palmeiras",
            marketName: "Resultado Final",
            selectionLabel: "Flamengo",
            expectedOdds: 1.55,
            marketVersion: 3,
          },
        ],
      },
      "real"
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe("REAL_BETTING_BLOCKED");
    }
  });

  it("places demo bet idempotently without double-debiting", async () => {
    const key = `idem-demo-${Date.now()}`;
    const payload = {
      userId: "u-idem-bet",
      idempotencyKey: key,
      ticketType: "single" as const,
      stakeCents: 2000,
      acceptOddsChange: true,
      selections: [
        {
          matchId: "demo-match-1",
          marketId: "mkt-1-h2h",
          selectionId: "sel-1-1",
          matchTitle: "Flamengo vs Palmeiras",
          marketName: "Resultado Final",
          selectionLabel: "Flamengo",
          expectedOdds: 1.55,
          marketVersion: 3,
        },
      ],
    };

    const first = await BettingEngine.placeBet(payload, "demo");
    const second = await BettingEngine.placeBet(payload, "demo");
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.ticket.id).toBe(second.ticket.id);
    }
  });

  it("calculates Trixie (4), Patent (7) and Yankee (11) system bet lines", () => {
    expect(calculateNamedSystemLines([2, 2, 2], "trixie").totalBets).toBe(4);
    expect(calculateNamedSystemLines([2, 2, 2], "patent").totalBets).toBe(7);
    expect(calculateNamedSystemLines([2, 2, 2, 2], "yankee").totalBets).toBe(11);
  });

  it("evaluates Early Payout (2 goals / 20 NBA pts) and Bore Draw 0x0 refund", () => {
    expect(
      evaluateEarlyPayout({ sportSlug: "futebol", homeScore: 2, awayScore: 0, backedSide: "home" }).triggered
    ).toBe(true);
    expect(
      evaluateEarlyPayout({ sportSlug: "basquete", homeScore: 50, awayScore: 72, backedSide: "away" }).triggered
    ).toBe(true);
    expect(
      evaluateBoreDrawRefund({ sportSlug: "futebol", marketKey: "correct_score", homeScore: 0, awayScore: 0, status: "finished" })
    ).toBe(true);
  });
});
