"use client";

import { useLocale, useTranslations } from "next-intl";
import { CircleQuestionMark, Clock, FileQuestionMark, FolderKanban, Repeat } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CHARACTERS } from "@/config/characters";
import { useQuizzes } from "@/features/quizzes/hooks/useQuizzes";
import type { DifficultyLevel, QuizStatus } from "@/types/domain";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ListHero } from "@/components/lists/ListHero";
import { ListResults } from "@/components/lists/ListResults";
import { useListFilter } from "@/components/lists/useListFilter";
import { SpineCard } from "@/components/lists/SpineCard";
import { MetaStat, StatusDot } from "@/components/lists/MetaStat";
import { detailHref } from "@/lib/routing/detail-href";

const STATUSES: QuizStatus[] = ["published", "draft", "archived"];

// A quiz is Fahes's work, so a published one wears his blue; drafts and
// archived quizzes step back to neutral tones.
const SPINE: Record<QuizStatus, string> = {
  published: "var(--color-character-fahes)",
  draft: "var(--color-border-strong)",
  archived: "var(--color-ink-faint)",
};

// Fahes-generation and difficulty copy has no entry in the shared
// `quizzes.*` message namespace yet — kept as a small local bilingual lookup
// rather than inventing new top-level message keys.
function localText(locale: string, en: string, ar: string): string {
  return locale === "ar" ? ar : en;
}

const DIFFICULTY_OPTIONS: { value: DifficultyLevel; en: string; ar: string }[] = [
  { value: "easy", en: "Easy", ar: "سهل" },
  { value: "medium", en: "Medium", ar: "متوسط" },
  { value: "hard", en: "Hard", ar: "صعب" },
];

/**
 * A read-only, cross-project browse of every quiz the user owns. Per
 * 04_WEB_APP.md §4/§11, no AI feature (and, per the backend's own
 * `A project is required to create a quiz` rule, no manual quiz either) may
 * be created without a Project in context, so creating a quiz happens inside
 * a project's workspace (Fahes's hub, reached via `/characters/fahes`).
 */
export default function QuizzesPage() {
  const t = useTranslations();
  const locale = useLocale();
  const quizzes = useQuizzes();

  const items = quizzes.data?.items ?? [];
  const { filter, setFilter, options, visibleItems, countOf } = useListFilter({
    items,
    getStatus: (quiz) => quiz.status,
    statuses: STATUSES,
    getLabel: (status) => t(`quizzes.status.${status}`),
    allLabel: t("lists.all"),
  });

  const toProjects = (
    <Button asChild>
      <Link href="/projects">
        <FolderKanban className="size-4" aria-hidden="true" />
        {t("quizzes.goToProject")}
      </Link>
    </Button>
  );

  return (
    <div>
      <ListHero
        title={t("quizzes.title")}
        summary={
          items.length > 0
            ? t("lists.quizzes.summary", { total: items.length, published: countOf("published") })
            : t("quizzes.subtitle")
        }
        accent="var(--color-character-fahes)"
        character={CHARACTERS.fahes}
        actions={toProjects}
      />

      <ListResults
        isPending={quizzes.isPending}
        isError={quizzes.isError}
        error={quizzes.error}
        onRetry={() => quizzes.refetch()}
        items={items}
        filter={filter}
        onFilterChange={setFilter}
        options={options}
        visibleItems={visibleItems}
        empty={
          <EmptyState
            icon={<FileQuestionMark className="size-6" aria-hidden="true" />}
            title={t("emptyStates.quizzes.title")}
            description={t("emptyStates.quizzes.description")}
            action={
              <Button asChild>
                <Link href="/projects">{t("quizzes.goToProject")}</Link>
              </Button>
            }
          />
        }
        noMatchLabel={t("lists.quizzes.noMatch")}
        getKey={(quiz) => quiz.id}
        renderItem={(quiz, index) => {
          const difficulty = DIFFICULTY_OPTIONS.find(
            (option) => option.value === quiz.difficulty_level,
          );
          return (
            <SpineCard
              href={detailHref("quizzes", quiz.id)}
              accent={SPINE[quiz.status]}
              index={index}
            >
              <div className="flex items-start justify-between gap-3">
                <h2
                  dir="auto"
                  className="line-clamp-2 text-lg leading-snug font-bold text-[color:var(--color-ink)]"
                >
                  {quiz.title}
                </h2>
                <StatusDot color={SPINE[quiz.status]}>
                  {t(`quizzes.status.${quiz.status}`)}
                </StatusDot>
              </div>
              {quiz.description ? (
                <p dir="auto" className="line-clamp-2 text-sm text-[color:var(--color-ink-soft)]">
                  {quiz.description}
                </p>
              ) : null}
              <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-2">
                <MetaStat icon={CircleQuestionMark}>
                  {t("quizzes.questionsCount", { count: quiz.questions_count })}
                </MetaStat>
                {quiz.time_limit_minutes ? (
                  <MetaStat icon={Clock}>
                    {t("quizzes.timeLimit", { minutes: quiz.time_limit_minutes })}
                  </MetaStat>
                ) : null}
                {quiz.attempts_count ? (
                  <MetaStat icon={Repeat}>
                    {t("lists.quizzes.attempts", { count: quiz.attempts_count })}
                  </MetaStat>
                ) : null}
                {difficulty ? (
                  <Badge variant="accent">{localText(locale, difficulty.en, difficulty.ar)}</Badge>
                ) : null}
              </div>
            </SpineCard>
          );
        }}
      />
    </div>
  );
}
