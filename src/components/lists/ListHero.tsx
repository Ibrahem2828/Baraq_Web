import type { CSSProperties, ReactNode } from "react";
import { CharacterAvatar } from "@/components/brand/CharacterAvatar";
import type { CharacterDefinition } from "@/config/characters";

/**
 * The top of a list page: the title, one sentence that says what is on the
 * page right now, and the page's main action. The coloured bar beside the
 * title is the same "spine" every card below carries, so a list reads as a
 * shelf of one kind of thing (quizzes are Fahes blue, plans are Khota red).
 */
export function ListHero({
  title,
  summary,
  accent,
  character,
  actions,
}: {
  title: string;
  /** A sentence built from the real data; omitted while it loads. */
  summary?: string;
  /** Any CSS colour, normally a token such as `var(--color-character-fahes)`. */
  accent: string;
  /** The character whose work this list holds; their portrait sits beside the title. */
  character?: CharacterDefinition;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 gap-4" style={{ "--spine": accent } as CSSProperties}>
        <span aria-hidden="true" className="list-hero-bar" />
        {character ? (
          <CharacterAvatar character={character} size="lg" className="self-center" />
        ) : null}
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-3xl leading-tight font-extrabold text-balance text-[color:var(--color-ink)] sm:text-4xl">
            {title}
          </h1>
          {summary ? (
            <p className="max-w-xl text-base text-[color:var(--color-ink-soft)]">{summary}</p>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="flex max-w-full flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </header>
  );
}
