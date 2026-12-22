export interface WalletOffer {
  code: string;
  amount: string;
  currency: string;
  tokens: number;
  /** Opaque, server-signed price quote; echoed back when submitting a top-up. */
  quote: string;
}

export type PaymentStatus = "pending" | "credited" | "rejected";

export interface WalletPayment {
  id: string;
  reference: string;
  tokens: number;
  amount: string;
  currency: string;
  status: PaymentStatus;
  approved: boolean;
  reason: string;
}

export type LedgerKind = "welcome" | "usage" | "cash";

export interface WalletEntry {
  id: number;
  kind: LedgerKind;
  delta: number;
  created: string;
}

export interface Wallet {
  balance: number;
  available: number;
  reserved: number;
  welcome: number;
  claimed: boolean;
  instructions: string;
  packages: WalletOffer[];
  payments: WalletPayment[];
  more: boolean;
  entries: WalletEntry[];
}
