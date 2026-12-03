export type PaymentStatus = "pending" | "confirmed" | "failed" | "refunded" | "expired";
export type WithdrawalStatus =
  | "pending_review"
  | "approved"
  | "processing"
  | "paid"
  | "rejected"
  | "failed";

export interface PixDepositInput {
  userId: string;
  amountCents: number;
  idempotencyKey: string;
}

export interface PixDepositResponse {
  id: string;
  provider: string;
  providerTxId: string;
  amountCents: number;
  status: PaymentStatus;
  qrCodePayload: string;
  expiresAt: string;
}

export interface PixWithdrawalInput {
  userId: string;
  amountCents: number;
  pixKeyType: "cpf" | "email" | "phone" | "evp";
  pixKey: string;
  idempotencyKey: string;
}
