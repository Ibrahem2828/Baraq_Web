"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import {
  attachCatalogResources,
  dismissCatalogSuggestion,
  getCatalogSubject,
  getCatalogSummary,
  getCurriculum,
  getProjectCatalogSuggestion,
} from "../api/catalogApi";

export function useCurriculum(enabled = true) {
  return useQuery({
    queryKey: queryKeys.catalog.curriculum(),
    queryFn: getCurriculum,
    enabled,
    retry: false,
  });
}

export function useCatalogSubject(id: string | number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.catalog.subject(id),
    queryFn: () => getCatalogSubject(id),
    enabled: enabled && Boolean(id),
    retry: false,
  });
}

export function useCatalogSummary(id: string | number | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.catalog.summary(id ?? "none"),
    queryFn: () => getCatalogSummary(id as string | number),
    enabled: enabled && id !== null,
    retry: false,
  });
}

export function useProjectCatalogSuggestion(publicId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.projects.catalogSuggestion(publicId),
    queryFn: () => getProjectCatalogSuggestion(publicId),
    enabled: enabled && Boolean(publicId),
    retry: false,
  });
}

export function useAttachCatalogResources(publicId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { subject_id: number; resource_ids: number[] }) =>
      attachCatalogResources(publicId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sources.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.catalogSuggestion(publicId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.detail(publicId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
    },
  });
}

export function useDismissCatalogSuggestion(publicId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (subjectId: number) => dismissCatalogSuggestion(publicId, subjectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.catalogSuggestion(publicId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.detail(publicId) });
    },
  });
}
