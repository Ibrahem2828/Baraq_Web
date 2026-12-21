import type { Subject } from "./core";
import type { DifficultyLevel, GenerationType } from "./study-plans";

export type QuizStatus = "draft" | "published" | "archived";
export type QuizType = "practice" | "exam" | "quick";
export type QuestionType = "mcq" | "true_false" | "short_answer";
export type AttemptStatus = "in_progress" | "submitted" | "abandoned";

export interface QuizChoice {
  id: number;
  text: string;
  order: number;
  /** Only present once an attempt is submitted (`ChoiceResult`) — draft/in-progress reads omit it. */
  is_correct?: boolean;
}

export interface QuizQuestion {
  id: number;
  text: string;
  question_type: QuestionType;
  difficulty_level: DifficultyLevel;
  /** Only present in a submitted attempt's result, never on the plain question. */
  explanation?: string;
  order: number;
  points: number;
  choices: QuizChoice[];
}

/**
 * The `quiz` object nested inside `QuizAttemptDetail` (`QuizAttemptDetailQuizSerializer`
 * on the backend) — a distinct, narrower shape than the standalone `Quiz` read type:
 * it always includes `questions` but omits `project`/`attempts_count`/`last_attempt`/
 * `ai_request_id`/`created_at`/`updated_at`.
 */
export interface QuizAttemptQuizSummary {
  id: number;
  title: string;
  description: string | null;
  topic: string | null;
  difficulty_level: DifficultyLevel;
  quiz_type: QuizType;
  generation_type: GenerationType;
  status: QuizStatus;
  questions_count: number;
  time_limit_minutes: number | null;
  subject: Subject;
  questions: QuizQuestion[];
}

/** A previous attempt's headline result, embedded on `Quiz.last_attempt`. */
export interface QuizAttemptMini {
  id: number;
  status: AttemptStatus;
  started_at: string;
  submitted_at: string | null;
  score?: string;
  max_score?: string;
  percentage?: string;
}

export interface Quiz {
  id: number;
  title: string;
  description: string | null;
  topic: string | null;
  subject: Subject;
  project: string | null;
  status: QuizStatus;
  quiz_type: QuizType;
  difficulty_level: DifficultyLevel;
  generation_type: GenerationType;
  questions_count: number;
  time_limit_minutes: number | null;
  questions?: QuizQuestion[];
  attempts_count?: number;
  last_attempt?: QuizAttemptMini | null;
  ai_request_id?: string;
  created_at: string;
  updated_at: string;
}

export interface QuizAttempt {
  id: number;
  /** List/detail responses nest a slim quiz summary here, not a bare id. */
  quiz: Pick<Quiz, "id" | "title" | "subject"> | number;
  status: AttemptStatus;
  started_at: string;
  submitted_at: string | null;
  /** Decimal fields, serialized as strings by DRF. */
  score?: string;
  max_score?: string;
  percentage?: string;
  correct_answers_count?: number;
  wrong_answers_count?: number;
  unanswered_count?: number;
  duration_seconds?: number | null;
}

/** A graded choice, as returned inside a submitted attempt's result (`ChoiceResult`). */
export interface GradedChoice {
  id: number;
  text: string;
  is_correct: boolean;
  order: number;
}

/** One graded question within `QuizResult.answers` (`QuestionResult`). */
export interface GradedQuestion {
  question_id: number;
  text: string;
  question_type: QuestionType;
  difficulty_level: DifficultyLevel;
  order: number;
  points: number;
  choices: GradedChoice[];
  correct_choice: GradedChoice | null;
  selected_choice: GradedChoice | null;
  text_answer: string;
  is_correct: boolean;
  explanation: string;
  /** Decimal, serialized as a string. */
  points_awarded: string;
}

/**
 * Response of both `POST /quiz-attempts/{id}/submit/` and
 * `GET /quiz-attempts/{id}/result/` (`QuizResult` — identical shape,
 * idempotently re-fetchable). Phase 1 had invented a different, incorrect
 * shape here (`correct_count`/`wrong_count`/`score` instead of the real
 * `correct_answers_count`/`wrong_answers_count`/`percentage`).
 */
export interface QuizResult {
  attempt: QuizAttempt;
  quiz: Quiz;
  answers: GradedQuestion[];
  correct_answers_count: number;
  wrong_answers_count: number;
  unanswered_count: number;
  /** Decimal, serialized as a string (e.g. `"80.00"`). */
  percentage: string;
  recommendations: string[];
}
