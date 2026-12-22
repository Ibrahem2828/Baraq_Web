/** Every list -> detail route in the app. */
export type DetailRoute =
  | "ai-jobs"
  | "library"
  | "library/collections"
  | "projects"
  | "quizzes"
  | "quizzes/attempts"
  | "recommendations"
  | "study-plans"
  | "summaries"
  | "support"
  | "transcriptions";

/**
 * The link to one record's page.
 *
 * Path URLs, e.g. `/quizzes/4`.
 */
export function detailHref(route: DetailRoute, id: string | number): string {
  return `/${route}/${id}`;
}
