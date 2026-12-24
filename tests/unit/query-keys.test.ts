import { describe, expect, it } from "vitest";
import { queryKeys } from "@/lib/query/keys";

/**
 * Regression coverage for a real Phase 2.5 bug: a mutation's `onSuccess`
 * writes the cache using a numeric `id` straight off the JSON response,
 * while the page reading that same entity subscribes using the route
 * param — always a string. Before the `idKey()` normalization in
 * `lib/query/keys.ts`, `detail(1)` and `detail("1")` produced different
 * array keys (React Query compares by deep equality), so the mutation's
 * cache write silently missed the query the page actually held — the
 * recommendation "mark as read" button never disappeared after a real,
 * successful mutation. Every detail-style key factory must produce an
 * identical key regardless of whether it's called with a number or a
 * string.
 */
describe("queryKeys id normalization", () => {
  it("produces identical keys for a numeric id and its string form", () => {
    expect(queryKeys.results.recommendation(1)).toEqual(queryKeys.results.recommendation("1"));
    expect(queryKeys.studyPlans.detail(42)).toEqual(queryKeys.studyPlans.detail("42"));
    expect(queryKeys.quizzes.detail(7)).toEqual(queryKeys.quizzes.detail("7"));
    expect(queryKeys.sources.detail(3)).toEqual(queryKeys.sources.detail("3"));
    expect(queryKeys.support.ticket(9)).toEqual(queryKeys.support.ticket("9"));
  });

  it("keeps distinct ids apart", () => {
    expect(queryKeys.results.recommendation(1)).not.toEqual(queryKeys.results.recommendation(2));
  });
});

/**
 * The registry is the single source of truth for cache keys. These assertions
 * pin the exact array values of the factories that replaced inline literals so
 * a refactor cannot silently move a cache entry.
 */
describe("queryKeys registry shapes", () => {
  it("keeps session, membership and invitation keys exact", () => {
    expect(queryKeys.auth.session()).toEqual(["auth", "session"]);
    expect(queryKeys.memberships.list()).toEqual(["memberships", "list"]);
    expect(queryKeys.join.linkPreview()).toEqual(["join", "linkPreview"]);
  });

  it("keeps filtered list keys under their invalidation prefix", () => {
    const filters = { unread: true };
    expect(queryKeys.notifications.lists()).toEqual(["notifications", "list"]);
    expect(queryKeys.notifications.list(filters).slice(0, 2)).toEqual(
      queryKeys.notifications.lists(),
    );
    expect(queryKeys.support.lists()).toEqual(["supportTickets", "list"]);
    expect(queryKeys.support.tickets(filters).slice(0, 2)).toEqual(queryKeys.support.lists());
    expect(queryKeys.results.recommendationLists()).toEqual(["recommendations", "list"]);
    expect(queryKeys.results.recommendations(filters).slice(0, 2)).toEqual(
      queryKeys.results.recommendationLists(),
    );
  });

  it("keeps the positional result-rating key (numeric or undefined id, not stringified)", () => {
    expect(queryKeys.aiJobs.resultRating("khota", "study_plan", 11)).toEqual([
      "aiJobs",
      "result-rating",
      "khota",
      "study_plan",
      11,
    ]);
    expect(queryKeys.aiJobs.resultRating("kholasa", "summary", undefined)).toEqual([
      "aiJobs",
      "result-rating",
      "kholasa",
      "summary",
      undefined,
    ]);
  });

  it("keeps the composed quiz attempt-result key identical to attempt + result", () => {
    expect(queryKeys.quizzes.attemptResult(5)).toEqual(["quizAttempts", "detail", "5", "result"]);
    expect(queryKeys.quizzes.attemptResult("5")).toEqual(queryKeys.quizzes.attemptResult(5));
    expect(queryKeys.quizzes.attemptResult(5)).toEqual([...queryKeys.quizzes.attempt(5), "result"]);
  });

  it("keeps the collection-sources key normalized by id", () => {
    expect(queryKeys.sources.collectionSources(9)).toEqual(["sourceCollections", "sources", "9"]);
    expect(queryKeys.sources.collectionSources("9")).toEqual(
      queryKeys.sources.collectionSources(9),
    );
  });
});
