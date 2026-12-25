import { describe, expect, it } from "vitest";
import { localizedName, normalizeSearch, subjectName } from "@/features/catalog/names";

describe("catalog names", () => {
  it("picks the English name only when a translation exists and the locale is en", () => {
    expect(localizedName("ar", "الفيزيولوجيا", "Physiology")).toBe("الفيزيولوجيا");
    expect(localizedName("en", "الفيزيولوجيا", "Physiology")).toBe("Physiology");
    expect(localizedName("en", "الفيزيولوجيا", "")).toBe("الفيزيولوجيا");
    expect(subjectName("en", { name_ar: "التشريح", name_en: "" })).toBe("التشريح");
  });

  it("folds diacritics, alef variants, ya/alef-maqsura and teh marbuta for search", () => {
    expect(normalizeSearch("الفِيزيُولوجيا")).toBe(normalizeSearch("الفيزيولوجيا"));
    expect(normalizeSearch("أحياء")).toBe(normalizeSearch("احياء"));
    expect(normalizeSearch("إحصاء")).toBe(normalizeSearch("احصاء"));
    expect(normalizeSearch("أنسجة")).toBe(normalizeSearch("انسجه"));
    expect(normalizeSearch("  علم  الأمراض  ")).toBe("علم الامراض");
    expect(normalizeSearch("Physiology")).toBe("physiology");
  });
});
