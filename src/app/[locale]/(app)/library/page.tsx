"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  FileText,
  FolderOpen,
  FolderPlus,
  Headphones,
  Image as ImageIcon,
  Presentation,
  Upload,
  type LucideIcon,
} from "lucide-react";
import {
  useSources,
  useCollections,
  useCreateCollection,
} from "@/features/sources/hooks/useSources";
import { UploadSourceDialog } from "@/features/sources/components/UploadSourceDialog";
import { useApiErrorMessage } from "@/lib/api/useApiErrorMessage";
import type { SourceStatus, SourceType } from "@/types/domain";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Modal } from "@/components/ui/Modal";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { EmptyState } from "@/components/feedback/EmptyState";
import { StaggerIn, StaggerItem } from "@/components/motion/FadeIn";
import { ListHero } from "@/components/lists/ListHero";
import { FilterChips, type FilterOption } from "@/components/lists/FilterChips";
import { SpineCard } from "@/components/lists/SpineCard";
import { StatusDot } from "@/components/lists/MetaStat";
import { detailHref } from "@/lib/routing/detail-href";

type SourceFilter = "all" | SourceStatus;

const SOURCE_STATUSES: SourceStatus[] = ["ready", "processing", "uploaded", "failed"];

// The spine says where a source is in its life: ready to use, being read,
// waiting, or needing attention.
const STATUS_SPINE: Record<SourceStatus, string> = {
  uploaded: "var(--color-ink-faint)",
  processing: "var(--color-info)",
  ready: "var(--color-success)",
  failed: "var(--color-destructive)",
};

const TYPE_ICON: Record<SourceType, LucideIcon> = {
  pdf: FileText,
  text: FileText,
  document: FileText,
  image: ImageIcon,
  presentation: Presentation,
  audio: Headphones,
};

const collectionSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});
type CollectionFormValues = z.infer<typeof collectionSchema>;

export default function LibraryPage() {
  const t = useTranslations();
  const sources = useSources();
  const collections = useCollections();
  const createCollection = useCreateCollection();
  const errorMessage = useApiErrorMessage();

  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const collectionForm = useForm<CollectionFormValues>({ resolver: zodResolver(collectionSchema) });

  const onCreateCollection = collectionForm.handleSubmit((values) => {
    createCollection.mutate(
      { name: values.name, description: values.description || null },
      {
        onSuccess: () => {
          setCollectionOpen(false);
          collectionForm.reset();
        },
      },
    );
  });

  const sourceItems = sources.data?.items ?? [];
  const sourceCount = (status: SourceStatus) =>
    sourceItems.filter((source) => source.status === status).length;
  const sourceOptions: FilterOption<SourceFilter>[] = [
    { value: "all", label: t("lists.all"), count: sourceItems.length },
    ...SOURCE_STATUSES.filter((status) => sourceCount(status) > 0).map((status) => ({
      value: status,
      label: t(`library.status.${status}`),
      count: sourceCount(status),
    })),
  ];
  const visibleSources =
    sourceFilter === "all"
      ? sourceItems
      : sourceItems.filter((source) => source.status === sourceFilter);

  const sourcesContent = sources.isPending ? (
    <LoadingState label={t("common.loading")} />
  ) : sources.isError ? (
    <ErrorState
      title={t("errors.UNKNOWN")}
      retryLabel={t("common.retry")}
      onRetry={() => sources.refetch()}
    />
  ) : sourceItems.length === 0 ? (
    <EmptyState
      title={t("emptyStates.generic.title")}
      description={t("emptyStates.generic.description")}
    />
  ) : (
    <>
      <FilterChips
        label={t("lists.filterLabel")}
        value={sourceFilter}
        onChange={setSourceFilter}
        options={sourceOptions}
      />
      {visibleSources.length === 0 ? (
        <p className="py-10 text-center text-sm text-[color:var(--color-ink-soft)]">
          {t("lists.library.noMatch")}
        </p>
      ) : (
        <StaggerIn
          key={sourceFilter}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visibleSources.map((source, index) => {
            const TypeIcon = TYPE_ICON[source.source_type] ?? FileText;
            return (
              <StaggerItem key={source.id} className="h-full">
                <SpineCard
                  href={detailHref("library", source.id)}
                  accent={STATUS_SPINE[source.status]}
                  index={index}
                >
                  <div className="flex items-start gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[color:var(--color-bg-soft)] text-[color:var(--color-ink-soft)]">
                      <TypeIcon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <h2
                        dir="auto"
                        className="line-clamp-2 text-lg leading-snug font-bold text-[color:var(--color-ink)]"
                      >
                        {source.title}
                      </h2>
                      <p className="text-sm text-[color:var(--color-ink-soft)]">
                        {t(`lists.library.type.${source.source_type}`)}
                      </p>
                    </div>
                  </div>
                  {source.description ? (
                    <p
                      dir="auto"
                      className="line-clamp-2 text-sm text-[color:var(--color-ink-soft)]"
                    >
                      {source.description}
                    </p>
                  ) : null}
                  <div className="mt-auto pt-2">
                    <StatusDot color={STATUS_SPINE[source.status]}>
                      {t(`library.status.${source.status}`)}
                    </StatusDot>
                  </div>
                </SpineCard>
              </StaggerItem>
            );
          })}
        </StaggerIn>
      )}
    </>
  );

  const collectionsContent = collections.isPending ? (
    <LoadingState label={t("common.loading")} />
  ) : collections.isError ? (
    <ErrorState
      title={t("errors.UNKNOWN")}
      retryLabel={t("common.retry")}
      onRetry={() => collections.refetch()}
    />
  ) : collections.data.items.length === 0 ? (
    <EmptyState
      title={t("emptyStates.generic.title")}
      description={t("emptyStates.generic.description")}
    />
  ) : (
    <StaggerIn className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {collections.data.items.map((collection, index) => {
        const active = collection.status === "active";
        return (
          <StaggerItem key={collection.id} className="h-full">
            <SpineCard
              href={detailHref("library/collections", collection.id)}
              accent={active ? "var(--color-ink)" : "var(--color-ink-faint)"}
              index={index}
            >
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[color:var(--color-bg-soft)] text-[color:var(--color-ink-soft)]">
                  <FolderOpen className="size-5" aria-hidden="true" />
                </span>
                <h2
                  dir="auto"
                  className="line-clamp-2 min-w-0 flex-1 text-lg leading-snug font-bold text-[color:var(--color-ink)]"
                >
                  {collection.name}
                </h2>
              </div>
              {collection.description ? (
                <p dir="auto" className="line-clamp-2 text-sm text-[color:var(--color-ink-soft)]">
                  {collection.description}
                </p>
              ) : null}
              <div className="mt-auto pt-2">
                <StatusDot color={active ? "var(--color-success)" : "var(--color-ink-faint)"}>
                  {active ? t("projects.status.active") : t("projects.status.archived")}
                </StatusDot>
              </div>
            </SpineCard>
          </StaggerItem>
        );
      })}
    </StaggerIn>
  );

  return (
    <div>
      <ListHero
        title={t("library.title")}
        summary={
          sources.data &&
          collections.data &&
          sources.data.items.length + collections.data.items.length > 0
            ? t("lists.library.summary", {
                sources: sources.data.items.length,
                folders: collections.data.items.length,
                ready: sources.data.items.filter((source) => source.status === "ready").length,
              })
            : t("library.subtitle")
        }
        accent="var(--color-ink)"
        actions={
          <>
            <Button variant="outline" onClick={() => setCollectionOpen(true)}>
              <FolderPlus className="size-4" aria-hidden="true" />
              {t("library.newCollection")}
            </Button>
            <Button onClick={() => setUploadOpen(true)}>
              <Upload className="size-4" aria-hidden="true" />
              {t("library.uploadAction")}
            </Button>
          </>
        }
      />

      <Tabs
        items={[
          { value: "sources", label: t("library.tabs.sources"), content: sourcesContent },
          {
            value: "collections",
            label: t("library.tabs.collections"),
            content: collectionsContent,
          },
        ]}
      />

      <UploadSourceDialog open={uploadOpen} onOpenChange={setUploadOpen} />

      <Modal
        open={collectionOpen}
        onOpenChange={(open) => {
          setCollectionOpen(open);
          if (!open) collectionForm.reset();
        }}
        title={t("library.collection.createTitle")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setCollectionOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={onCreateCollection} loading={createCollection.isPending}>
              {t("common.confirm")}
            </Button>
          </>
        }
      >
        <form onSubmit={onCreateCollection} noValidate className="flex flex-col gap-4">
          <Input
            label={t("library.collection.nameField")}
            error={collectionForm.formState.errors.name ? t("common.requiredField") : undefined}
            {...collectionForm.register("name")}
          />
          <Textarea
            label={t("library.upload.description")}
            {...collectionForm.register("description")}
          />
          {createCollection.isError ? (
            <p role="alert" className="text-xs text-[color:var(--color-destructive)]">
              {errorMessage(createCollection.error)}
            </p>
          ) : null}
        </form>
      </Modal>
    </div>
  );
}
