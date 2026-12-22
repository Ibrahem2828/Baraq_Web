"use client";

import { cn } from "@/lib/utils/cn";

export interface FilterOption<T extends string> {
  value: T;
  label: string;
  count: number;
}

/**
 * Narrow a list by status. Only statuses that have items are offered, and the
 * whole row hides when there is nothing to choose between. Each chip says how
 * many items it will show, so choosing one is never a guess.
 */
export function FilterChips<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: FilterOption<T>[];
}) {
  if (options.length <= 2) return null;

  return (
    <div
      role="group"
      aria-label={label}
      className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1 py-1"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "press inline-flex min-h-10 shrink-0 items-center gap-2 rounded-[var(--radius-full)] border px-4 text-sm font-semibold transition-[color,background-color,transform] duration-[var(--duration-fast)]",
              selected
                ? "border-transparent bg-[color:var(--color-ink)] text-[color:var(--color-ink-inverse)]"
                : "border-[color:var(--color-border-strong)] bg-[color:var(--color-surface)] text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]",
            )}
          >
            {option.label}
            <span className="tabular-nums opacity-70">{option.count}</span>
          </button>
        );
      })}
    </div>
  );
}
