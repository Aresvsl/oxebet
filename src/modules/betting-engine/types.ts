export type TicketType = "single" | "multiple" | "system" | "bet_builder";
export type TicketStatus = "pending" | "won" | "lost" | "void" | "cancelled";

export interface BetSelectionInput {
  matchId: string;
  marketId: string;
  selectionId: string;
  matchTitle: string;
  marketName: string;
  selectionLabel: string;
  expectedOdds: number;
  marketVersion: number;
}

export interface PlaceBetInput {
  userId: string;
  idempotencyKey: string;
  ticketType: TicketType;
  stakeCents: number;
  acceptOddsChange?: boolean;
  selections: BetSelectionInput[];
}

export interface BetTicketDTO {
  id: string;
  userId: string;
  idempotencyKey: string;
  mode: "demo" | "real";
  ticketType: TicketType;
  stakeCents: number;
  totalOdds: number;
  potentialReturnCents: number;
  status: TicketStatus;
  selections: Array<BetSelectionInput & { oddsAtPlacement: number; status: "pending" | "won" | "lost" | "void" }>;
  createdAt: string;
  settledAt?: string;
}
