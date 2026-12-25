"use client";

import { useLocale, useTranslations } from "next-intl";
import { Gift, Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CountUp } from "@/components/motion/CountUp";
import type { Wallet } from "../types";

/**
 * The balance as an object, not a table row: a deep-navy card with a gold
 * sheen that sweeps once when it appears. Everything animated is transform or
 * opacity; the digits count up without moving the layout.
 */
export function TokenCard({
  wallet,
  onClaim,
  claiming,
}: {
  wallet: Wallet;
  onClaim: () => void;
  claiming: boolean;
}) {
  const t = useTranslations("wallet");
  const locale = useLocale();
  const number = new Intl.NumberFormat(locale);

  return (
    <section
      aria-label={t("balanceLabel")}
      className="token-card relative isolate overflow-hidden rounded-[var(--radius-lg)] p-6 text-white sm:p-8"
    >
      <span aria-hidden="true" className="token-card-sheen" />
      <div
        aria-hidden="true"
        className="absolute -end-10 -top-10 size-44 rounded-full bg-[color:var(--color-accent-solid)]/25 blur-3xl"
      />
      <div className="relative flex flex-col gap-6">
        <div className="flex items-center gap-2 text-sm font-medium text-white/70">
          <Sparkles className="size-4 text-[color:var(--color-accent-solid)]" aria-hidden="true" />
          {t("availableTokens")}
        </div>
        <p className="flex items-baseline gap-3">
          <CountUp
            value={wallet.available}
            className="text-5xl leading-none font-extrabold text-[color:var(--color-accent-solid)] sm:text-6xl"
          />
          <span className="text-base font-semibold text-white/80">{t("token")}</span>
        </p>
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <div>
            <dt className="text-white/60">{t("balance")}</dt>
            <dd className="font-semibold tabular-nums">{number.format(wallet.balance)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-white/60">
              <Lock className="size-3" aria-hidden="true" />
              {t("reserved")}
            </dt>
            <dd className="font-semibold tabular-nums">{number.format(wallet.reserved)}</dd>
          </div>
        </dl>
        {!wallet.claimed ? (
          <Button
            onClick={onClaim}
            loading={claiming}
            className="self-start bg-[color:var(--color-accent-solid)] text-[color:var(--color-accent-contrast)]"
          >
            <Gift className="size-4" aria-hidden="true" />
            {t("claimWelcome", { count: wallet.welcome })}
          </Button>
        ) : null}
      </div>
    </section>
  );
}
