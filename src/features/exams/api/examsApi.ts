import { apiClient, requestPaginated } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { Exam, ExamInput } from "@/types/domain";

export function listExams() {
  return requestPaginated<Exam>(endpoints.students.exams);
}

export function createExam(input: ExamInput) {
  return apiClient.post<Exam>(endpoints.students.exams, input);
}

export function deleteExam(id: number) {
  return apiClient.delete<void>(endpoints.students.exam(id));
}
