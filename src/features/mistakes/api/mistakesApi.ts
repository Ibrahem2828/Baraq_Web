import { apiClient, requestPaginated } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type {
  FlashcardReviewState,
  MistakeEntry,
  MistakeFilters,
  MistakeInput,
  ReviewQueueItem,
  ReviewResult,
} from "@/types/domain";

export const MISTAKES_PAGE_SIZE = 20;
/** The queue endpoint caps at 100; the Home card shows "100+" at the cap. */
export const REVIEW_QUEUE_LIMIT = 100;

export function listMistakes(filters: MistakeFilters, page: number) {
  return requestPaginated<MistakeEntry>(endpoints.mistakes.list, {
    params: { ...filters, page, page_size: MISTAKES_PAGE_SIZE },
  });
}

export function createMistake(input: MistakeInput) {
  return apiClient.post<MistakeEntry>(endpoints.mistakes.list, input);
}

export function deleteMistake(id: number) {
  return apiClient.delete<void>(endpoints.mistakes.detail(id));
}

export function importFromAttempt(attempt: number) {
  return apiClient.post<MistakeEntry[]>(endpoints.mistakes.importFromAttempt, { attempt });
}

export function getReviewQueue() {
  return apiClient.get<ReviewQueueItem[]>(endpoints.mistakes.reviewQueue, {
    params: { limit: REVIEW_QUEUE_LIMIT },
  });
}

export function reviewMistake(id: number, result: ReviewResult) {
  return apiClient.post<MistakeEntry>(endpoints.mistakes.review(id), { result });
}

export function reviewFlashcard(input: {
  summary: number;
  flashcard_index: number;
  result: ReviewResult;
}) {
  return apiClient.post<FlashcardReviewState>(endpoints.mistakes.flashcardReview, input);
}
