import type { LucideIcon } from "lucide-react";
import { NAV_ROUTES } from "@/config/routes";
import { useStudentProfile } from "@/features/students/hooks/useStudentProfile";
import { hasFaculty } from "@/features/health/faculty";

export interface NavItem {
  href: string;
  labelKey: string;
  icon: LucideIcon;
  /** Shown only in the primary (bottom nav / top sidebar) set. */
  primary?: boolean;
  /** Shown only to students whose profile has a health faculty. */
  facultyOnly?: boolean;
}

/**
 * Central nav route contract — derived from the typed route registry
 * (`src/config/routes.ts`), which is the single source of truth for the path,
 * label key, icon, grouping and visibility of every navigation destination.
 * Mirrors the mobile app's bottom tabs + app stack grouping.
 */
// `primary` mirrors the mobile app's 5 bottom tabs exactly (MainTabNavigator.tsx):
// Home, Plans (Study Plans), Quizzes, Library (Sources), Account (Settings).
// The characters live on Home (one grid, see CharacterGrid); a separate
// "Characters" entry opened the same grid a second time.
export const NAV_ITEMS: NavItem[] = NAV_ROUTES.map((route) => ({
  href: route.path,
  labelKey: route.nav.labelKey,
  icon: route.nav.icon,
  ...(route.nav.group === "primary" ? { primary: true } : {}),
  ...(route.nav.facultyOnly ? { facultyOnly: true } : {}),
}));

export const PRIMARY_NAV_ITEMS = NAV_ITEMS.filter((item) => item.primary);

/** The nav list for the current student: faculty-only entries appear once the profile has a faculty. */
export function useNavItems(): NavItem[] {
  const profile = useStudentProfile();
  const faculty = hasFaculty(profile.data?.faculty);
  return NAV_ITEMS.filter((item) => !item.facultyOnly || faculty);
}
