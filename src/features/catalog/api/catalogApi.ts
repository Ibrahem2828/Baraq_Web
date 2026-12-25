import { apiClient } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type {
  CatalogAttachResponse,
  CatalogCurriculum,
  CatalogDismissResponse,
  CatalogResource,
  CatalogSubjectDetail,
  CatalogSummary,
  ProjectCatalogSuggestionResponse,
} from "@/types/domain";

export function getCurriculum() {
  return apiClient.get<CatalogCurriculum>(endpoints.catalog.curriculum);
}

export function getCatalogSubject(id: string | number) {
  return apiClient.get<CatalogSubjectDetail>(endpoints.catalog.subject(id));
}

export function getCatalogSummary(id: string | number) {
  return apiClient.get<CatalogSummary>(endpoints.catalog.summary(id));
}

export function getProjectCatalogSuggestion(publicId: string) {
  return apiClient.get<ProjectCatalogSuggestionResponse>(
    endpoints.projects.catalogSuggestion(publicId),
  );
}

export function attachCatalogResources(
  publicId: string,
  input: { subject_id: number; resource_ids: number[] },
) {
  return apiClient.post<CatalogAttachResponse>(endpoints.projects.catalogAttach(publicId), input);
}

export function dismissCatalogSuggestion(publicId: string, subjectId: number) {
  return apiClient.post<CatalogDismissResponse>(endpoints.projects.catalogDismiss(publicId), {
    subject_id: subjectId,
  });
}

/** Same-origin BFF URL for a hosted catalogue file (auth is added server-side). */
export function catalogResourceDownloadHref(id: string | number) {
  return `/api/bff/${endpoints.catalog.resourceDownload(id)
    .replace(/^\/+/, "")
    .replace(/\/+$/, "")}/`;
}

/** Fetches a hosted catalogue file through the BFF and saves it in the browser. */
export async function downloadCatalogResource(
  resource: Pick<CatalogResource, "id"> & { title_ar?: string; title_en?: string },
): Promise<void> {
  const response = await fetch(catalogResourceDownloadHref(resource.id), {
    credentials: "same-origin",
  });
  if (!response.ok) throw new Error("catalog_download_failed");
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = resource.title_en || resource.title_ar || `resource-${resource.id}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
