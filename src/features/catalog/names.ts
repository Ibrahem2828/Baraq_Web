import type { CatalogResource, CatalogSubjectBrief } from "@/types/domain";

export function localizedName(
  locale: string,
  nameAr: string,
  nameEn?: string | null,
): string {
  return locale === "en" && nameEn ? nameEn : nameAr;
}

export function subjectName(locale: string, subject: Pick<CatalogSubjectBrief, "name_ar" | "name_en">) {
  return localizedName(locale, subject.name_ar, subject.name_en);
}

export function resourceTitle(
  locale: string,
  resource: Pick<CatalogResource, "title_ar" | "title_en">,
) {
  return localizedName(locale, resource.title_ar, resource.title_en);
}

/** Folds Arabic diacritics and letter variants so search tolerates how students type. */
export function normalizeSearch(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
