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
    <section className="hero-panel mb-8 flex flex-col gap-5 p-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-8 sm:gap-y-6 sm:p-8">
      {/* The text column keeps a real minimum width once the row can sit side
          by side. `flex-1` alone is `flex: 1 1 0%` and `min-w-0` lets it
          shrink to nothing: the line "fit" with the avatar strip and squeezed
          this column to a sliver (430px phones: the date stacked into three
          lines and "Welcome" ran underneath the avatars). Below 640px the hero
          stacks; above it the row wraps the avatars until 18rem of greeting
          fits beside the 360px strip. */}
      <div className="min-w-0 sm:min-w-[18rem] sm:flex-1">
        {/* min-h holds the line's space before the date exists, so the
            greeting does not move when it arrives. */}
        <p className="min-h-6 text-sm font-medium text-[color:var(--color-ink-soft)]">{date}</p>
        <h1 className="mt-1 break-words text-3xl font-bold leading-snug text-[color:var(--color-ink)] sm:text-4xl">
          {t("home.greeting")}
          {name ? `${locale === "ar" ? "،" : ","} ${name}` : ""}
        </h1>
      </div>

      <nav aria-label={t("characters.hub.title")} className="min-w-0 max-w-full">
        {/* 40px avatars under 360px: five 48px frames plus gaps (280px) do not
            fit the 240px inner width of a 320px phone, so the last one was
            clipped by the panel. */}
        <ul className="flex items-center gap-2 min-[360px]:gap-2.5">
          {CHARACTER_LIST.map((character) => (
            <li key={character.key}>
              <Link
                href={`/characters/${character.key}`}
                aria-label={t(`characters.${character.key}.name`)}
                title={t(`characters.${character.key}.name`)}
                prefetch={false}
                className="block rounded-[var(--radius-md)] shadow-[var(--shadow-sm)] transition-transform duration-[var(--duration-normal)] ease-[var(--ease-brand)] hover:-translate-y-1.5"
              >
                <CharacterAvatar
                  character={character}
                  size="md"
                  className="max-[360px]:size-10 sm:size-16"
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
