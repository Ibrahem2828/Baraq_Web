"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { isTerminalAIJobStatus, type AIJob, type AIJobCharacter } from "@/types/domain";
import { listAIJobs } from "../api/aiJobsApi";

/** Poll while anything is in flight; the backend has no push channel. */
const ACTIVE_POLL_MS = 3500;

/**
 * A character's jobs for one project, oldest first (a chat thread reads top
 * to bottom). Polling runs only while a job is unfinished and the tab is
 * visible (react-query pauses interval refetches in background tabs), so an
 * idle conversation costs nothing.
 */
export function useCharacterJobs(character: AIJobCharacter, projectId: string | null) {
  return useQuery({
    queryKey: queryKeys.aiJobs.list({ character, project: projectId }),
    queryFn: () => listAIJobs({ character }),
    select: (page): AIJob[] =>
      page.items
        .filter((job) => !projectId || job.project === projectId)
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    refetchInterval: (query) =>
      query.state.data?.items.some((job) => !isTerminalAIJobStatus(job.status))
        ? ACTIVE_POLL_MS
        : false,
  });
}
