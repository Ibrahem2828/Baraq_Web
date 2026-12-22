"use client";

import * as RadixAvatar from "@radix-ui/react-avatar";
import { cn } from "@/lib/utils/cn";

export interface AvatarProps {
  src?: string | null;
  alt: string;
  fallback: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASS: Record<NonNullable<AvatarProps["size"]>, string> = {
  sm: "size-8 text-xs",
  md: "size-11 text-sm",
  lg: "size-16 text-lg",
};

export function Avatar({ src, alt, fallback, size = "md", className }: AvatarProps) {
  return (
    <RadixAvatar.Root
      className={cn(
        // The plate is 12% of the accent, not 20%, and the number is measured
        // rather than chosen: the initials are accent-coloured text sitting on
        // it, so every extra point of tint lifts the background toward the
        // text and closes the gap. In the fire theme (#ff6b2c on the topbar)
        // 20% lands at 4.34:1 and fails SC 1.4.3 for 12px text; 12% reads
        // 4.99:1, and the same move only helps light and dark, where a
        // thinner tint leaves the plate further from the ink. 12% is also the
        // tint the active nav item already uses, so the two now agree.
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[color:var(--color-accent-solid)]/12 font-semibold text-[color:var(--color-accent)]",
        SIZE_CLASS[size],
        className,
      )}
    >
      {src ? <RadixAvatar.Image src={src} alt={alt} className="size-full object-cover" /> : null}
      <RadixAvatar.Fallback delayMs={src ? 400 : 0}>{fallback}</RadixAvatar.Fallback>
    </RadixAvatar.Root>
  );
}
