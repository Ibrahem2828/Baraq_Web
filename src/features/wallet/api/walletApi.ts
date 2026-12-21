import { apiClient } from "@/lib/api/client";
import { uploadWithProgress, type UploadOptions } from "@/lib/api/upload";
import { endpoints } from "@/lib/api/endpoints";
import type { Wallet, WalletPayment } from "../types";
import { checkedWallet } from "../validate";

export async function getWallet(page = 1): Promise<Wallet> {
  const wallet = await apiClient.get<Wallet>(endpoints.wallet.root, { params: { page } });
  return checkedWallet(wallet);
}

/** One-time welcome grant. */
export function claimWelcome() {
  return apiClient.post<{ id: number; delta: number }>(endpoints.wallet.root, {});
}

export function submitReceipt(
  input: { quote: string; reference: string; receipt: File },
  options?: UploadOptions,
) {
  const form = new FormData();
  form.append("quote", input.quote);
  form.append("reference", input.reference);
  form.append("receipt", input.receipt);
  return uploadWithProgress<WalletPayment>(endpoints.wallet.receipts, form, options);
}
