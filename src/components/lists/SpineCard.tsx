import type { CSSProperties, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils/cn";

/**
 * A card that is a real link (middle-click, copy address, screen-reader
 * "link"), with a coloured spine on its inline-start edge. The spine grows in
 * once, staggered by `index`; it is the only thing that moves on load.
 */
export function SpineCard({
  href,
  accent,
  index = 0,
  className,
  children,
}: {
  href: string;
  accent: string;
  index?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn("spine-card card-interactive", className)}
      style={{ "--spine": accent, "--i": Math.min(index, 12) } as CSSProperties}
    >
      <span aria-hidden="true" className="spine-card-bar" />
      {children}
    </Link>
  );
}
