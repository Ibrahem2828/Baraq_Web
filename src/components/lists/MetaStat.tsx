import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** One fact about an item: an icon and a complete phrase, never a bare number. */
export function MetaStat({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-[color:var(--color-ink-soft)]">
      <Icon className="size-4 shrink-0 text-[color:var(--color-ink-faint)]" aria-hidden="true" />
      {children}
    </span>
  );
}

/** A status as a coloured dot and a word, so colour is never the only signal. */
export function StatusDot({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[color:var(--color-ink-soft)]">
      <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: color }} />
      {children}
    </span>
  );
}
