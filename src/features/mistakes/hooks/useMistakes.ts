"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import type { MistakeFilters, ReviewQueueItem, ReviewResult } from "@/types/domain";
import {
  createMistake,
  deleteMistake,
  getReviewQueue,
  importFromAttempt,
  listMistakes,
  reviewFlashcard,
  reviewMistake,
} from "../api/mistakesApi";

export function useMistakes(filters: MistakeFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.mistakes.list(filters as Record<string, unknown>),
    queryFn: ({ pageParam }) => listMistakes(filters, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
  });
}

/** Today's due items (mistakes + flashcards). Always refetched on mount: it changes with the clock. */
export function useReviewQueue() {
  return useQuery({
    queryKey: queryKeys.mistakes.queue(),
    queryFn: getReviewQueue,
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function useCreateMistake() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createMistake,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.mistakes.all }),
  });
}

export function useDeleteMistake() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteMistake,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.mistakes.all }),
  });
}

export function useImportFromAttempt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: importFromAttempt,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.mistakes.all }),
  });
}

/** Reviews one queue row, whichever kind it is. */
export function useReviewItem() {
  // Not invalidated per answer on purpose: the session works on a snapshot of
  // the queue, and the lists refresh once when the session ends
  // (`useRefreshMistakes`).
  return useMutation({
    mutationFn: async ({ item, result }: { item: ReviewQueueItem; result: ReviewResult }) => {
      if (item.kind === "mistake") return reviewMistake(item.mistake.id, result);
      return reviewFlashcard({
        summary: item.flashcard.summary,
        flashcard_index: item.flashcard.flashcard_index,
        result,
      });
    },
  });
}

/** Refreshes the notebook and the due count (call when a review session ends). */
export function useRefreshMistakes() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.mistakes.all });
}
