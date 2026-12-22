"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CHARACTER_LIST } from "@/config/characters";
import { CharacterAvatar } from "@/components/brand/CharacterAvatar";
import { useIsClient } from "@/lib/utils/use-is-client";

/**
 * The first thing on Home: today's date, the greeting, and the five
 * characters standing in a row.
 *
 * The date is the one fact on the page that is always true and that the
 * student did not have to ask for; it tells them this screen is about today,
 * which is what the panel below it answers. It is formatted by Intl in the
 * active locale (so Arabic gets Arabic weekday and month names with no
 * translation keys to keep in step), and only after hydration: the server
 * does not know the student's time zone, and a date rendered there would be
 * wrong for anyone near midnight.
 *
 * The row of characters is the shortcut the row of cards further down also
 * is, but at the top of the page and at a size that costs one line: a
 * student who already knows who they want does not scroll for them.
 */
export function HomeHero({ name }: { name?: string }) {
  const t = useTranslations();
  const locale = useLocale();
  const mounted = useIsClient();
  const date = mounted
    ? new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(
        new Date(),
      )
    : null;

  return (
    <section className="hero-panel mb-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-6 p-6 sm:p-8">
      <div className="min-w-0 flex-1">
        {/* min-h holds the line's space before the date exists, so the
            greeting does not move when it arrives. */}
        <p className="min-h-6 text-sm font-medium text-[color:var(--color-ink-soft)]">{date}</p>
        <h1 className="mt-1 text-3xl font-bold leading-snug text-[color:var(--color-ink)] sm:text-4xl">
          {t("home.greeting")}
          {name ? `${locale === "ar" ? "،" : ","} ${name}` : ""}
        </h1>
      </div>

      <nav aria-label={t("characters.hub.title")}>
        <ul className="flex items-center gap-2.5">
          {CHARACTER_LIST.map((character) => (
            <li key={character.key}>
              <Link
                href={`/characters/${character.key}`}
                aria-label={character.name}
                title={character.name}
                prefetch={false}
                className="block rounded-[var(--radius-md)] shadow-[var(--shadow-sm)] transition-transform duration-[var(--duration-normal)] ease-[var(--ease-brand)] hover:-translate-y-1.5"
              >
                <CharacterAvatar character={character} size="md" className="sm:size-16" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
