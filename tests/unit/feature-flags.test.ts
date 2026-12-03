import { describe, it, expect } from "vitest";
import {
  getProductionFlags,
  assertRealBettingAllowed,
  assertRealPaymentAllowed,
  isReleaseGateSatisfied,
} from "@/config/feature-flags";

describe("Centralized Production Control Flags", () => {
  it("defaults to DEMO_MODE_ENABLED=true and all REAL_* flags=false", () => {
    const flags = getProductionFlags();
    expect(flags.DEMO_MODE_ENABLED).toBe(true);
    expect(flags.REAL_BETTING_ENABLED).toBe(false);
    expect(flags.REAL_MONEY_ENABLED).toBe(false);
    expect(flags.REAL_DEPOSITS_ENABLED).toBe(false);
    expect(flags.REAL_WITHDRAWALS_ENABLED).toBe(false);
  });

  it("blocks real betting and real payments by default", () => {
    expect(assertRealBettingAllowed().allowed).toBe(false);
    expect(assertRealPaymentAllowed("deposit").allowed).toBe(false);
    expect(assertRealPaymentAllowed("withdrawal").allowed).toBe(false);
  });

  it("requires all 5 legal, regulatory, SIGAP, technical and security approvals", () => {
    expect(
      isReleaseGateSatisfied({
        legalApproval: true,
        regulatoryAuthorization: true,
        sigapIntegrationVerified: true,
        technicalAuditPassed: true,
        securityPentestPassed: false,
      })
    ).toBe(false);

    expect(
      isReleaseGateSatisfied({
        legalApproval: true,
        regulatoryAuthorization: true,
        sigapIntegrationVerified: true,
        technicalAuditPassed: true,
        securityPentestPassed: true,
      })
    ).toBe(true);
  });
});
