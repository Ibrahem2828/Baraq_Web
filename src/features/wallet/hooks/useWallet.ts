"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { claimWelcome, getWallet, submitReceipt } from "../api/walletApi";

export function useWallet(page = 1) {
  return useQuery({
    queryKey: queryKeys.wallet.page(page),
    queryFn: () => getWallet(page),
    retry: false,
    placeholderData: (previous) => previous,
  });
}

export function useClaimWelcome() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: claimWelcome,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.wallet.all }),
  });
}

export function useSubmitReceipt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<typeof submitReceipt>[0]) => submitReceipt(input),
    // Refetch even on failure: a timed-out upload may still have been recorded.
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.wallet.all }),
  });
}
