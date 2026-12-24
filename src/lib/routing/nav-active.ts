/**
 * Whether a navigation item is active for the current locale-free pathname.
 *
 * An exact match wins, and any nested route under a non-root href stays active
 * (e.g. `/quizzes/42` keeps the Quizzes item highlighted). `/` matches only
 * itself so the home item is not highlighted on every route.
 */
export function isNavActive(pathname: string, href: string): boolean {
  return pathname === href || (href !== "/" && pathname.startsWith(href));
}
