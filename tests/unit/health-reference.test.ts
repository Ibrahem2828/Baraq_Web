import { describe, expect, it } from "vitest";
import { filterDrugClasses, filterTerms, normalizeQuery } from "@/features/health/reference";

const terms = [
  {
    term: "Hypertension",
    term_ar: "ارتفاع ضغط الدم",
    definition_ar: "ضغط دم شرياني مرتفع بشكل مزمن",
    category: "Cardiology",
  },
  {
    term: "Myocardial infarction",
    term_ar: "احتشاء عضلة القلب",
    definition_ar: "نخر في عضلة القلب نتيجة انسداد شريان إكليلي",
    category: "Cardiology",
  },
  {
    term: "Anemia",
    term_ar: "فقر الدم",
    definition_ar: "نقص الهيموغلوبين",
    category: "Hematology",
  },
];

const drugs = [
  {
    name: "Beta blockers",
    name_ar: "حاصرات بيتا",
    examples: ["Propranolol", "Atenolol"],
    mechanism_ar: "تثبط مستقبلات بيتا الأدرينالية",
    adverse_ar: "بطء القلب وتعب",
  },
  {
    name: "Statins",
    name_ar: "الستاتينات",
    examples: ["Atorvastatin"],
    mechanism_ar: "تثبط إنزيم HMG-CoA reductase",
    adverse_ar: "ألم عضلي",
  },
];

describe("normalizeQuery", () => {
  it("lower-cases, trims and folds Arabic spelling variants", () => {
    expect(normalizeQuery("  HyperTension ")).toBe("hypertension");
    expect(normalizeQuery("إحتشاء")).toBe(normalizeQuery("احتشاء"));
    expect(normalizeQuery("مَرْكَز")).toBe("مركز");
    expect(normalizeQuery("ضغط   الدم")).toBe("ضغط الدم");
  });
});

describe("filterTerms", () => {
  it("returns everything for an empty or blank query", () => {
    expect(filterTerms(terms, "")).toHaveLength(3);
    expect(filterTerms(terms, "   ")).toHaveLength(3);
  });
  it("matches the English term case-insensitively", () => {
    expect(filterTerms(terms, "HYPERT").map((x) => x.term)).toEqual(["Hypertension"]);
  });
  it("matches the Arabic name, definition and category", () => {
    expect(filterTerms(terms, "فقر").map((x) => x.term)).toEqual(["Anemia"]);
    expect(filterTerms(terms, "إكليلي").map((x) => x.term)).toEqual(["Myocardial infarction"]);
    expect(filterTerms(terms, "cardio")).toHaveLength(2);
  });
  it("returns nothing when nothing matches", () => {
    expect(filterTerms(terms, "zzz")).toEqual([]);
  });
});

describe("filterDrugClasses", () => {
  it("matches class names, Arabic names and example drugs", () => {
    expect(filterDrugClasses(drugs, "propranolol").map((x) => x.name)).toEqual(["Beta blockers"]);
    expect(filterDrugClasses(drugs, "الستاتين").map((x) => x.name)).toEqual(["Statins"]);
    expect(filterDrugClasses(drugs, "hmg").map((x) => x.name)).toEqual(["Statins"]);
  });
  it("returns all for an empty query and none for no match", () => {
    expect(filterDrugClasses(drugs, "")).toHaveLength(2);
    expect(filterDrugClasses(drugs, "nope")).toEqual([]);
  });
});
