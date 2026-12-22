import type { ReactNode } from "react";
import Image from "next/image";
import { Logo } from "@/components/brand/Logo";
import { SkipLink } from "@/components/layout/SkipLink";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { assets } from "@/assets/assets";

/**
 * Auth shell.
 *
 * The illustration is a 941x1672 portrait (a phone wallpaper — see
 * docs/ASSET_INVENTORY.md). It used to be stretched full-bleed behind the
 * form on every size, so a 1440x900 laptop upscaled a 941px-wide source past
 * 1.5x and cropped the composition to whichever faces happened to land in the
 * middle band. It is now given a column with a portrait aspect to live in,
 * which is the shape it was drawn for, and the form sits beside it on its own
 * surface instead of on top of it.
 *
 * Below `lg` there is no room for two columns, so the art goes back to a
 * full-bleed wash — but behind a scrim, so the form is read first whatever
 * lands behind it.
 */
export default function AuthGroupLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-dvh bg-[color:var(--color-bg)]">
      <SkipLink />

      {/* Narrow screens: faint full-bleed wash + scrim. Hidden once the art
          gets its own column, so the image is never painted twice. */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden lg:hidden" aria-hidden="true">
        <Image
          src={assets.backgrounds.homeSoftGems}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-[color:var(--color-bg)]/75" />
      </div>

      <div className="relative z-10 grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
        {/* Art column — `order-last` in the grid so the form leads the DOM
            for a screen reader and for keyboard focus; `lg:order-first`
            places it on the inline-start side visually, which flips with
            `dir` on its own. */}
        <aside className="relative hidden overflow-hidden lg:order-first lg:block" aria-hidden="true">
          <Image
            src={assets.backgrounds.homeSoftGems}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 60vw, 0px"
            className="object-cover object-top"
          />
          {/* Two direction-agnostic washes. A horizontal fade toward the
              seam would need opposite gradient directions per `dir`, and
              Tailwind's `rtl:` variant adds no specificity, so which of the
              two won would come down to utility order. A flat tint plus a
              vertical gradient read the same in both directions.

              The flat tint is what keeps the split from reading as a white
              rectangle beside a black one in dark mode: it pulls the art
              toward the page colour, and in the light theme — where
              `--color-bg` is already near-white — it is close to invisible. */}
          <div className="absolute inset-0 bg-[color:var(--color-bg)]/35" />
          <div className="absolute inset-0 bg-gradient-to-b from-[color:var(--color-bg)]/35 via-transparent to-[color:var(--color-bg)]/80" />
        </aside>

        <div className="flex min-h-dvh flex-col lg:order-last">
          <header className="flex items-center justify-between px-6 py-5">
            <Logo />
            <LocaleSwitcher />
          </header>
          <main
            id="main-content"
            tabIndex={-1}
            className="flex flex-1 items-center justify-center px-4 pb-16 focus:outline-none"
          >
            <div className="w-full max-w-md">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
