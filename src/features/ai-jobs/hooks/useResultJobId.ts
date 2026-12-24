"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import type { AIJobCharacter } from "@/types/domain";
import { listAIJobs } from "../api/aiJobsApi";
import { matchesResultJob } from "../rating";

type ResultType = "summary" | "study_plan" | "quiz";

/**
 * Resolve the completed AI job that produced a result record, so the result
 * page can carry the same rating card as the job progress page and the
 * conversation thread. Checks the caller's newest jobs for that character and
 * returns the public id only when the job points at this exact result;
 * undefined otherwise (no card is shown).
 */
export function useResultJobId(args: {
  character: AIJobCharacter;
  resultType: ResultType;
  resultId?: number;
  enabled?: boolean;
}): string | undefined {
  const { character, resultType, resultId, enabled = true } = args;
  const id = typeof resultId === "number" && Number.isSafeInteger(resultId) && resultId > 0 ? resultId : undefined;
  const query = useQuery<string | undefined>({
    queryKey: queryKeys.aiJobs.resultRating(character, resultType, id),
    enabled: Boolean(enabled && id),
    staleTime: 60_000,
    retry: false,
    queryFn: async () => {
      if (!id) return undefined;
      const page = await listAIJobs({ character });
      const found = page.items.find((job) => matchesResultJob(job, character, resultType, id));
      return found?.public_id;
    },
  });
  return query.data;
}
