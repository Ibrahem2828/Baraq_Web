"use client";

import { useId } from "react";
import { cn } from "@/lib/utils/cn";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

/**
 * A single-choice row of pills (radio semantics: arrow keys move and select).
 * Wraps on narrow screens instead of overflowing, and uses logical
 * properties only, so it mirrors in RTL.
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const labelId = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span id={labelId} className="text-sm font-medium text-[color:var(--color-ink)]">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="flex flex-wrap gap-1 rounded-[var(--radius-lg)] bg-[color:var(--color-bg-soft)] p-1"
      >
        {options.map((option, index) => {
          const checked = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => onChange(option.value)}
              onKeyDown={(event) => {
                const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
                const step =
                  event.key === "ArrowRight"
                    ? rtl
                      ? -1
                      : 1
                    : event.key === "ArrowLeft"
                      ? rtl
                        ? 1
                        : -1
                      : event.key === "ArrowDown"
                        ? 1
                        : event.key === "ArrowUp"
                          ? -1
                          : 0;
                if (step === 0) return;
                event.preventDefault();
                const next = options[(index + step + options.length) % options.length];
                onChange(next.value);
                (
                  event.currentTarget.parentElement?.children[options.indexOf(next)] as
                    HTMLElement | undefined
                )?.focus();
              }}
              className={cn(
                "min-h-10 flex-1 rounded-[var(--radius-md)] px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none pointer-coarse:min-h-11",
                checked
                  ? "bg-[color:var(--color-surface)] text-[color:var(--color-ink)] shadow-[var(--shadow-sm)]"
                  : "text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
