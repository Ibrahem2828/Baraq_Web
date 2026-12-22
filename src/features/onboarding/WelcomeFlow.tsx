"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "@/i18n/navigation";
import { CHARACTERS, type CharacterKey } from "@/config/characters";
import { CharacterAvatar } from "@/components/brand/CharacterAvatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { easeBrand } from "@/components/motion/variants";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { cn } from "@/lib/utils/cn";

const SLIDES: { id: "plan" | "sources"; character: CharacterKey }[] = [
  { id: "plan", character: "khota" },
  { id: "sources", character: "kholasa" },
];

/**
 * First-run welcome, the web twin of the mobile onboarding: two short slides
 * about the companions, then the study-profile setup. Slides cross-fade with a
 * small slide that follows the reading direction (opacity + transform only);
 * the step dots are real buttons so the flow is fully keyboard-operable.
 */
export function WelcomeFlow() {
  const t = useTranslations("onboarding.welcome");
  const locale = useLocale();
  const router = useRouter();
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const slide = SLIDES[index];
  const character = CHARACTERS[slide.character];
  const last = index === SLIDES.length - 1;
  // Content enters from the "next" side: right-to-left in Arabic, left-to-right in English.
  const sign = locale === "ar" ? -1 : 1;

  function goTo(next: number) {
    if (next === index) return;
    setDirection(next > index ? 1 : -1);
    setIndex(next);
  }

  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-lg flex-col justify-center gap-6">
      <Card className="relative overflow-hidden p-0">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-40 opacity-25 transition-colors duration-[var(--duration-slow)]"
          style={{
            background: `linear-gradient(180deg, var(${character.colorToken}), transparent)`,
          }}
        />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={slide.id}
            className="relative flex flex-col items-center gap-4 px-6 pt-10 pb-8 text-center"
            initial={reduced ? false : { opacity: 0, x: 24 * sign * direction }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? undefined : { opacity: 0, x: -24 * sign * direction }}
            transition={{ duration: 0.24, ease: easeBrand }}
          >
            <CharacterAvatar character={character} size="xl" />
            <Badge variant="accent">{t(`slides.${slide.id}.badge`)}</Badge>
            <h1 className="text-2xl font-extrabold text-[color:var(--color-ink)]">
              {t(`slides.${slide.id}.title`)}
            </h1>
            <p className="max-w-sm text-sm leading-7 text-[color:var(--color-ink-soft)]">
              {t(`slides.${slide.id}.description`)}
            </p>
          </motion.div>
        </AnimatePresence>
      </Card>

      <div className="flex flex-col gap-4">
        <div
          role="group"
          aria-label={t("stepOf", { current: index + 1, total: SLIDES.length })}
          className="flex items-center justify-center gap-2"
        >
          {SLIDES.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={t("stepOf", { current: i + 1, total: SLIDES.length })}
              aria-current={i === index ? "step" : undefined}
              className="press -m-3 flex size-11 items-center justify-center"
            >
              <span
                className={cn(
                  "h-2 rounded-full transition-[width,background-color] duration-[var(--duration-normal)] ease-[var(--ease-brand)]",
                  i === index
                    ? "w-8 bg-[color:var(--color-accent-solid)]"
                    : "w-2 bg-[color:var(--color-border-strong)]",
                )}
              />
            </button>
          ))}
        </div>

        <Button
          size="lg"
          className="w-full"
          onClick={() => (last ? router.push("/onboarding/profile-setup") : goTo(index + 1))}
        >
          {last ? t("start") : t("next")}
        </Button>
        {!last ? (
          <Button variant="ghost" className="w-full" onClick={() => router.replace("/")}>
            {t("skip")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
