"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useNavItems } from "./nav-items";
import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/utils/cn";

export function Sidebar() {
  const t = useTranslations();
  const pathname = usePathname();
  const navItems = useNavItems();

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-6 lg:flex">
      <Link href="/" className="mb-8 px-2">
        <Logo />
      </Link>
      <nav className="flex flex-1 flex-col gap-1" aria-label={t("common.a11y.sidebarNav")}>
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              // The five primary routes are the ones the mobile tab bar also
              // carries, and the ones a student actually moves between; those
              // keep Next's viewport prefetch. The other eight are reached
              // rarely, and prefetching all thirteen costs a burst of RSC
              // round trips on every page load -- measured at 27 requests on
              // the home screen, competing with the three calls that render it.
              prefetch={item.primary ? undefined : false}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "press relative flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium transition-[background-color,color,transform] duration-[var(--duration-fast)]",
                isActive
                  ? "bg-[color:var(--color-accent-solid)]/12 text-[color:var(--color-accent)] before:absolute before:inset-y-2 before:start-0 before:w-1 before:rounded-full before:bg-[color:var(--color-accent-solid)] before:content-['']"
                  : "text-[color:var(--color-ink-soft)] hover:bg-[color:var(--color-bg-soft)] hover:text-[color:var(--color-ink)]",
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
              {t(item.labelKey)}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
