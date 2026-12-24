"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Pencil, Trash2 } from "lucide-react";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { EditDetailsDialog } from "@/components/ui/EditDetailsDialog";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { Button } from "@/components/ui/Button";
import { useRouter } from "@/i18n/navigation";
import {
  useCollection,
  useUpdateCollection,
  useDeleteCollection,
} from "@/features/sources/hooks/useSources";
import { listCollectionSources } from "@/features/sources/api/sourcesApi";
import { Link } from "@/i18n/navigation";
import type { SourceStatus } from "@/types/domain";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { EmptyState } from "@/components/feedback/EmptyState";
import { detailHref } from "@/lib/routing/detail-href";

const STATUS_VARIANT: Record<SourceStatus, "neutral" | "info" | "success" | "destructive"> = {
  uploaded: "neutral",
  processing: "info",
  ready: "success",
  failed: "destructive",
};

export function CollectionDetailPage({ id }: { id: string }) {
  const t = useTranslations();
  const router = useRouter();
  const collection = useCollection(id);
  const updateCollection = useUpdateCollection(id);
  const deleteCollection = useDeleteCollection();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const sources = useQuery({
    queryKey: queryKeys.sources.collectionSources(id),
    queryFn: () => listCollectionSources(id),
    enabled: Boolean(id),
  });
  const sourceItems = sources.data ?? [];

  if (collection.isPending) return <LoadingState label={t("common.loading")} />;
  if (collection.isError || !collection.data) {
    return (
      <ErrorState
        title={t("errors.UNKNOWN")}
        retryLabel={t("common.retry")}
        onRetry={() => collection.refetch()}
      />
    );
  }

  const data = collection.data;

  return (
    <div>
      <PageHeader
        title={data.name}
        description={data.description ?? undefined}
        actions={
          <>
            <Badge variant={data.status === "active" ? "success" : "neutral"}>
              {data.status === "active"
                ? t("projects.status.active")
                : t("projects.status.archived")}
            </Badge>
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="size-4" aria-hidden="true" />
              {t("common.edit")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-[color:var(--color-destructive)]"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {t("common.delete")}
            </Button>
          </>
        }
      />

      <Card className="p-0">
        <div className="border-b border-[color:var(--color-border)] p-5">
          <h2 className="text-sm font-bold text-[color:var(--color-ink)]">
            {t("library.collection.sourcesCount", { count: sourceItems.length })}
          </h2>
        </div>

        {sources.isPending ? (
          <LoadingState label={t("common.loading")} />
        ) : sources.isError ? (
          <ErrorState
            title={t("errors.UNKNOWN")}
            retryLabel={t("common.retry")}
            onRetry={() => sources.refetch()}
            className="m-5"
          />
        ) : sourceItems.length === 0 ? (
          <EmptyState
            title={t("emptyStates.generic.title")}
            description={t("emptyStates.generic.description")}
            className="m-5"
          />
        ) : (
          <ul>
            {sourceItems.map((source) => (
              <li
                key={source.id}
                className="border-b border-[color:var(--color-border)] last:border-0"
              >
                <Link
                  href={detailHref("library", source.id)}
                  className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-[color:var(--color-bg-soft)]"
                >
                  <span className="text-sm font-medium text-[color:var(--color-ink)]">
                    {source.title}
                  </span>
                  <Badge variant={STATUS_VARIANT[source.status]}>
                    {t(`library.status.${source.status}`)}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <EditDetailsDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        heading={t("common.edit")}
        initialTitle={data.name}
        initialDescription={data.description}
        loading={updateCollection.isPending}
        onSubmit={(values) =>
          updateCollection.mutate(
            { name: values.title, description: values.description || null },
            { onSuccess: () => setEditOpen(false) },
          )
        }
      />
      <ConfirmationDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t("common.deleteConfirmTitle")}
        description={t("common.deleteConfirmDescription")}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        destructive
        loading={deleteCollection.isPending}
        onConfirm={() =>
          deleteCollection.mutate(id, {
            onSuccess: () => router.replace("/library"),
            onSettled: () => setDeleteOpen(false),
          })
        }
      />
    </div>
  );
}
