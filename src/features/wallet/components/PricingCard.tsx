"use client";

import { Check, Sparkles } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils/cn";
import { currencyLabel } from "../validate";
import type { WalletOffer } from "../types";

/**
 * One token card: name, price, how many tokens it buys, and what comes with it.
 *
 * A radio rather than a link: choosing a card is the first step of paying, and
 * a radio group says "pick one of these" to a screen reader the way the border
 * says it to everyone else. The ribbon is a visual cue and is also in the
 * accessible name, so it is not lost.
 */
export function PricingCard({
  offer,
  selected,
  disabled = false,
  onSelect,
}: {
  offer: WalletOffer;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  const t = useTranslations("wallet");
  const locale = useLocale();
  const arabic = locale === "ar";
  const money = new Intl.NumberFormat(locale);
  const name = arabic ? offer.name_ar : offer.name_en;
  const features = arabic ? offer.features_ar : offer.features_en;
  const price = money.format(Number(offer.amount));

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "press group relative flex flex-col gap-4 rounded-[var(--radius-lg)] border-2 p-5 text-start transition-[border-color,background-color,box-shadow,transform] duration-[var(--duration-fast)] disabled:cursor-not-allowed disabled:opacity-60",
        selected
          ? "border-[color:var(--color-accent-solid)] bg-[color:var(--color-accent-solid)]/10 shadow-[var(--shadow-md)]"
          : offer.featured
            ? "border-[color:var(--color-accent-solid)]/50 hover:border-[color:var(--color-accent-solid)]"
            : "border-[color:var(--color-border)] hover:border-[color:var(--color-border-strong)]",
      )}
    >
      {offer.featured ? (
        <span className="absolute -top-3 start-5 inline-flex items-center gap-1 rounded-full bg-[color:var(--color-accent-solid)] px-3 py-1 text-xs font-bold text-[color:var(--color-accent-contrast)]">
          <Sparkles className="size-3" aria-hidden="true" />
          {t("featured")}
        </span>
      ) : null}

      <span className="flex items-center justify-between gap-3">
        <span className="text-lg font-extrabold text-[color:var(--color-ink)]">{name}</span>
        <span
          aria-hidden="true"
          className={cn(
            "flex size-6 items-center justify-center rounded-full border-2 transition-colors",
            selected
              ? "border-[color:var(--color-accent-solid)] bg-[color:var(--color-accent-solid)] text-[color:var(--color-accent-contrast)]"
              : "border-[color:var(--color-border-strong)]",
          )}
        >
          {selected ? <Check className="size-3.5" /> : null}
        </span>
      </span>

      <span className="flex flex-col">
        <span className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-[color:var(--color-ink)] tabular-nums">{price}</span>
          <span className="text-sm font-semibold text-[color:var(--color-ink-soft)]">
            {currencyLabel(offer.currency, locale)}
          </span>
        </span>
        <span className="mt-1 text-sm font-semibold text-[color:var(--color-accent)] tabular-nums">
          {money.format(offer.tokens)} {t("token")}
        </span>
      </span>

      {features.length > 0 ? (
        <ul className="flex flex-col gap-2 border-t border-[color:var(--color-border)] pt-4">
          {features.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-sm text-[color:var(--color-ink-soft)]">
              <Check className="mt-0.5 size-4 shrink-0 text-[color:var(--color-success)]" aria-hidden="true" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </button>
  );
}
