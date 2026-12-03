import { describe, it, expect } from "vitest";
import { OddsEngine } from "@/modules/odds-engine/service";

describe("OddsEngine", () => {
  it("records odds snapshots and retrieves history", () => {
    const snap = OddsEngine.recordSnapshot({
      matchId: "m-1",
      marketId: "mkt-1",
      selectionId: "sel-test-1",
      odds: 2.15,
      isLive: false,
      sourceProvider: "demo_feed",
      version: 1,
    });
    expect(snap.odds).toBe(2.15);
    const history = OddsEngine.getHistory("sel-test-1");
    expect(history.length).toBeGreaterThanOrEqual(1);
    expect(history[0].id).toBe(snap.id);
  });

  it("rejects invalid odds below 1.01", () => {
    expect(() =>
      OddsEngine.recordSnapshot({
        matchId: "m-1",
        marketId: "mkt-1",
        selectionId: "sel-bad",
        odds: 1.0,
        isLive: false,
        sourceProvider: "demo_feed",
        version: 1,
      })
    ).toThrow();
  });

  it("suspends and reopens markets with version increments", () => {
    const s = OddsEngine.suspendMarket("mkt-suspend-test", "Gol marcado");
    expect(s.status).toBe("suspended");
    expect(s.version).toBe(2);

    const r = OddsEngine.reopenMarket("mkt-suspend-test");
    expect(r.status).toBe("open");
    expect(r.version).toBe(3);
  });

  it("detects stale live odds faster than prematch odds", () => {
    const twoMinutesAgo = new Date(Date.now() - 120_000).toISOString();
    expect(OddsEngine.isOddsStale(twoMinutesAgo, true)).toBe(true);
    expect(OddsEngine.isOddsStale(twoMinutesAgo, false)).toBe(false);
  });
});
