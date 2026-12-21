import type { ReactNode } from "react";

/**
 * A template (unlike a layout) re-mounts on every navigation, which replays
 * the CSS-only `route-enter` animation (opacity + transform, reduced-motion
 * safe) as the route transition.
 */
export default function RouteTemplate({ children }: { children: ReactNode }) {
  return <div className="route-enter">{children}</div>;
}
