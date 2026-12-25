import type { HealthReferenceDrugClass, HealthReferenceTerm } from "@/types/domain";

/**
 * Lower-cases, trims and folds Arabic spelling variants (diacritics, tatweel,
 * alef/ya/ta-marbuta forms) so differently spelled Arabic queries still match.
 */
export function normalizeQuery(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/gu, "")
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ى/gu, "ي")
    .replace(/ة/gu, "ه")
    .replace(/\s+/gu, " ")
    .trim();
}

function matches(haystack: string[], query: string): boolean {
  const needle = normalizeQuery(query);
  if (!needle) return true;
  return haystack.some((value) => normalizeQuery(value).includes(needle));
}

export function filterTerms(
  terms: readonly HealthReferenceTerm[],
  query: string,
): HealthReferenceTerm[] {
  return terms.filter((item) =>
    matches([item.term, item.term_ar, item.definition_ar, item.category], query),
  );
}

export function filterDrugClasses(
  classes: readonly HealthReferenceDrugClass[],
  query: string,
): HealthReferenceDrugClass[] {
  return classes.filter((item) =>
    matches([item.name, item.name_ar, item.mechanism_ar, item.adverse_ar, ...item.examples], query),
  );
}
