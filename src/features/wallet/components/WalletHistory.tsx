"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowDownLeft, ArrowUpRight, Gift } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { LedgerKind, PaymentStatus, Wallet } from "../types";

const STATUS_VARIANT: Record<PaymentStatus, "warning" | "success" | "destructive"> = {
  pending: "warning",
  credited: "success",
  rejected: "destructive",
};

const KIND_ICON: Record<LedgerKind, typeof Gift> = {
  welcome: Gift,
  cash: ArrowDownLeft,
  usage: ArrowUpRight,
};

export function WalletHistory({ wallet }: { wallet: Wallet }) {
  const t = useTranslations("wallet");
  const locale = useLocale();
  const when = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  const number = new Intl.NumberFormat(locale, { signDisplay: "exceptZero" });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section aria-labelledby="wallet-payments">
        <h2 id="wallet-payments" className="mb-3 text-lg font-bold text-[color:var(--color-ink)]">
          {t("payments")}
        </h2>
        <Card className="p-0">
          {wallet.payments.length === 0 ? (
            <p className="p-5 text-sm text-[color:var(--color-ink-soft)]">{t("noPayments")}</p>
          ) : (
            <ul>
              {wallet.payments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex items-center justify-between gap-3 border-b border-[color:var(--color-border)] px-4 py-3 last:border-0"
                >
                  <div className="min-w-0">
                    <p
                      dir="ltr"
                      className="truncate text-start text-sm font-semibold text-[color:var(--color-ink)]"
                    >
                      {payment.reference}
                    </p>
                    <p className="text-xs text-[color:var(--color-ink-soft)] tabular-nums">
                      {number.format(payment.tokens)} {t("token")} · {payment.amount}{" "}
                      {payment.currency}
                    </p>
                    {payment.status === "rejected" && payment.reason ? (
                      <p className="mt-0.5 text-xs text-[color:var(--color-destructive)]">
                        {payment.reason}
                      </p>
                    ) : null}
                  </div>
                  <Badge variant={STATUS_VARIANT[payment.status]}>
                    {t(`status.${payment.status}`)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section aria-labelledby="wallet-ledger">
        <h2 id="wallet-ledger" className="mb-3 text-lg font-bold text-[color:var(--color-ink)]">
          {t("ledger")}
        </h2>
        <Card className="p-0">
          {wallet.entries.length === 0 ? (
            <p className="p-5 text-sm text-[color:var(--color-ink-soft)]">{t("noEntries")}</p>
          ) : (
            <ul>
              {wallet.entries.map((entry) => {
                const Icon = KIND_ICON[entry.kind];
                return (
                  <li
                    key={entry.id}
                    className="flex items-center gap-3 border-b border-[color:var(--color-border)] px-4 py-3 last:border-0"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-bg-soft)] text-[color:var(--color-ink-soft)]"
                    >
                      <Icon className="size-4 rtl:-scale-x-100" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[color:var(--color-ink)]">
                        {t(`kind.${entry.kind}`)}
                      </p>
                      <time
                        dateTime={entry.created}
                        className="text-xs text-[color:var(--color-ink-faint)]"
                      >
                        {when.format(new Date(entry.created))}
                      </time>
                    </div>
                    <span
                      dir="ltr"
                      className={
                        entry.delta < 0
                          ? "text-sm font-bold text-[color:var(--color-ink-soft)] tabular-nums"
                          : "text-sm font-bold text-[color:var(--color-success)] tabular-nums"
                      }
                    >
                      {number.format(entry.delta)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
