import type { PixDepositInput, PixDepositResponse, PixWithdrawalInput } from "../types";

export interface PaymentGatewayAdapter {
  readonly providerKey: string;
  readonly isSandbox: boolean;
  createPixDeposit(input: PixDepositInput): Promise<PixDepositResponse>;
  requestPixWithdrawal(input: PixWithdrawalInput): Promise<{ payoutId: string; status: string }>;
  verifyWebhookSignature(payload: string, signature: string): boolean;
}
