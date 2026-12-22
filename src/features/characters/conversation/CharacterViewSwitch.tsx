"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils/cn";

/** Two-way switch between a character's hub and its conversation, keeping the active project in the URL. */
export function CharacterViewSwitch({
  character,
  projectId,
  active,
}: {
  character: string;
  projectId: string | null;
  active: "hub" | "conversation";
}) {
  const t = useTranslations();
  const query = projectId ? `?project=${projectId}` : "";
  const items = [
    { key: "hub", href: `/characters/${character}${query}`, label: t("conversation.tabHub") },
    {
      key: "conversation",
      href: `/characters/${character}/conversation${query}`,
      label: t("conversation.tabChat"),
    },
  ] as const;

  return (
    <nav
      aria-label={t("conversation.switchLabel")}
      className="mb-6 flex gap-1 rounded-full bg-[color:var(--color-bg-soft)] p-1 sm:w-fit"
    >
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={active === item.key ? "page" : undefined}
          className={cn(
            "press flex-1 rounded-full px-5 py-2 text-center text-sm font-semibold transition-[background-color,color,transform] duration-[var(--duration-fast)] sm:flex-none",
            active === item.key
              ? "bg-[color:var(--color-surface)] text-[color:var(--color-ink)] shadow-[var(--shadow-sm)]"
              : "text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
