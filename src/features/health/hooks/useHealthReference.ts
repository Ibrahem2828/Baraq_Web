"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import type { HealthFaculty } from "@/types/domain";
import { getHealthReference } from "../api/healthReferenceApi";

export function useHealthReference(faculty: HealthFaculty | undefined) {
  return useQuery({
    queryKey: queryKeys.healthReference.byFaculty(faculty ?? ""),
    queryFn: () => getHealthReference(faculty as HealthFaculty),
    enabled: Boolean(faculty),
    staleTime: 60 * 60 * 1000,
  });
}
