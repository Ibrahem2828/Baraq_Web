import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  APP_ROUTES,
  NAV_ROUTES,
  PUBLIC_ROUTE_SEGMENTS,
  activeNavRoute,
  isNavActivePath,
  matchLocalizedRoute,
  matchRoute,
  normalizePathname,
  resolveRouteMetadata,
  stripLocalePrefix,
  type RouteNav,
} from "@/config/routes";
import { NAV_ITEMS, PRIMARY_NAV_ITEMS } from "@/components/layout/nav-items";
import { isNavActive } from "@/lib/routing/nav-active";
import { PATHNAME_HEADER, withPathnameHeader } from "@/lib/routing/pathname-header";
import { resolveAuthRedirectTarget } from "@/lib/auth/resolve-auth-redirect";
import arMessages from "@/messages/ar.json";
import enMessages from "@/messages/en.json";

type Tree = { [key: string]: string | Tree };

function lookup(messages: unknown, dottedKey: string): unknown {
  return dottedKey
    .split(".")
    .reduce<unknown>(
      (node, part) => (node && typeof node === "object" ? (node as Tree)[part] : undefined),
      messages,
    );
}

function translatorFor(messages: unknown) {
  return (key: string): string => {
    const value = lookup(messages, key);
    if (typeof value !== "string") throw new Error(`Missing message: ${key}`);
    return value;
  };
}

const LOCALES = ["ar", "en"] as const;
const FALLBACK = {
  appName: "برّاق",
  fallbackTitle: "برّاق",
  fallbackDescription: "وصف افتراضي",
};

describe("route registry integrity", () => {
  it("has unique ids and unique, normalized paths", () => {
    const ids = APP_ROUTES.map((route) => route.id);
    const paths = APP_ROUTES.map((route) => route.path);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(paths).size).toBe(paths.length);
    for (const route of APP_ROUTES) {
      expect(route.path.startsWith("/"), route.id).toBe(true);
      expect(route.path, route.id).toBe(normalizePathname(route.path));
      expect(route.path.endsWith("/") && route.path !== "/", route.id).toBe(false);
    }
  });

  it("registers exactly the pages that exist under src/app/[locale]", () => {
    const localeDir = path.resolve(process.cwd(), "src", "app", "[locale]");
    const found: string[] = [];

    function walk(dir: string, segments: string[]) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const hasPage = entries.some(
        (entry) =>
          entry.isFile() && (entry.name === "page.tsx" || entry.name === "page.web.tsx"),
      );
      if (hasPage) found.push(segments.length > 0 ? `/${segments.join("/")}` : "/");
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        // The [...rest] catch-all is the not-found handler, not a page.
        if (entry.name === "[...rest]") continue;
        // Route groups organise files but do not appear in the URL.
        const isGroup = /^\(.+\)$/.test(entry.name);
        walk(path.join(dir, entry.name), isGroup ? segments : [...segments, entry.name]);
      }
    }

    walk(localeDir, []);
    expect(found.sort()).toEqual(APP_ROUTES.map((route) => route.path).sort());
    // Routes brought in by the health/exams/reference + mistakes merge.
    for (const expected of [
      "/exams",
      "/reference",
      "/mistakes",
      "/mistakes/review",
      "/characters/khota/today",
      "/characters/khota/week",
    ]) {
      expect(found, expected).toContain(expected);
    }
  });

  it("keeps error and not-found boundaries for every route group", () => {
    const appDir = path.resolve(process.cwd(), "src", "app");
    for (const relative of [
      "global-error.tsx",
      "[locale]/error.tsx",
      "[locale]/not-found.tsx",
      "[locale]/loading.tsx",
      "[locale]/[...rest]/page.tsx",
      "[locale]/(app)/error.tsx",
      "[locale]/(app)/loading.tsx",
      "[locale]/(auth)/error.tsx",
    ]) {
      expect(fs.existsSync(path.join(appDir, relative)), relative).toBe(true);
    }
  });

  it("resolves every title and description key in both locales", () => {
    for (const route of APP_ROUTES) {
      for (const [locale, messages] of [
        ["ar", arMessages],
        ["en", enMessages],
      ] as const) {
        for (const key of [route.titleKey, route.descriptionKey]) {
          const value = lookup(messages, key);
          expect(typeof value, `${route.id} → ${key} (${locale})`).toBe("string");
          expect((value as string).length, `${route.id} → ${key} (${locale})`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("classifies public, protected and onboarding routes", () => {
    const publicRoutes = APP_ROUTES.filter((route) => route.access === "public");
    expect(publicRoutes.map((route) => route.path).sort()).toEqual(
      ["/forgot-password", "/login", "/register", "/reset-password", "/verify-email"].sort(),
    );
    expect([...PUBLIC_ROUTE_SEGMENTS].sort()).toEqual(
      ["forgot-password", "login", "register", "reset-password", "verify-email"].sort(),
    );
    expect(APP_ROUTES.filter((route) => route.access === "onboarding").map((route) => route.path)).toEqual([
      "/onboarding/welcome",
      "/onboarding/profile-setup",
      "/onboarding/subjects",
    ]);
    for (const route of APP_ROUTES) {
      if (route.access === "public") continue;
      expect(PUBLIC_ROUTE_SEGMENTS.has(route.path.split("/")[1]), route.id).toBe(false);
    }
  });

  it("drives the proxy's auth decision: public routes stay open, the rest redirect when signed out", () => {
    for (const route of APP_ROUTES) {
      const locale = "ar";
      const fullPath = route.path === "/" ? `/${locale}` : `/${locale}${route.path}`;
      const firstSegment = route.path === "/" ? undefined : route.path.split("/")[1];
      const target = resolveAuthRedirectTarget(fullPath, locale, firstSegment, false);
      if (route.access === "public") {
        expect(target, route.id).toBeNull();
      } else if (!route.path.includes("[")) {
        expect(target, route.id).toBe(`/${locale}/login?next=${encodeURIComponent(fullPath)}`);
      }
    }
  });
});

describe("navigation registry reuse", () => {
  it("maps every nav item to exactly one registered route with matching metadata", () => {
    expect(NAV_ITEMS.length).toBe(NAV_ROUTES.length);
    for (const item of NAV_ITEMS) {
      const matches = APP_ROUTES.filter((route) => route.path === item.href);
      expect(matches, item.href).toHaveLength(1);
      const [route] = matches;
      const nav: RouteNav | undefined = "nav" in route ? route.nav : undefined;
      expect(nav, item.href).toBeDefined();
      expect(nav?.labelKey).toBe(item.labelKey);
      expect(nav?.icon).toBe(item.icon);
      expect(Boolean(item.primary)).toBe(nav?.group === "primary");
      expect(Boolean(item.facultyOnly)).toBe(Boolean(nav?.facultyOnly));
    }
  });

  it("keeps the five primary mobile tabs and the nav label keys", () => {
    expect(PRIMARY_NAV_ITEMS.map((item) => item.href)).toEqual([
      "/",
      "/library",
      "/study-plans",
      "/quizzes",
      "/settings",
    ]);
    expect(NAV_ITEMS.map((item) => item.href)).toEqual([
      "/",
      "/library",
      "/study-plans",
      "/quizzes",
      "/settings",
      "/mistakes",
      "/exams",
      "/reference",
      "/curriculum",
      "/projects",
      "/recommendations",
      "/summaries",
      "/transcriptions",
      "/notifications",
      "/subscription",
      "/join",
      "/support",
    ]);
    for (const [locale, messages] of [
      ["ar", arMessages],
      ["en", enMessages],
    ] as const) {
      for (const item of NAV_ITEMS) {
        const label = lookup(messages, item.labelKey);
        expect(typeof label, `${item.labelKey} (${locale})`).toBe("string");
        expect((label as string).length).toBeGreaterThan(0);
      }
    }
  });

  it("marks the faculty-only entries (reference and curriculum) as conditional", () => {
    expect(NAV_ITEMS.filter((item) => item.facultyOnly).map((item) => item.href)).toEqual([
      "/reference",
      "/curriculum",
    ]);
  });

  it("active matching highlights the matching nav route, including nested pages", () => {
    expect(isNavActive("/quizzes", "/quizzes")).toBe(true);
    expect(isNavActive("/quizzes/attempts/9", "/quizzes")).toBe(true);
    expect(isNavActive("/mistakes/review", "/mistakes")).toBe(true);
    expect(isNavActive("/settings/profile", "/settings")).toBe(true);
    expect(isNavActive("/library/collections/3", "/library")).toBe(true);
    expect(isNavActive("/exams", "/")).toBe(false);
    expect(activeNavRoute("/mistakes/review")?.id).toBe("mistakes");
    expect(activeNavRoute("/quizzes/attempts/4")?.id).toBe("quizzes");
    expect(activeNavRoute("/library/collections/2")?.id).toBe("library");
    expect(activeNavRoute("/")?.id).toBe("home");
    expect(activeNavRoute("/onboarding/welcome")).toBeUndefined();
    expect(activeNavRoute("/unknown")).toBeUndefined();
    expect(isNavActivePath("/quizzes", "/quizzes")).toBe(true);
  });
});

describe("route matching", () => {
  it("matches static and root routes", () => {
    expect(matchRoute("/")?.id).toBe("home");
    expect(matchRoute("/exams")?.id).toBe("exams");
    expect(matchRoute("/reference")?.id).toBe("reference");
    expect(matchRoute("/mistakes")?.id).toBe("mistakes");
    expect(matchRoute("/mistakes/review")?.id).toBe("mistakesReview");
    expect(matchRoute("/settings/profile")?.id).toBe("settingsProfile");
    expect(matchRoute("/login")?.id).toBe("login");
  });

  it("matches dynamic routes by segment, preferring the static pattern", () => {
    expect(matchRoute("/quizzes/42")?.id).toBe("quiz");
    expect(matchRoute("/quizzes/attempts/42")?.id).toBe("quizAttempt");
    expect(matchRoute("/characters/khota/today")?.id).toBe("khotaToday");
    expect(matchRoute("/characters/khota/week")?.id).toBe("khotaWeek");
    expect(matchRoute("/characters/khota")?.id).toBe("character");
    expect(matchRoute("/characters/khota/conversation")?.id).toBe("characterConversation");
    expect(matchRoute("/characters/sada/conversation")?.id).toBe("characterConversation");
    expect(matchRoute("/library/7")?.id).toBe("source");
    expect(matchRoute("/library/collections/7")?.id).toBe("collection");
    expect(matchRoute("/ai-jobs/abc")?.id).toBe("aiJob");
  });

  it("returns undefined for unknown paths and tolerates trailing slashes and query strings", () => {
    expect(matchRoute("/nope")).toBeUndefined();
    expect(matchRoute("/quizzes/42/extra")).toBeUndefined();
    expect(matchRoute("")).toBeUndefined();
    expect(matchRoute(null)).toBeUndefined();
    expect(matchRoute("/quizzes/42/")?.id).toBe("quiz");
    expect(matchRoute("/quizzes?x=1")?.id).toBe("quizzes");
  });

  it("strips a known locale prefix and matches localized pathnames", () => {
    expect(stripLocalePrefix("/ar/library/12", LOCALES)).toBe("/library/12");
    expect(stripLocalePrefix("/en", LOCALES)).toBe("/");
    expect(stripLocalePrefix("/ar/", LOCALES)).toBe("/");
    expect(stripLocalePrefix("/fr/library", LOCALES)).toBe("/fr/library");
    expect(matchLocalizedRoute("/ar/exams", LOCALES)?.id).toBe("exams");
    expect(matchLocalizedRoute("/en/mistakes/review", LOCALES)?.id).toBe("mistakesReview");
    expect(matchLocalizedRoute("/en", LOCALES)?.id).toBe("home");
    expect(matchLocalizedRoute("/fr/exams", LOCALES)).toBeUndefined();
    expect(matchLocalizedRoute(null, LOCALES)).toBeUndefined();
  });
});

describe("proxy pathname forwarding", () => {
  it("sets x-pathname from the request URL and overwrites a client-supplied value", () => {
    const incoming = new Headers({
      cookie: "baraq_access=abc",
      [PATHNAME_HEADER]: "/en/login",
    });
    const headers = withPathnameHeader({
      headers: incoming,
      nextUrl: { pathname: "/ar/exams" } as never,
    });
    expect(headers.get(PATHNAME_HEADER)).toBe("/ar/exams");
    expect(headers.get("cookie")).toBe("baraq_access=abc");
    // The original request headers are not mutated.
    expect(incoming.get(PATHNAME_HEADER)).toBe("/en/login");
  });

  it("forwards a detail pathname the metadata lookup can resolve", () => {
    const headers = withPathnameHeader({
      headers: new Headers(),
      nextUrl: { pathname: "/en/quizzes/attempts/42" } as never,
    });
    const resolved = resolveRouteMetadata({
      pathname: headers.get(PATHNAME_HEADER),
      locales: LOCALES,
      translate: translatorFor(enMessages),
      appName: FALLBACK.appName,
      fallbackTitle: FALLBACK.fallbackTitle,
      fallbackDescription: FALLBACK.fallbackDescription,
    });
    expect(resolved.routeId).toBe("quizAttempt");
    expect(resolved.title).toBe("Quiz attempt · برّاق");
  });
});

describe("per-route metadata lookup", () => {
  it("resolves title and description for every route in both locales", () => {
    for (const [locale, messages] of [
      ["ar", arMessages],
      ["en", enMessages],
    ] as const) {
      const t = translatorFor(messages);
      const appName = t("common.appName");
      for (const route of APP_ROUTES) {
        // Dynamic routes are exercised with a concrete id.
        const concrete = route.path.replace(/\[[^\]]+\]/g, "42");
        const localized = `/${locale}${concrete === "/" ? "" : concrete}`;
        const resolved = resolveRouteMetadata({
          pathname: localized,
          locales: LOCALES,
          translate: t,
          appName,
          fallbackTitle: appName,
          fallbackDescription: t("meta.defaultDescription"),
        });
        expect(resolved.routeId, `${route.id} (${locale})`).toBe(route.id);
        const expectedTitle = t(route.titleKey);
        expect(resolved.title, route.id).toBe(`${expectedTitle} · ${appName}`);
        expect(resolved.description, route.id).toBe(t(route.descriptionKey));
      }
    }
  });

  it("localizes titles per locale (ar and en differ for the same route)", () => {
    const resolve = (locale: "ar" | "en") => {
      const t = translatorFor(locale === "ar" ? arMessages : enMessages);
      return resolveRouteMetadata({
        pathname: `/${locale}/library`,
        locales: LOCALES,
        translate: t,
        appName: t("common.appName"),
        fallbackTitle: t("common.appName"),
        fallbackDescription: t("meta.defaultDescription"),
      });
    };
    const ar = resolve("ar");
    const en = resolve("en");
    expect(ar.routeId).toBe("library");
    expect(en.routeId).toBe("library");
    expect(ar.title).toBe("المكتبة · برّاق");
    expect(en.title).toBe("Library · برّاق");
    expect(ar.description).toBe("مصادرك الدراسية ومجلداتك");
    expect(en.description).toBe("Your study sources and folders");
    expect(ar.description).not.toBe(en.description);
  });

  it("falls back to the existing defaults without a header or for an unknown route", () => {
    const t = translatorFor(enMessages);
    for (const pathname of [null, undefined, "", "/en/does-not-exist", "/fr/library"]) {
      const resolved = resolveRouteMetadata({
        pathname,
        locales: LOCALES,
        translate: t,
        appName: FALLBACK.appName,
        fallbackTitle: FALLBACK.fallbackTitle,
        fallbackDescription: FALLBACK.fallbackDescription,
      });
      expect(resolved).toEqual({
        routeId: null,
        title: FALLBACK.fallbackTitle,
        description: FALLBACK.fallbackDescription,
      });
    }
  });

  it("degrades a missing message key to the fallback instead of throwing", () => {
    const resolved = resolveRouteMetadata({
      pathname: "/ar/library",
      locales: LOCALES,
      translate: () => {
        throw new Error("Missing message");
      },
      appName: FALLBACK.appName,
      fallbackTitle: FALLBACK.fallbackTitle,
      fallbackDescription: FALLBACK.fallbackDescription,
    });
    expect(resolved).toEqual({
      routeId: "library",
      title: FALLBACK.fallbackTitle,
      description: FALLBACK.fallbackDescription,
    });
  });

  it("falls back to the existing site-wide description copy", () => {
    expect(lookup(arMessages, "meta.defaultDescription")).toBe(
      "برّاق — رفيقك الذكي في رحلتك التعليمية",
    );
    const en = lookup(enMessages, "meta.defaultDescription");
    expect(typeof en).toBe("string");
    expect((en as string).length).toBeGreaterThan(0);
  });
});
