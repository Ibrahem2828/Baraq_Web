"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { BookOpen, GitBranch, GraduationCap, SearchX } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useStudentProfile } from "@/features/students/hooks/useStudentProfile";
import { studentTypeOf } from "@/features/health/faculty";
import { useCurriculum } from "../hooks/useCatalog";
import { normalizeSearch, subjectName } from "../names";
import type { CatalogSubjectMapItem } from "@/types/domain";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";
import { EmptyState } from "@/components/feedback/EmptyState";
import { FadeIn } from "@/components/motion/FadeIn";

function levelLabel(
  t: ReturnType<typeof useTranslations>,
  level: number | null,
): string {
  if (level === null) return t("curriculum.yearUnspecified");
  const key = `curriculum.year_${level}`;
  return t.has(key) ? t(key) : t("curriculum.yearNumber", { year: level });
}

/**
 * The single curriculum view: every subject of the student's Damascus
 * University faculty laid out by study year, with prerequisite (promotion)
 * links drawn between them, and search filtering that same map in place.
 */
export function CurriculumMap() {
  const t = useTranslations();
  const locale = useLocale();
  const profile = useStudentProfile();
  const [query, setQuery] = useState("");

  const category = profile.data
    ? studentTypeOf(profile.data.faculty, profile.data.student_category)
    : "school";
  const hasTrack =
    category === "medicine" || category === "pharmacy" || category === "dentistry";
  const curriculum = useCurriculum(Boolean(profile.data) && hasTrack);

  const subjects = useMemo(() => curriculum.data?.subjects ?? [], [curriculum.data]);
  const byId = useMemo(() => {
    const map = new Map<number, CatalogSubjectMapItem>();
    for (const subject of subjects) map.set(subject.id, subject);
    return map;
  }, [subjects]);

  const normalizedQuery = normalizeSearch(query);
  const filtered = useMemo(() => {
    if (!normalizedQuery) return subjects;
    return subjects.filter((subject) => {
      const haystack = [subject.name_ar, subject.name_en, subject.slug, ...(subject.aliases ?? [])]
        .map((value) => normalizeSearch(value ?? ""))
        .join(" ");
      return haystack.includes(normalizedQuery);
    });
  }, [subjects, normalizedQuery]);

  const levels = useMemo(() => {
    const grouped = new Map<number, CatalogSubjectMapItem[]>();
    for (const subject of filtered) {
      const key = subject.level ?? 0;
      const list = grouped.get(key) ?? [];
      list.push(subject);
      grouped.set(key, list);
    }
    return [...grouped.entries()].sort(([a], [b]) => a - b);
  }, [filtered]);

  if (profile.isPending) return <LoadingState label={t("common.loading")} />;
  if (profile.isError) {
    return <ApiErrorState error={profile.error} onRetry={() => profile.refetch()} />;
  }

  if (!hasTrack) {
    const isOther = category === "other";
    const icon = isOther ? (
      <GraduationCap className="size-6" aria-hidden="true" />
    ) : (
      <BookOpen className="size-6" aria-hidden="true" />
    );
    return (
      <Card>
        <EmptyState
          icon={icon}
          title={t(isOther ? "curriculum.lockedTitle" : "curriculum.schoolTitle")}
          description={t(
            isOther ? "curriculum.lockedDescription" : "curriculum.schoolDescription",
          )}
          action={
            <ButtonLinkToSettings />
          }
        />
      </Card>
    );
  }

  if (curriculum.isPending) return <LoadingState label={t("common.loading")} />;
  if (curriculum.isError) {
    const status =
      (curriculum.error as { status?: number } | null)?.status ??
      (curriculum.error as { problem?: { status?: number } } | null)?.problem?.status;
    if (status === 403) {
      return (
        <Card>
          <EmptyState
            icon={<GraduationCap className="size-6" aria-hidden="true" />}
            title={t("curriculum.lockedTitle")}
            description={t("curriculum.lockedDescription")}
          />
        </Card>
      );
    }
    return <ApiErrorState error={curriculum.error} onRetry={() => curriculum.refetch()} />;
  }
  if (!curriculum.data) return null;

  const trackName =
    locale === "en" && curriculum.data.track_name_en
      ? curriculum.data.track_name_en
      : curriculum.data.track_name_ar;

  return (
    <FadeIn preset="slide-up" className="flex flex-col gap-5">
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-full bg-[color:var(--color-accent-solid)]/15 text-[color:var(--color-accent)]">
              <GraduationCap className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[color:var(--color-ink)]">
                {t("curriculum.trackTitle", { track: trackName })}
              </h2>
              <p className="text-xs text-[color:var(--color-ink-faint)]">
                {t("curriculum.legend")}
              </p>
            </div>
          </div>
          <Badge variant="accent">
            {t("curriculum.subjectCount", { count: curriculum.data.subjects.length })}
          </Badge>
        </div>

        <Input
          type="search"
          label={t("curriculum.searchLabel")}
          placeholder={t("curriculum.searchPlaceholder")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-describedby="curriculum-search-count"
        />
        <p
          id="curriculum-search-count"
          className="text-xs font-medium text-[color:var(--color-ink-faint)]"
          aria-live="polite"
        >
          {normalizedQuery
            ? t("curriculum.resultCount", { count: filtered.length })
            : t("curriculum.hint")}
        </p>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<SearchX className="size-6" aria-hidden="true" />}
            title={t("curriculum.searchEmptyTitle")}
            description={t("curriculum.searchEmptyDescription", { query })}
            action={
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-sm font-semibold text-[color:var(--color-accent)] underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none"
              >
                {t("curriculum.clearSearch")}
              </button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {levels.map(([level, items]) => (
            <section
              key={level}
              aria-label={levelLabel(t, level === 0 ? null : level)}
              className="flex flex-col gap-3"
            >
              <div className="flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-bg-soft)] text-xs font-bold text-[color:var(--color-ink-soft)]">
                  {level === 0 ? "—" : level}
                </span>
                <h2 className="text-sm font-bold text-[color:var(--color-ink)]">
                  {levelLabel(t, level === 0 ? null : level)}
                </h2>
                <span className="text-xs text-[color:var(--color-ink-faint)]">
                  {t("curriculum.subjectCount", { count: items.length })}
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {items.map((subject) => {
                  const prerequisites = (subject.prerequisite_ids ?? [])
                    .map((id) => byId.get(id))
                    .filter((item): item is CatalogSubjectMapItem => Boolean(item));
                  const name = subjectName(locale, subject);
                  const description =
                    locale === "en" && subject.description_en
                      ? subject.description_en
                      : subject.description_ar;
                  return (
                    <Card key={subject.id} className="flex flex-col gap-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/curriculum/${subject.id}`}
                          className="min-w-0 focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none rounded-[var(--radius-sm)]"
                        >
                          <h3 className="text-base font-bold text-[color:var(--color-ink)]">
                            {name}
                          </h3>
                          {locale !== "en" && subject.name_en ? (
                            <span
                              dir="ltr"
                              className="block text-xs font-medium text-[color:var(--color-ink-faint)]"
                            >
                              {subject.name_en}
                            </span>
                          ) : null}
                        </Link>
                        {subject.summaries_count > 0 ? (
                          <Badge variant="success" className="shrink-0">
                            {t("curriculum.summariesCount", { count: subject.summaries_count })}
                          </Badge>
                        ) : null}
                      </div>

                      {description ? (
                        <p className="line-clamp-2 text-sm text-[color:var(--color-ink-soft)]">
                          {description}
                        </p>
                      ) : null}

                      {prerequisites.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[color:var(--color-ink-faint)]">
                            <GitBranch className="size-3.5" aria-hidden="true" />
                            {t("curriculum.prerequisites")}
                          </span>
                          {prerequisites.map((prerequisite) => (
                            <Link
                              key={prerequisite.id}
                              href={`/curriculum/${prerequisite.id}`}
                              className="rounded-[var(--radius-full)] bg-[color:var(--color-bg-soft)] px-2 py-0.5 text-xs font-medium text-[color:var(--color-ink-soft)] transition-colors hover:text-[color:var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none"
                            >
                              {subjectName(locale, prerequisite)}
                            </Link>
                          ))}
                        </div>
                      ) : null}

                      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                        <span className="inline-flex items-center gap-1 text-xs text-[color:var(--color-ink-faint)]">
                          <BookOpen className="size-3.5" aria-hidden="true" />
                          {t("curriculum.resourcesCount", { count: subject.resources_count })}
                        </span>
                        <Link
                          href={`/curriculum/${subject.id}`}
                          className="text-sm font-semibold text-[color:var(--color-accent)] underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none rounded-[var(--radius-sm)]"
                        >
                          {t("curriculum.openSubject")}
                        </Link>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </FadeIn>
  );
}

function ButtonLinkToSettings() {
  const t = useTranslations();
  return (
    <Link
      href="/settings/profile"
      className="inline-flex h-11 items-center justify-center rounded-[var(--radius-full)] bg-[color:var(--color-bg-soft)] px-5 text-sm font-semibold text-[color:var(--color-ink)] transition-colors hover:bg-[color:var(--color-border)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none"
    >
      {t("curriculum.updateProfile")}
    </Link>
  );
}
