"use client";

import { AIJobFeedback } from "@/features/ai-jobs/components/AIJobFeedback";
import { ratingKindForJob } from "@/features/ai-jobs/rating";
import { useLocale, useTranslations } from "next-intl";
import { AlertCircle, ArrowUpRight, Ban } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CharacterAvatar } from "@/components/brand/CharacterAvatar";
import { Button } from "@/components/ui/Button";
import type { CharacterDefinition } from "@/config/characters";
import { useCancelAIJob } from "@/features/ai-jobs/hooks/useAIJob";
import { domainErrorMessageKey } from "@/lib/api/error-messages";
import { detailHref, type DetailRoute } from "@/lib/routing/detail-href";
import { isTerminalAIJobStatus, type AIJob } from "@/types/domain";
import { cn } from "@/lib/utils/cn";

const RESULT_ROUTE: Record<NonNullable<AIJob["result_type"]>, DetailRoute> = {
  quiz: "quizzes",
  study_plan: "study-plans",
  recommendation: "recommendations",
  summary: "summaries",
  transcription: "transcriptions",
};

function useTime() {
  const locale = useLocale();
  const formatter = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" });
  return (iso: string) => {
    const date = new Date(iso);
    return { label: formatter.format(date), iso: date.toISOString() };
  };
}

/** Three dots pulsing on opacity/transform only; motion-reduce collapses them to static dots. */
function TypingDots() {
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="typing-dot size-1.5 rounded-full bg-[color:var(--color-ink-faint)]"
          style={{ animationDelay: `${i * 140}ms` }}
        />
      ))}
    </span>
  );
}

/** What the learner asked: their own words when they wrote some, else a plain label for the action. */
export function LearnerMessage({ job }: { job: AIJob }) {
  const t = useTranslations();
  const time = useTime();
  const text =
    job.input_payload?.instructions ||
    job.input_payload?.learner_goal ||
    t(`conversation.request.${job.task_type}`);
  const stamp = time(job.created_at);

  return (
    <li className="message-in ms-auto flex max-w-[85%] flex-col items-end gap-1 sm:max-w-[70%]">
      <p className="rounded-[var(--radius-md)] rounded-ee-[6px] bg-[color:var(--color-accent-solid)] px-4 py-2.5 text-sm leading-6 break-words whitespace-pre-wrap text-[color:var(--color-accent-contrast)]">
        {text}
      </p>
      <time dateTime={stamp.iso} className="px-1 text-[11px] text-[color:var(--color-ink-faint)]">
        {stamp.label}
      </time>
    </li>
  );
}

/** A request that was just sent and has not come back from the server yet: shown instantly. */
export function SendingMessage({ text }: { text: string }) {
  return (
    <li className="message-in ms-auto flex max-w-[85%] flex-col items-end gap-1 opacity-70 sm:max-w-[70%]">
      <p className="rounded-[var(--radius-md)] rounded-ee-[6px] bg-[color:var(--color-accent-solid)] px-4 py-2.5 text-sm leading-6 break-words whitespace-pre-wrap text-[color:var(--color-accent-contrast)]">
        {text}
      </p>
    </li>
  );
}

/** The character's reply: live stage while working, then the result link, or why it failed. */
export function CharacterMessage({
  job,
  character,
}: {
  job: AIJob;
  character: CharacterDefinition;
}) {
  const t = useTranslations();
  const cancel = useCancelAIJob();
  const terminal = isTerminalAIJobStatus(job.status);
  const route = job.result_type ? RESULT_ROUTE[job.result_type] : undefined;

  const characterKey = `aiJobs.stage.${job.character}.${job.progress_stage}`;
  const genericKey = `aiJobs.stage.${job.progress_stage}`;
  const stageLabel = t.has(characterKey)
    ? t(characterKey)
    : t.has(genericKey)
      ? t(genericKey)
      : job.progress_stage;
  const failureKey = domainErrorMessageKey(job.error_code);
  const failure =
    failureKey && t.has(failureKey) ? t(failureKey) : (job.error_message ?? t("errors.SERVER"));

  return (
    <li className="message-in flex max-w-[90%] items-end gap-2.5 sm:max-w-[75%]">
      <CharacterAvatar character={character} size="sm" className="shrink-0" />
      <div
        className={cn(
          "min-w-0 rounded-[var(--radius-md)] rounded-es-[6px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-3 text-sm leading-6 text-[color:var(--color-ink)]",
          job.status === "failed" && "border-[color:var(--color-destructive)]/40",
        )}
      >
        {!terminal ? (
          <div className="flex flex-col gap-2.5">
            <p className="flex items-center gap-2.5 text-[color:var(--color-ink-soft)]">
              <TypingDots />
              <span>{stageLabel}</span>
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="self-start"
              loading={cancel.isPending}
              onClick={() => cancel.mutate(job.public_id)}
            >
              {t("common.cancel")}
            </Button>
          </div>
        ) : null}

        {job.status === "completed" ? (
          <div className="flex flex-col gap-2.5">
            <p>{t(`conversation.done.${job.task_type}`)}</p>
            {route && job.result_id ? (
              <Button asChild size="sm" className="self-start">
                <Link href={detailHref(route, job.result_id)}>
                  {t("aiJobs.openResult")}
                  <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
            <AIJobFeedback publicId={job.public_id} kind={ratingKindForJob(job)} />
          </div>
        ) : null}

        {job.status === "failed" ? (
          <p className="flex items-start gap-2 text-[color:var(--color-destructive)]">
            <AlertCircle className="mt-1 size-4 shrink-0" aria-hidden="true" />
            <span>{failure}</span>
          </p>
        ) : null}

        {job.status === "canceled" ? (
          <p className="flex items-center gap-2 text-[color:var(--color-ink-soft)]">
            <Ban className="size-4 shrink-0" aria-hidden="true" />
            {t("aiJobs.stage.canceled")}
          </p>
        ) : null}
      </div>
    </li>
  );
}
