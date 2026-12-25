"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { createExam, deleteExam, listExams } from "../api/examsApi";

export function useExams(enabled = true) {
  return useQuery({
    queryKey: queryKeys.exams.list(),
    queryFn: listExams,
    enabled,
  });
}

export function useCreateExam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createExam,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.exams.all }),
  });
}

export function useDeleteExam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteExam,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.exams.all }),
  });
}
