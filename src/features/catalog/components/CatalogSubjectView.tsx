"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  Link2,
  Plus,
  Upload,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useStudentProfile } from "@/features/students/hooks/useStudentProfile";
import { studentTypeOf } from "@/features/health/faculty";
import { useToast } from "@/components/feedback/Toast";
import { useCatalogSubject } from "../hooks/useCatalog";
import { downloadCatalogResource } from "../api/catalogApi";
import { resourceTitle, subjectName } from "../names";
import { CatalogSummaryDialog } from "./CatalogSummaryDialog";
import { CatalogResourceAttachDialog } from "./CatalogResourceAttachDialog";
import { UploadSourceDialog } from "@/features/sources/components/UploadSourceDialog";
import type { CatalogResource } from "@/types/domain";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";
import { EmptyState } from "@/components/feedback/EmptyState";
import { FadeIn } from "@/components/motion/FadeIn";

function levelLabel(t: ReturnType<typeof useTranslations>, level: number | null): string {
  if (level === null) return t("curriculum.yearUnspecified");
  const key = `curriculum.year_${level}`;
  return t.has(key) ? t(key) : t("curriculum.yearNumber", { year: level });
}

export function CatalogSubjectView({ id }: { id: string }) {
  const t = useTranslations();
  const locale = useLocale();
  const { toast } = useToast();
  const profile = useStudentProfile();
  const [summaryId, setSummaryId] = useState<number | null>(null);
  const [uploadResource, setUploadResource] = useState<CatalogResource | null>(null);
  const [attachResource, setAttachResource] = useState<CatalogResource | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const category = profile.data
    ? studentTypeOf(profile.data.faculty, profile.data.student_category)
    : "school";
  const hasTrack =
    category === "medicine" || category === "pharmacy" || category === "dentistry";
  const subject = useCatalogSubject(id, Boolean(profile.data) && hasTrack);

  if (profile.isPending) return <LoadingState label={t("common.loading")} />;
  if (profile.isError) {
    return <ApiErrorState error={profile.error} onRetry={() => profile.refetch()} />;
  }
  if (!hasTrack) {
    return (
      <Card>
        <EmptyState
          icon={<BookOpen className="size-6" aria-hidden="true" />}
          title={t(category === "other" ? "curriculum.lockedTitle" : "curriculum.schoolTitle")}
          description={t(
            category === "other" ? "curriculum.lockedDescription" : "curriculum.schoolDescription",
          )}
        />
      </Card>
    );
  }
  if (subject.isPending) return <LoadingState label={t("common.loading")} />;
  if (subject.isError || !subject.data) {
    const status =
      (subject.error as { status?: number } | null)?.status ??
      (subject.error as { problem?: { status?: number } } | null)?.problem?.status;
    if (status === 403) {
      return (
        <Card>
          <EmptyState
            icon={<BookOpen className="size-6" aria-hidden="true" />}
            title={t("curriculum.lockedTitle")}
            description={t("curriculum.lockedDescription")}
          />
        </Card>
      );
    }
    return <ApiErrorState error={subject.error} onRetry={() => subject.refetch()} />;
  }

  const data = subject.data;
  const name = subjectName(locale, data);
  const description =
    locale === "en" && data.description_en ? data.description_en : data.description_ar;
  const trackName = t.has(`health.studentType.${data.track}`)
    ? t(`health.studentType.${data.track}`)
    : data.track;

  const handleDownload = async (resource: CatalogResource) => {
    setDownloadingId(resource.id);
    try {
      await downloadCatalogResource({
        id: resource.id,
        title_ar: resource.title_ar,
        title_en: resource.title_en,
      });
    } catch {
      toast({ title: t("curriculum.downloadError"), variant: "error" });
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <FadeIn preset="slide-up" className="flex flex-col gap-5">
      <div>
        <Link
          href="/curriculum"
          className="mb-3 inline-flex items-center text-sm font-semibold text-[color:var(--color-accent)] underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none rounded-[var(--radius-sm)]"
        >
          {t("curriculum.backToMap")}
        </Link>
        <PageHeader
          title={name}
          description={description}
          actions={
            <>
              <Badge variant="accent">{levelLabel(t, data.level)}</Badge>
              <Badge variant="neutral">{trackName}</Badge>
            </>
          }
        />
      </div>

      <Card className="flex flex-col gap-4">
        {data.prerequisites.length > 0 ? (
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-bold text-[color:var(--color-ink)]">
              {t("curriculum.prerequisitesTitle")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {data.prerequisites.map((prerequisite) => (
                <Link
                  key={prerequisite.id}
                  href={`/curriculum/${prerequisite.id}`}
                  className="rounded-[var(--radius-full)] bg-[color:var(--color-bg-soft)] px-3 py-1 text-xs font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:text-[color:var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none"
                >
                  {subjectName(locale, prerequisite)}
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        {data.unlocks.length > 0 ? (
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-bold text-[color:var(--color-ink)]">
              {t("curriculum.unlocksTitle")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {data.unlocks.map((unlocked) => (
                <Link
                  key={unlocked.id}
                  href={`/curriculum/${unlocked.id}`}
                  className="rounded-[var(--radius-full)] bg-[color:var(--color-bg-soft)] px-3 py-1 text-xs font-semibold text-[color:var(--color-ink-soft)] transition-colors hover:text-[color:var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none"
                >
                  {subjectName(locale, unlocked)}
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        {data.source_url ? (
          <div>
            <Button asChild variant="outline" size="sm">
              <a href={data.source_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" aria-hidden="true" />
                {t("curriculum.officialRecord")}
              </a>
            </Button>
          </div>
        ) : null}
      </Card>

      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-full bg-[color:var(--color-bg-soft)] text-[color:var(--color-ink-soft)]">
            <FileText className="size-4" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold text-[color:var(--color-ink)]">
            {t("curriculum.resourcesTitle")}
          </h2>
          <span className="text-xs text-[color:var(--color-ink-faint)]">
            {t("curriculum.resourceCount", { count: data.resources.length })}
          </span>
        </div>

        {data.resources.length === 0 ? (
          <Card>
            <EmptyState
              icon={<FileText className="size-6" aria-hidden="true" />}
              title={t("curriculum.noResourcesTitle")}
              description={t("curriculum.noResourcesDescription")}
            />
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {data.resources.map((resource) => {
              const title = resourceTitle(locale, resource);
              const resourceDescription =
                locale === "en" && resource.description_en
                  ? resource.description_en
                  : resource.description_ar;
              const kindLabel = t.has(`catalog.kind.${resource.kind}`)
                ? t(`catalog.kind.${resource.kind}`)
                : resource.kind;
              return (
                <Card key={resource.id} className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-[color:var(--color-ink)]">
                        {title}
                      </h3>
                      {resourceDescription ? (
                        <p className="mt-1 text-sm leading-6 text-[color:var(--color-ink-soft)]">
                          {resourceDescription}
                        </p>
                      ) : null}
                      {resource.edition ? (
                        <p className="mt-1 text-xs text-[color:var(--color-ink-faint)]">
                          {resource.edition}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="neutral">{kindLabel}</Badge>
                      <Badge variant={resource.is_hosted ? "success" : "info"}>
                        {resource.is_hosted
                          ? t("curriculum.hostedBadge")
                          : t("curriculum.linkOnlyBadge")}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {resource.is_hosted ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          loading={downloadingId === resource.id}
                          onClick={() => void handleDownload(resource)}
                        >
                          <Download className="size-4" aria-hidden="true" />
                          {t("curriculum.download")}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setAttachResource(resource)}
                        >
                          <Plus className="size-4" aria-hidden="true" />
                          {t("curriculum.addToProject")}
                        </Button>
                      </>
                    ) : null}
                    {!resource.is_hosted && resource.source_url ? (
                      <Button asChild variant="outline" size="sm">
                        <a href={resource.source_url} target="_blank" rel="noopener noreferrer">
                          <Link2 className="size-4" aria-hidden="true" />
                          {t("curriculum.officialLink")}
                        </a>
                      </Button>
                    ) : null}
                    {!resource.is_hosted ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setUploadResource(resource)}
                      >
                        <Upload className="size-4" aria-hidden="true" />
                        {t("curriculum.uploadYourCopy")}
                      </Button>
                    ) : null}
                  </div>

                  {resource.approved_summaries.length > 0 ? (
                    <div className="flex flex-col gap-2 rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-[color:var(--color-ink)]">
                          {t("curriculum.approvedSummaries")}
                        </h4>
                        <Badge variant="success">{t("catalog.freeFromPeers")}</Badge>
                      </div>
                      <ul className="flex flex-col gap-2">
                        {resource.approved_summaries.map((summary) => (
                          <li
                            key={summary.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] bg-[color:var(--color-surface)] p-3"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[color:var(--color-ink)]">
                                {summary.title}
                              </p>
                              {summary.short_summary ? (
                                <p className="line-clamp-2 text-xs leading-6 text-[color:var(--color-ink-soft)]">
                                  {summary.short_summary}
                                </p>
                              ) : null}
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSummaryId(summary.id)}
                            >
                              <BookOpen className="size-4" aria-hidden="true" />
                              {t("curriculum.readSummary")}
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-xs leading-6 text-[color:var(--color-ink-faint)]">
                      {t("curriculum.noApprovedSummaries")}
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <CatalogSummaryDialog
        summaryId={summaryId}
        onOpenChange={(open) => {
          if (!open) setSummaryId(null);
        }}
      />

      <CatalogResourceAttachDialog
        open={attachResource !== null}
        onOpenChange={(open) => {
          if (!open) setAttachResource(null);
        }}
        subjectId={data.id}
        resource={attachResource}
      />

      <UploadSourceDialog
        open={uploadResource !== null}
        onOpenChange={(open) => {
          if (!open) setUploadResource(null);
        }}
        catalogResourceId={uploadResource?.id}
        initialTitle={uploadResource ? resourceTitle(locale, uploadResource) : undefined}
        onUploaded={() => {
          setUploadResource(null);
          toast({ title: t("catalog.ownCopyUploaded"), variant: "success" });
        }}
      />
    </FadeIn>
  );
}
