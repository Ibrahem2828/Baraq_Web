export interface WalletOffer {
  code: string;
  /** The card's name in each language, chosen by a super admin. */
  name_ar: string;
  name_en: string;
  amount: string;
  currency: string;
  tokens: number;
  /** Short bullet lines for the card, already in the order to show. */
  features_ar: string[];
  features_en: string[];
  /** The card drawn with the "most chosen" ribbon. At most one. */
  featured: boolean;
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

/** Where to pay: the Sham Cash account link and the steps beside it. */
export interface WalletPaymentDetails {
  link: string;
  instructions: string;
}

export interface Wallet {
  balance: number;
  available: number;
  reserved: number;
  welcome: number;
  claimed: boolean;
  instructions: string;
  payment: WalletPaymentDetails;
  sham_cash_account?: string;
  packages: WalletOffer[];
  payments: WalletPayment[];
  more: boolean;
  entries: WalletEntry[];
}
