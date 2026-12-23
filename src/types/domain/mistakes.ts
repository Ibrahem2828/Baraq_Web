export type MistakeCategory = "not_understood" | "forgot" | "rushed" | "other";
export type MistakeStatus = "active" | "mastered";
/** The four review outcomes the backend's Leitner ladder understands. */
export type ReviewResult = "again" | "hard" | "good" | "easy";

export interface MistakeEntry {
  id: number;
  subject: number | null;
  subject_name: string | null;
  topic: string;
  question_text: string;
  student_answer_text: string;
  correct_answer_text: string;
  explanation: string;
  category: MistakeCategory;
  status: MistakeStatus;
  /** 0-based Leitner box; see `REVIEW_INTERVALS_DAYS`. */
  box: number;
  next_review_at: string;
  review_count: number;
  last_reviewed_at: string | null;
  mastered_at: string | null;
  created_at: string;
}

export interface MistakeInput {
  subject?: number;
  topic?: string;
  question_text: string;
  student_answer_text?: string;
  correct_answer_text?: string;
  explanation?: string;
  category?: MistakeCategory;
}

export interface MistakeFilters {
  status?: MistakeStatus;
  subject?: number;
  category?: MistakeCategory;
}

/** A flashcard that is due; `card` is the summary's own `{front, back}` JSON. */
export interface DueFlashcard {
  summary: number;
  summary_title: string;
  flashcard_index: number;
  card: { front?: string; back?: string };
  next_review_at: string | null;
}

export type ReviewQueueItem =
  | { kind: "mistake"; mistake: MistakeEntry; flashcard: null }
  | { kind: "flashcard"; mistake: null; flashcard: DueFlashcard };

export interface FlashcardReviewState {
  summary: number;
  flashcard_index: number;
  box: number;
  next_review_at: string;
  review_count: number;
}
