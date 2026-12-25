"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { MessageSquarePlus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@/i18n/navigation";
import { useActiveProject } from "@/features/projects/ActiveProjectContext";
import { useCharacterJobs } from "@/features/ai-jobs/hooks/useCharacterJobs";
import { useCreateAIJob } from "@/features/ai-jobs/hooks/useAIJob";
import type { CreateAIJobInput } from "@/features/ai-jobs/api/aiJobsApi";
import {
  SourceScopePicker,
  type SourceScope,
} from "@/features/sources/components/SourceScopePicker";
import type {
  AIRequestFieldsConfig,
  AIRequestInput,
} from "@/features/ai-jobs/components/AIRequestFields";
import { usePreselectedSource } from "@/features/characters/usePreselectedSource";
import type { CharacterDefinition, CharacterKey } from "@/config/characters";
import { CharacterAvatar } from "@/components/brand/CharacterAvatar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/feedback/Toast";
import { useApiErrorMessage } from "@/lib/api/useApiErrorMessage";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { queryKeys } from "@/lib/query/keys";
import { CharacterMessage, LearnerMessage, SendingMessage } from "./ConversationMessages";

/**
 * Characters whose requests are "pick sources + say what you want". The others
 * (Rasheed: a goal, Sada: one audio file) keep their dedicated hub flow.
 */
const COMPOSER: Partial<Record<CharacterKey, AIRequestFieldsConfig>> = {
  kholasa: { character: "kholasa", summaryLength: true },
  khota: { character: "khota" },
  fahes: { character: "fahes", quizOptions: true },
};

export function CharacterConversation({ character }: { character: CharacterDefinition }) {
  const t = useTranslations();
  // The character's name is content, not a brand constant: English shows
  // "Khota", Arabic "خُطى". `character.name` is the canonical Arabic name.
  const characterName = t(`characters.${character.key}.name`);
  const { toast } = useToast();
  const errorMessage = useApiErrorMessage();
  const queryClient = useQueryClient();
  const reduced = useReducedMotion();
  const { projectId, project } = useActiveProject();
  const jobs = useCharacterJobs(character.key, projectId);
  const createJob = useCreateAIJob();
  const preselected = usePreselectedSource();
  const [pickerOpen, setPickerOpen] = useState(preselected !== null);
  const [sending, setSending] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const composer = COMPOSER[character.key];

  const count = jobs.data?.length ?? 0;
  const lastStatus = jobs.data?.[count - 1]?.status;

  // Keep the newest message in view as the thread grows or the last job changes stage.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: reduced ? "auto" : "smooth" });
  }, [count, lastStatus, sending, reduced]);

  if (!projectId || !project) return null;

  function handleScope(scope: SourceScope, input: AIRequestInput) {
    const body: CreateAIJobInput = { task_type: character.taskType, ...scope, input: { ...input } };
    setSending(input.instructions || t(`conversation.request.${character.taskType}`));
    createJob.mutate(body, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.aiJobs.all }),
      onError: (error) => toast({ title: errorMessage(error), variant: "error" }),
      onSettled: () => setSending(null),
    });
  }

  const busy =
    createJob.isPending ||
    Boolean(jobs.data?.some((job) => !["completed", "failed", "canceled"].includes(job.status)));

  return (
    <div className="flex min-h-[60dvh] flex-col">
      <ol
        role="log"
        aria-live="polite"
        aria-label={t("conversation.threadLabel", { name: characterName })}
        className="flex flex-1 flex-col gap-4 pb-6"
      >
        {jobs.isPending ? (
          <li aria-hidden="true" className="flex flex-col gap-4">
            <Skeleton className="ms-auto h-11 w-2/3 rounded-[var(--radius-md)]" />
            <Skeleton className="h-16 w-3/4 rounded-[var(--radius-md)]" />
          </li>
        ) : jobs.isError ? (
          <li>
            <ApiErrorState error={jobs.error} onRetry={() => jobs.refetch()} />
          </li>
        ) : count === 0 && !sending ? (
          <li>
            <EmptyState
              icon={<CharacterAvatar character={character} size="md" />}
              title={t("conversation.emptyTitle", { name: characterName })}
              description={t(`conversation.emptyDescription.${character.key}`)}
            />
          </li>
        ) : (
          jobs.data.map((job) => (
            <FragmentFor key={job.public_id} job={job} character={character} />
          ))
        )}
        {sending ? <SendingMessage text={sending} /> : null}
        <div ref={endRef} aria-hidden="true" />
      </ol>

      {/* Sits above the mobile tab bar on phones and at the viewport bottom on desktop. */}
      <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-10 -mx-1 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]/95 p-3 shadow-[var(--shadow-sm)] backdrop-blur lg:bottom-4">
        {composer ? (
          <Button
            className="w-full"
            size="lg"
            onClick={() => setPickerOpen(true)}
            loading={createJob.isPending}
            disabled={busy && !createJob.isPending}
          >
            <MessageSquarePlus className="size-5" aria-hidden="true" />
            {busy && !createJob.isPending
              ? t("conversation.waiting", { name: characterName })
              : t(`conversation.compose.${character.key}`)}
          </Button>
        ) : (
          <Button asChild variant="outline" className="w-full">
            <Link href={`/characters/${character.key}?project=${projectId}`}>
              {t("conversation.openHub")}
            </Link>
          </Button>
        )}
      </div>

      {composer ? (
        <SourceScopePicker
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          initialSelection={preselected ? [preselected] : undefined}
          projectId={projectId}
          projectTitle={project.title}
          confirmLabel={t("aiRequest.start")}
          request={composer}
          onConfirm={handleScope}
        />
      ) : null}
    </div>
  );
}

function FragmentFor({
  job,
  character,
}: {
  job: Parameters<typeof LearnerMessage>[0]["job"];
  character: CharacterDefinition;
}) {
  return (
    <>
      <LearnerMessage job={job} />
      <CharacterMessage job={job} character={character} />
    </>
  );
}
