import { apiClient } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { HealthFaculty, HealthReference } from "@/types/domain";

export function getHealthReference(faculty: HealthFaculty) {
  return apiClient.get<HealthReference>(endpoints.students.healthReference, {
    params: { faculty },
  });
}
