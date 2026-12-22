"use client";

import { useTranslations } from "next-intl";
import { useMySubscription, usePlans } from "@/features/subscriptions/hooks/useSubscriptions";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Progress } from "@/components/ui/Progress";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { StaggerIn, StaggerItem } from "@/components/motion/FadeIn";
import { WalletPanel } from "@/features/wallet/components/WalletPanel";
import { useLocale } from "next-intl";

/**
 * Plan limits arrive from the backend as its own `max_*` dictionary keys, and
 * the page used to title-case them straight onto the screen -- an Arabic
 * student read "Max ai requests per month" and "Max storage mb". Every key the
 * backend defines (apps/subscriptions/constants.py) has a translation under
 * `subscription.limitLabels`; `humanizeKey` stays as the fallback so a key
 * added on the server later degrades to readable English instead of throwing.
 */
function humanizeKey(key: string): string {
  return key.replace(/_/g, " ").replace(/^\w/, (char) => char.toUpperCase());
}

export default function SubscriptionPage() {
  const t = useTranslations();
  const locale = useLocale();
  const subscription = useMySubscription();
  const plans = usePlans();

  const limitLabel = (key: string) =>
    t.has(`subscription.limitLabels.${key}`) ? t(`subscription.limitLabels.${key}`) : humanizeKey(key);

  const statusLabel = (status: string) =>
    t.has(`subscription.status.${status}`) ? t(`subscription.status.${status}`) : status;

  /**
   * `price` is a decimal string on the wire. Intl places the currency symbol
   * and the separators the way the reader's locale expects, which the old
   * `{price} {currency}` concatenation ("0.00 USD", in that order, inside an
   * RTL paragraph) did not. A zero-priced plan reads as free rather than as a
   * price of nothing.
   *
   * `-u-nu-latn` pins the digits to Latin. Plain "ar" resolves to the `arab`
   * numbering system, which would print "٩٫٩٩" here while every other number
   * this app renders -- usage counts, percentages, dates -- is a plain JS
   * number in Latin digits. Latin is also what Syria writes.
   */
  const priceLabel = (price: string | number, currency: string) => {
    const amount = Number(price);
    if (!Number.isFinite(amount)) return `${price} ${currency}`;
    if (amount === 0) return t("subscription.free");
    try {
      return new Intl.NumberFormat(`${locale}-u-nu-latn`, {
        style: "currency",
        currency,
      }).format(amount);
    } catch {
      return `${amount} ${currency}`;
    }
  };

  if (subscription.isPending) return <LoadingState label={t("common.loading")} />;
  if (subscription.isError || !subscription.data) {
    return (
      <ErrorState
        title={t("errors.UNKNOWN")}
        retryLabel={t("common.retry")}
        onRetry={() => subscription.refetch()}
      />
    );
  }

  const data = subscription.data;
  const usageKeys = Object.keys(data.limits);

  return (
    <div>
      <PageHeader title={t("subscription.title")} description={t("subscription.subtitle")} />

      <div className="flex flex-col gap-8">
        <section aria-labelledby="wallet-title">
          <SectionHeader title={t("wallet.title")} />
          <WalletPanel />
        </section>

        <section>
          <SectionHeader title={t("subscription.currentPlan")} />
          <Card className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-[color:var(--color-ink)]">{data.plan.name}</h3>
              <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]">
                {data.plan.description}
              </p>
            </div>
            <div className="text-end">
              <p className="text-2xl font-bold text-[color:var(--color-ink)] [font-variant-numeric:tabular-nums]">
                {priceLabel(data.plan.price, data.plan.currency)}
              </p>
              {data.subscription ? (
                <Badge variant={data.has_entitlement ? "success" : "warning"} className="mt-1">
                  {statusLabel(
                    !data.has_entitlement &&
                      (data.subscription.status === "active" ||
                        data.subscription.status === "trialing")
                      ? "expired"
                      : data.subscription.status,
                  )}
                </Badge>
              ) : null}
            </div>
          </Card>
        </section>

        {usageKeys.length > 0 ? (
          <section>
            <SectionHeader title={t("subscription.usage")} />
            <Card className="flex flex-col gap-5">
              {usageKeys.map((key) => {
                // `usage` (SubscriptionUsage) and `limits`/`remaining` use
                // unrelated key names (e.g. `khota_requests` vs
                // `max_khota_requests_per_month`) — verified against a live
                // backend instance in Phase 2. `limits`/`remaining` share the
                // same `max_*` keys, so derive `used` from those two instead
                // of indexing into `usage` (which Phase 1 did — always
                // producing 0, since the key never matched).
                const limit = data.limits[key] ?? 0;
                const remaining = data.remaining[key] ?? limit;
                const used = Math.max(limit - remaining, 0);
                return (
                  <div key={key} className="flex flex-col gap-1.5">
                    <Progress
                      value={used}
                      max={Math.max(limit, 1)}
                      label={`${limitLabel(key)} · ${t("subscription.remaining", { count: remaining })}`}
                    />
                  </div>
                );
              })}
            </Card>
          </section>
        ) : null}

        <section>
          <SectionHeader title={t("subscription.limits")} />
          {plans.isPending ? (
            <LoadingState label={t("common.loading")} />
          ) : plans.isError ? (
            <ErrorState
              title={t("errors.UNKNOWN")}
              retryLabel={t("common.retry")}
              onRetry={() => plans.refetch()}
            />
          ) : (
            <StaggerIn className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {plans.data.items.map((plan) => (
                <StaggerItem key={plan.id}>
                  <Card
                    className={
                      plan.id === data.plan.id
                        ? "flex h-full flex-col gap-4 border-[color:var(--color-accent-solid)]"
                        : "flex h-full flex-col gap-4"
                    }
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[color:var(--color-ink)]">
                          {plan.name}
                        </h3>
                        {plan.id === data.plan.id ? (
                          <Badge variant="accent">{t("subscription.currentPlan")}</Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]">
                        {plan.description}
                      </p>
                    </div>
                    <p className="text-xl font-bold text-[color:var(--color-ink)] [font-variant-numeric:tabular-nums]">
                      {priceLabel(plan.price, plan.currency)}
                    </p>
                    <ul className="flex flex-col gap-1.5 text-sm text-[color:var(--color-ink-soft)]">
                      {Object.entries(plan.limits).map(([key, value]) => (
                        <li key={key} className="flex items-baseline justify-between gap-3">
                          <span className="min-w-0 break-words">{limitLabel(key)}</span>
                          <span className="shrink-0 font-semibold text-[color:var(--color-ink)] [font-variant-numeric:tabular-nums]">
                            {value}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto flex flex-col gap-1.5">
                      <Button variant="outline" size="sm" disabled className="w-full">
                        {t("subscription.upgrade")}
                      </Button>
                      <p className="text-center text-xs text-[color:var(--color-ink-faint)]">
                        {t("subscription.upgradeUnavailable")}
                      </p>
                    </div>
                  </Card>
                </StaggerItem>
              ))}
            </StaggerIn>
          )}
        </section>
      </div>
    </div>
  );
}
