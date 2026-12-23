import { apiClient, requestPaginated } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import type { AIJob, AIJobCharacter, AIJobTaskType } from "@/types/domain";

export interface CreateAIJobInput {
  task_type: AIJobTaskType;
  /** One source. Mutually exclusive with `collection` and `source_ids`. */
  source?: number;
  /** One saved folder. Mutually exclusive with `source` and `source_ids`. */
  collection?: number;
  /**
   * An explicit multi-source selection, recorded on the job itself.
   *
   * Every id is authorized server-side. This replaced a workaround that
   * bulk-reassigned the chosen sources into a collection, permanently
   * reorganising the learner's library to describe one temporary request.
   */
  source_ids?: number[];
  subject?: number;
  project?: string;
  input?: Record<string, unknown>;
  parameters?: Record<string, unknown>;
  force?: boolean;
}

export interface AIJobCapabilities {
  service_enabled: boolean;
  characters: AIJobCharacter[];
  task_types: AIJobTaskType[];
  phase_one: AIJobCharacter[];
  phase_two: AIJobCharacter[];
}

export function getAIJobCapabilities() {
  return apiClient.get<AIJobCapabilities>(endpoints.ai.capabilities);
}

export function listAIJobs(filters: { status?: string; character?: string } = {}) {
  return requestPaginated<AIJob>(endpoints.ai.jobs, { params: filters });
}

export function createAIJob(input: CreateAIJobInput) {
  return apiClient.post<AIJob>(endpoints.ai.jobs, input);
}

export function getAIJob(publicId: string) {
  return apiClient.get<AIJob>(endpoints.ai.job(publicId));
}

export function refreshAIJob(publicId: string) {
  return apiClient.post<AIJob>(endpoints.ai.jobRefresh(publicId));
}

export function cancelAIJob(publicId: string) {
  return apiClient.post<AIJob>(endpoints.ai.jobCancel(publicId));
}

/** Feedback types shared with the backend model and the mobile app. */
export type AIJobFeedbackType =
  | "general"
  | "incorrect"
  | "not_grounded"
  | "unclear"
  | "too_easy"
  | "too_hard"
  | "too_long"
  | "too_short"
  | "other";

/** A specific problem code a low rating can carry (reason_codes entries). */
export type AIJobFeedbackReason = Exclude<AIJobFeedbackType, "general">;

export interface AIJobFeedbackInput {
  rating: number;
  is_helpful?: boolean | null;
  feedback_type?: AIJobFeedbackType;
  reason_codes?: AIJobFeedbackReason[];
  comment?: string;
  training_consent?: boolean;
}

/** The caller's own rating for one job (POST/GET /ai/jobs/{public_id}/feedback/). */
export interface AIJobFeedbackRecord {
  id: number;
  rating: number;
  is_helpful: boolean | null;
  feedback_type: AIJobFeedbackType;
  reason_codes: string[];
  comment: string;
  created_at: string;
  updated_at: string;
}

export function submitAIJobFeedback(publicId: string, input: AIJobFeedbackInput) {
  return apiClient.post<AIJobFeedbackRecord>(endpoints.ai.jobFeedback(publicId), input);
}

/**
 * The caller's own rating for a job, or null when they have not rated it yet
 * (the API answers 404 in that case). Any other failure is a real error.
 */
export async function getAIJobFeedback(publicId: string): Promise<AIJobFeedbackRecord | null> {
  try {
    return await apiClient.get<AIJobFeedbackRecord>(endpoints.ai.jobFeedback(publicId));
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.code === "NOT_FOUND")) return null;
    throw error;
  }
}
