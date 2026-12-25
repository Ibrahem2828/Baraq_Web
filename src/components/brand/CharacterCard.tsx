"use client";

import { motion } from "motion/react";
import type { CharacterDefinition } from "@/config/characters";
import { CharacterAvatar } from "./CharacterAvatar";
import { Badge } from "@/components/ui/Badge";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { cn } from "@/lib/utils/cn";

/**
 * Five characters, five colours, one card.
 *
 * Baraq's distinguishing asset is that the five helpers are drawn people
 * with names and hues sampled from their own artwork. The card used to
 * spend that on a 30% border mix: five identical white rectangles with a
 * small tinted square inside, so the grid read as one thing repeated five
 * times and the student had to read every label to tell them apart.
 *
 * Here the colour is the card. A plate of the character's hue carries the
 * artwork, capped by a solid rule of the hue at full strength -- the plate
 * is what you see from across the room, the rule is what makes the hue
 * unmistakable once the plate has been softened enough for the artwork
 * (which is dark-outlined) to stay legible on it.
 *
 * No text sits on the plate, so this is decoration under SC 1.4.11 rather
 * than a boundary that owes 3:1. The name and role sit on the card surface
 * and keep the ink tokens they always had.
 */
export function CharacterCard({
  character,
  name,
  role,
  comingSoonLabel,
  onSelect,
  className,
}: {
  character: CharacterDefinition;
  /** Localized display name (`characters.<key>.name`); `character.name` is Arabic only. */
  name: string;
  role: string;
  comingSoonLabel: string;
  onSelect?: () => void;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const hue = `var(${character.colorToken})`;

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      disabled={!character.isLive}
      whileHover={reduced || !character.isLive ? undefined : { y: -4 }}
      whileTap={reduced || !character.isLive ? undefined : { scale: 0.985 }}
      className={cn(
        "surface-card character-card group flex h-full w-full flex-col overflow-hidden p-0 text-center transition-shadow duration-[var(--duration-normal)] disabled:cursor-not-allowed disabled:opacity-70",
        className,
      )}
      style={{
        borderColor: `color-mix(in srgb, ${hue} 30%, var(--color-border))`,
        ["--hue" as string]: hue,
      }}
    >
      <span
        aria-hidden
        className="block h-1.5 w-full shrink-0"
        style={{ backgroundColor: hue }}
      />
      <span
        className="flex w-full justify-center px-6 py-4 transition-colors duration-[var(--duration-normal)]"
        style={{
          backgroundColor: `color-mix(in srgb, ${hue} 18%, var(--color-surface))`,
        }}
      >
        <CharacterAvatar character={character} size="xl" frame="plain" />
      </span>
      <span className="flex flex-1 flex-col items-center gap-3 px-5 pb-5 pt-4">
        <span className="block">
          <span className="block text-base font-bold text-[color:var(--color-ink)]">
            {name}
          </span>
          <span className="mt-1 block text-sm text-[color:var(--color-ink-soft)]">{role}</span>
        </span>
        {!character.isLive ? <Badge variant="neutral">{comingSoonLabel}</Badge> : null}
      </span>
    </motion.button>
  );
}
