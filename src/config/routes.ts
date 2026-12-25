import type { LucideIcon } from "lucide-react";
import {
  Bell,
  BookOpenText,
  CalendarCheck,
  CreditCard,
  FileText,
  FolderKanban,
  Home,
  Library,
  LifeBuoy,
  ListChecks,
  Map,
  Mic,
  NotebookPen,
  School,
  Settings,
  Timer,
  TrendingUp,
} from "lucide-react";

/**
 * The typed route registry: the single source of truth for every page under
 * `src/app/[locale]`.
 *
 * One entry describes a route's locale-free path pattern, its localized
 * title/description keys (resolved per route by `[locale]/layout.tsx`
 * `generateMetadata`), its access class (which also drives the proxy's public
 * segment list) and, for navigation destinations, the label key, icon and
 * group the sidebar / topbar drawer / mobile tab bar render from.
 *
 * Keep this list in step with the `page.tsx` / `page.web.tsx` files under
 * `src/app/[locale]`: `tests/unit/routes.test.ts` checks for duplicates and
 * that every nav entry maps to a registered route.
 */

/** Who may reach a route. Every non-public route requires a session. */
export type RouteAccess =
  /** Reachable while signed out (the auth screens). */
  | "public"
  /** Requires a session. */
  | "protected"
  /** Requires a session and is part of first-run onboarding. */
  | "onboarding";

/**
 * Navigation grouping. `primary` is the mobile bottom tab bar (also the set
 * the sidebar prefetches); `secondary` is every other sidebar/drawer entry.
 */
export type NavGroup = "primary" | "secondary";

export interface RouteNav {
  /** i18n key for the visible nav label (also the accessible name). */
  labelKey: string;
  icon: LucideIcon;
  group: NavGroup;
  /** Only listed for students whose profile has a health faculty. */
  facultyOnly?: boolean;
}

export interface AppRoute {
  /** Stable identifier used by tests and metadata lookup. */
  id: string;
  /** Locale-free path pattern. Dynamic segments are written `[param]`. */
  path: string;
  /** Full i18n key (e.g. `library.title`) for the page title. */
  titleKey: string;
  /** Full i18n key for the meta description. */
  descriptionKey: string;
  access: RouteAccess;
  nav?: RouteNav;
}

export const APP_ROUTES = [
  // Public auth screens (no session required).
  {
    id: "login",
    path: "/login",
    titleKey: "auth.login.title",
    descriptionKey: "auth.login.subtitle",
    access: "public",
  },
  {
    id: "register",
    path: "/register",
    titleKey: "auth.register.title",
    descriptionKey: "auth.register.subtitle",
    access: "public",
  },
  {
    id: "verifyEmail",
    path: "/verify-email",
    titleKey: "auth.verifyEmail.title",
    descriptionKey: "meta.routes.verifyEmail.description",
    access: "public",
  },
  {
    id: "forgotPassword",
    path: "/forgot-password",
    titleKey: "auth.forgotPassword.title",
    descriptionKey: "auth.forgotPassword.subtitle",
    access: "public",
  },
  {
    id: "resetPassword",
    path: "/reset-password",
    titleKey: "auth.resetPassword.title",
    descriptionKey: "meta.routes.resetPassword.description",
    access: "public",
  },

  // Primary navigation: the five mobile bottom tabs.
  {
    id: "home",
    path: "/",
    titleKey: "nav.home",
    descriptionKey: "home.subtitle",
    access: "protected",
    nav: { labelKey: "nav.home", icon: Home, group: "primary" },
  },
  {
    id: "library",
    path: "/library",
    titleKey: "library.title",
    descriptionKey: "library.subtitle",
    access: "protected",
    nav: { labelKey: "nav.library", icon: Library, group: "primary" },
  },
  {
    id: "studyPlans",
    path: "/study-plans",
    titleKey: "studyPlans.title",
    descriptionKey: "studyPlans.subtitle",
    access: "protected",
    nav: { labelKey: "nav.studyPlans", icon: CalendarCheck, group: "primary" },
  },
  {
    id: "quizzes",
    path: "/quizzes",
    titleKey: "quizzes.title",
    descriptionKey: "quizzes.subtitle",
    access: "protected",
    nav: { labelKey: "nav.quizzes", icon: ListChecks, group: "primary" },
  },
  {
    id: "settings",
    path: "/settings",
    titleKey: "settings.title",
    descriptionKey: "meta.routes.settings.description",
    access: "protected",
    nav: { labelKey: "nav.settings", icon: Settings, group: "primary" },
  },

  // Secondary navigation: the rest of the sidebar / drawer.
  {
    id: "mistakes",
    path: "/mistakes",
    titleKey: "mistakes.title",
    descriptionKey: "mistakes.description",
    access: "protected",
    nav: { labelKey: "nav.mistakes", icon: NotebookPen, group: "secondary" },
  },
  {
    id: "exams",
    path: "/exams",
    titleKey: "exams.title",
    descriptionKey: "exams.description",
    access: "protected",
    nav: { labelKey: "nav.exams", icon: Timer, group: "secondary" },
  },
  {
    id: "reference",
    path: "/reference",
    titleKey: "reference.title",
    descriptionKey: "reference.description",
    access: "protected",
    nav: {
      labelKey: "nav.reference",
      icon: BookOpenText,
      group: "secondary",
      facultyOnly: true,
    },
  },
  {
    id: "curriculum",
    path: "/curriculum",
    titleKey: "curriculum.title",
    descriptionKey: "curriculum.subtitle",
    access: "protected",
    nav: {
      labelKey: "nav.curriculum",
      icon: Map,
      group: "secondary",
      facultyOnly: true,
    },
  },
  {
    id: "projects",
    path: "/projects",
    titleKey: "projects.title",
    descriptionKey: "projects.subtitle",
    access: "protected",
    nav: { labelKey: "nav.projects", icon: FolderKanban, group: "secondary" },
  },
  {
    id: "recommendations",
    path: "/recommendations",
    titleKey: "recommendations.title",
    descriptionKey: "recommendations.subtitle",
    access: "protected",
    nav: { labelKey: "nav.recommendations", icon: TrendingUp, group: "secondary" },
  },
  {
    id: "summaries",
    path: "/summaries",
    titleKey: "summaries.title",
    descriptionKey: "summaries.subtitle",
    access: "protected",
    nav: { labelKey: "nav.summaries", icon: FileText, group: "secondary" },
  },
  {
    id: "transcriptions",
    path: "/transcriptions",
    titleKey: "transcriptions.title",
    descriptionKey: "transcriptions.subtitle",
    access: "protected",
    nav: { labelKey: "nav.transcriptions", icon: Mic, group: "secondary" },
  },
  {
    id: "notifications",
    path: "/notifications",
    titleKey: "notifications.title",
    descriptionKey: "meta.routes.notifications.description",
    access: "protected",
    nav: { labelKey: "nav.notifications", icon: Bell, group: "secondary" },
  },
  {
    id: "subscription",
    path: "/subscription",
    titleKey: "subscription.title",
    descriptionKey: "subscription.subtitle",
    access: "protected",
    nav: { labelKey: "nav.subscription", icon: CreditCard, group: "secondary" },
  },
  {
    id: "join",
    path: "/join",
    titleKey: "join.title",
    descriptionKey: "join.subtitle",
    access: "protected",
    nav: { labelKey: "nav.join", icon: School, group: "secondary" },
  },
  {
    id: "support",
    path: "/support",
    titleKey: "support.title",
    descriptionKey: "support.subtitle",
    access: "protected",
    nav: { labelKey: "nav.support", icon: LifeBuoy, group: "secondary" },
  },

  // Onboarding.
  {
    id: "onboardingWelcome",
    path: "/onboarding/welcome",
    titleKey: "meta.routes.onboardingWelcome.title",
    descriptionKey: "meta.routes.onboardingWelcome.description",
    access: "onboarding",
  },
  {
    id: "onboardingProfileSetup",
    path: "/onboarding/profile-setup",
    titleKey: "onboarding.profileSetup.title",
    descriptionKey: "meta.routes.onboardingProfileSetup.description",
    access: "onboarding",
  },
  {
    id: "onboardingSubjects",
    path: "/onboarding/subjects",
    titleKey: "onboarding.subjectsSelection.title",
    descriptionKey: "onboarding.subjectsSelection.subtitle",
    access: "onboarding",
  },

  // Detail and feature routes (not in the primary navigation).
  {
    id: "mistakesReview",
    path: "/mistakes/review",
    titleKey: "mistakes.review.title",
    descriptionKey: "mistakes.review.description",
    access: "protected",
  },
  {
    id: "characters",
    path: "/characters",
    titleKey: "characters.hub.title",
    descriptionKey: "characters.hub.subtitle",
    access: "protected",
  },
  {
    id: "khotaToday",
    path: "/characters/khota/today",
    titleKey: "studyPlans.today.title",
    descriptionKey: "meta.routes.khotaToday.description",
    access: "protected",
  },
  {
    id: "khotaWeek",
    path: "/characters/khota/week",
    titleKey: "studyPlans.week.title",
    descriptionKey: "meta.routes.khotaWeek.description",
    access: "protected",
  },
  {
    id: "characterConversation",
    path: "/characters/[character]/conversation",
    titleKey: "meta.routes.characterConversation.title",
    descriptionKey: "meta.routes.characterConversation.description",
    access: "protected",
  },
  {
    id: "character",
    path: "/characters/[character]",
    titleKey: "meta.routes.character.title",
    descriptionKey: "meta.routes.character.description",
    access: "protected",
  },
  {
    id: "collection",
    path: "/library/collections/[id]",
    titleKey: "meta.routes.collection.title",
    descriptionKey: "meta.routes.collection.description",
    access: "protected",
  },
  {
    id: "source",
    path: "/library/[id]",
    titleKey: "meta.routes.source.title",
    descriptionKey: "meta.routes.source.description",
    access: "protected",
  },
  {
    id: "curriculumSubject",
    path: "/curriculum/[id]",
    titleKey: "curriculum.subjectPageTitle",
    descriptionKey: "curriculum.subjectPageDescription",
    access: "protected",
  },
  {
    id: "project",
    path: "/projects/[id]",
    titleKey: "meta.routes.project.title",
    descriptionKey: "meta.routes.project.description",
    access: "protected",
  },
  {
    id: "quizAttempt",
    path: "/quizzes/attempts/[id]",
    titleKey: "meta.routes.quizAttempt.title",
    descriptionKey: "meta.routes.quizAttempt.description",
    access: "protected",
  },
  {
    id: "quiz",
    path: "/quizzes/[id]",
    titleKey: "meta.routes.quiz.title",
    descriptionKey: "meta.routes.quiz.description",
    access: "protected",
  },
  {
    id: "recommendation",
    path: "/recommendations/[id]",
    titleKey: "meta.routes.recommendation.title",
    descriptionKey: "meta.routes.recommendation.description",
    access: "protected",
  },
  {
    id: "summary",
    path: "/summaries/[id]",
    titleKey: "meta.routes.summary.title",
    descriptionKey: "meta.routes.summary.description",
    access: "protected",
  },
  {
    id: "studyPlan",
    path: "/study-plans/[id]",
    titleKey: "meta.routes.studyPlan.title",
    descriptionKey: "meta.routes.studyPlan.description",
    access: "protected",
  },
  {
    id: "transcription",
    path: "/transcriptions/[id]",
    titleKey: "meta.routes.transcription.title",
    descriptionKey: "meta.routes.transcription.description",
    access: "protected",
  },
  {
    id: "supportTicket",
    path: "/support/[id]",
    titleKey: "meta.routes.supportTicket.title",
    descriptionKey: "meta.routes.supportTicket.description",
    access: "protected",
  },
  {
    id: "aiJob",
    path: "/ai-jobs/[id]",
    titleKey: "meta.routes.aiJob.title",
    descriptionKey: "meta.routes.aiJob.description",
    access: "protected",
  },
  {
    id: "settingsProfile",
    path: "/settings/profile",
    titleKey: "settings.profile.title",
    descriptionKey: "meta.routes.settingsProfile.description",
    access: "protected",
  },
  {
    id: "settingsSubjects",
    path: "/settings/subjects",
    titleKey: "settings.subjects.title",
    descriptionKey: "meta.routes.settingsSubjects.description",
    access: "protected",
  },
  {
    id: "settingsChangePassword",
    path: "/settings/change-password",
    titleKey: "settings.changePassword.title",
    descriptionKey: "meta.routes.settingsChangePassword.description",
    access: "protected",
  },
  {
    id: "settingsAbout",
    path: "/settings/about",
    titleKey: "settings.about",
    descriptionKey: "meta.routes.settingsAbout.description",
    access: "protected",
  },
  {
    id: "settingsPrivacy",
    path: "/settings/privacy",
    titleKey: "settings.privacyPolicy",
    descriptionKey: "meta.routes.settingsPrivacy.description",
    access: "protected",
  },
  {
    id: "settingsTerms",
    path: "/settings/terms",
    titleKey: "settings.termsOfService",
    descriptionKey: "meta.routes.settingsTerms.description",
    access: "protected",
  },
] as const satisfies readonly AppRoute[];

export type RegisteredRoute = (typeof APP_ROUTES)[number];
export type AppRouteId = RegisteredRoute["id"];
export type NavRoute = RegisteredRoute & { readonly nav: RouteNav };
export type NavRoutePath = NavRoute["path"];

/** Every route that carries a nav entry, in registry (display) order. */
export const NAV_ROUTES: readonly NavRoute[] = APP_ROUTES.filter(
  (route): route is NavRoute => "nav" in route && route.nav != null,
);

/** First path segments of the routes reachable while signed out. */
export const PUBLIC_ROUTE_SEGMENTS: ReadonlySet<string> = new Set(
  APP_ROUTES.filter((route) => route.access === "public").map((route) => route.path.split("/")[1]),
);

/**
 * Normalizes a pathname: no query string / hash, leading slash, no trailing
 * slash (except for the root `/`). Never throws on odd input.
 */
export function normalizePathname(pathname: string): string {
  const withoutQuery = pathname.split(/[?#]/, 1)[0] ?? "";
  let path = withoutQuery.trim();
  if (!path.startsWith("/")) path = `/${path}`;
  path = path.replace(/\/+$/, "");
  return path === "" ? "/" : path;
}

function segments(pathname: string): string[] {
  return normalizePathname(pathname).split("/").filter(Boolean);
}

/**
 * Removes a leading locale segment (`/ar/library/12` → `/library/12`) when it
 * is one of the supported locales; anything else is returned normalized.
 */
export function stripLocalePrefix(pathname: string, locales: readonly string[]): string {
  const parts = segments(pathname);
  const [first, ...rest] = parts;
  if (first && locales.includes(first)) {
    return rest.length > 0 ? `/${rest.join("/")}` : "/";
  }
  return parts.length > 0 ? `/${parts.join("/")}` : "/";
}

function isDynamicSegment(segment: string): boolean {
  return segment.startsWith("[") && segment.endsWith("]");
}

function patternMatches(pattern: string, pathname: string): boolean {
  const patternParts = segments(pattern);
  const pathParts = segments(pathname);
  if (patternParts.length !== pathParts.length) return false;
  return patternParts.every((part, index) =>
    isDynamicSegment(part) ? pathParts[index].length > 0 : part === pathParts[index],
  );
}

/**
 * Finds the registered route for a locale-free pathname. Static segments win
 * over dynamic ones when two patterns could match. Unknown paths (including
 * the `[...rest]` catch-all) return `undefined`.
 */
export function matchRoute(pathname: string | null | undefined): RegisteredRoute | undefined {
  if (!pathname) return undefined;
  const normalized = normalizePathname(pathname);
  let best: { route: RegisteredRoute; staticSegments: number } | undefined;
  for (const route of APP_ROUTES) {
    if (!patternMatches(route.path, normalized)) continue;
    const staticSegments = segments(route.path).filter((part) => !isDynamicSegment(part)).length;
    if (!best || staticSegments > best.staticSegments) {
      best = { route, staticSegments };
    }
  }
  return best?.route;
}

/** Like `matchRoute`, but accepts a locale-prefixed pathname (e.g. `/ar/quizzes`). */
export function matchLocalizedRoute(
  pathname: string | null | undefined,
  locales: readonly string[],
): RegisteredRoute | undefined {
  if (!pathname) return undefined;
  return matchRoute(stripLocalePrefix(pathname, locales));
}

/**
 * Whether `pathname` is `basePath` or nested under it. `/` only matches
 * itself, so the home nav entry is not highlighted on every route.
 */
export function isNavActivePath(pathname: string, basePath: string): boolean {
  return pathname === basePath || (basePath !== "/" && pathname.startsWith(basePath));
}

/** The nav entry highlighted for a locale-free pathname (longest base path wins). */
export function activeNavRoute(pathname: string | null | undefined): NavRoute | undefined {
  if (!pathname) return undefined;
  let best: NavRoute | undefined;
  for (const route of NAV_ROUTES) {
    if (!isNavActivePath(pathname, route.path)) continue;
    if (!best || route.path.length > best.path.length) best = route;
  }
  return best;
}

export interface RouteMetadataFallback {
  title: string;
  description: string;
}

export interface ResolvedRouteMetadata {
  routeId: AppRouteId | null;
  /** Full document title (`<route title> · <app name>`), or the fallback title. */
  title: string;
  description: string;
}

/**
 * Resolves the document title and description for the current request path.
 * Pure (given a translator), so the per-route metadata contract is unit
 * tested without a Next.js request context. Unknown paths, a missing header
 * and missing message keys all degrade to the supplied defaults.
 */
export function resolveRouteMetadata({
  pathname,
  locales,
  translate,
  appName,
  fallbackTitle,
  fallbackDescription,
}: {
  pathname: string | null | undefined;
  locales: readonly string[];
  translate: (key: string) => string;
  appName: string;
  fallbackTitle: string;
  fallbackDescription: string;
}): ResolvedRouteMetadata {
  const route = matchLocalizedRoute(pathname, locales);
  if (!route) {
    return { routeId: null, title: fallbackTitle, description: fallbackDescription };
  }
  const safeTranslate = (key: string, fallback: string): string => {
    try {
      const value = translate(key);
      return typeof value === "string" && value.length > 0 ? value : fallback;
    } catch {
      return fallback;
    }
  };
  const routeTitle = safeTranslate(route.titleKey, fallbackTitle);
  return {
    routeId: route.id,
    title: routeTitle === fallbackTitle ? fallbackTitle : `${routeTitle} · ${appName}`,
    description: safeTranslate(route.descriptionKey, fallbackDescription),
  };
}
