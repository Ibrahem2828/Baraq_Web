import type { Subject } from "./core";

export type StudyPlanStatus = "draft" | "active" | "completed" | "cancelled";
export type DifficultyLevel = "easy" | "medium" | "hard";
export type GenerationType = "manual" | "ai";
export type StudyTaskStatus = "pending" | "in_progress" | "completed" | "skipped";
export type TaskPriority = "low" | "medium" | "high";

export interface StudyTask {
  id: number;
  title: string;
  description: string | null;
  task_date: string;
  estimated_minutes: number;
  priority: TaskPriority;
  status: StudyTaskStatus;
  order: number;
  completed_at: string | null;
}

/** A minimal plan reference, as embedded on each task from `today/` and `week/`. */
export interface StudyPlanMini {
  id: number;
  title: string;
  status: StudyPlanStatus;
  subject: Subject;
}

/**
 * The `today/` and `week/` endpoints return tasks with an embedded `plan`
 * (unlike a plan's own nested `tasks[]`, which omit it — the plan is already
 * the parent there). Same fields as `StudyTask` otherwise.
 */
export interface TodayTask extends StudyTask {
  plan: StudyPlanMini;
}

export interface StudyPlan {
  id: number;
  title: string;
  description: string | null;
  project: string | null;
  subject: Subject;
  start_date: string;
  end_date: string;
  status: StudyPlanStatus;
  difficulty_level: DifficultyLevel;
  generation_type: GenerationType;
  daily_study_minutes: number;
  goal: string | null;
  /** Decimal, serialized as a string by DRF (e.g. `"42.50"`) — parse with `Number(...)` before use. */
  completion_percentage: string;
  total_tasks: number;
  completed_tasks: number;
  tasks?: StudyTask[];
  ai_request_id?: string;
  created_at: string;
  updated_at: string;
}
