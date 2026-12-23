"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Info, Search } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { EmptyState } from "@/components/feedback/EmptyState";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { useStudentProfile } from "@/features/students/hooks/useStudentProfile";
import type { HealthReferenceDrugClass, HealthReferenceTerm } from "@/types/domain";
import { hasFaculty } from "./faculty";
import { useHealthReference } from "./hooks/useHealthReference";
import { filterDrugClasses, filterTerms } from "./reference";

/** A Latin/English name inside Arabic text: its own left-to-right island so punctuation does not jump. */
function Latin({ children, className }: { children: string; className?: string }) {
  return (
    <bdi dir="ltr" className={className}>
      {children}
    </bdi>
  );
}

function TermCard({ item }: { item: HealthReferenceTerm }) {
  const t = useTranslations("reference");
  // The server sends a slug ("physiology"); show it in the reader's language, and the raw slug only for a category this client does not know yet.
  const category = item.category ? (t.has(`categories.${item.category}`) ? t(`categories.${item.category}`) : item.category) : "";
  return (
    <Card className="flex flex-col gap-2 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-base font-bold text-[color:var(--color-ink)]">
          <Latin>{item.term}</Latin>
        </h3>
        {category ? <Badge variant="neutral">{category}</Badge> : null}
      </div>
      {item.term_ar ? (
        <p dir="auto" lang="ar" className="text-sm font-semibold text-[color:var(--color-ink)]">
          {item.term_ar}
        </p>
      ) : null}
      <p
        dir="auto"
        lang="ar"
        className="text-sm leading-relaxed text-[color:var(--color-ink-soft)]"
      >
        {item.definition_ar}
      </p>
    </Card>
  );
}

function DrugClassCard({ item }: { item: HealthReferenceDrugClass }) {
  const t = useTranslations("reference");
  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-base font-bold text-[color:var(--color-ink)]">
          <Latin>{item.name}</Latin>
        </h3>
        {item.name_ar ? (
          <p dir="auto" lang="ar" className="text-sm font-semibold text-[color:var(--color-ink)]">
            {item.name_ar}
          </p>
        ) : null}
      </div>
      {item.examples.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold text-[color:var(--color-ink-soft)]">
            {t("examples")}
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {item.examples.map((example) => (
              <li key={example}>
                <Badge variant="accent">
                  <Latin>{example}</Latin>
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <dl className="flex flex-col gap-2 text-sm">
        <div>
          <dt className="text-xs font-semibold text-[color:var(--color-ink-soft)]">
            {t("mechanism")}
          </dt>
          <dd dir="auto" lang="ar" className="leading-relaxed text-[color:var(--color-ink)]">
            {item.mechanism_ar}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-[color:var(--color-ink-soft)]">
            {t("adverse")}
          </dt>
          <dd dir="auto" lang="ar" className="leading-relaxed text-[color:var(--color-ink)]">
            {item.adverse_ar}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

function ResultList<T>({ items, render }: { items: T[]; render: (item: T) => React.ReactNode }) {
  const t = useTranslations("reference");
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Search className="size-6" aria-hidden="true" />}
        title={t("noResults")}
        className="py-10"
      />
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="text-xs text-[color:var(--color-ink-soft)]">
        {t("count", { count: items.length })}
      </p>
      <ul className="flex flex-col gap-3">
        {items.map((item, index) => (
          <li key={index}>{render(item)}</li>
        ))}
      </ul>
    </div>
  );
}

export function ReferencePanel() {
  const t = useTranslations("reference");
  const locale = useLocale();
  const profile = useStudentProfile();
  const faculty = hasFaculty(profile.data?.faculty) ? profile.data?.faculty : undefined;
  const reference = useHealthReference(faculty);
  const [query, setQuery] = useState("");

  const terms = useMemo(
    () => filterTerms(reference.data?.terms ?? [], query),
    [reference.data, query],
  );
  const drugs = useMemo(
    () => filterDrugClasses(reference.data?.drug_classes ?? [], query),
    [reference.data, query],
  );

  if (profile.isPending) return <LoadingState />;
  if (!faculty) {
    return (
      <EmptyState
        title={t("noFaculty")}
        action={
          <Link href="/settings/profile">
            <Button variant="outline">{t("openProfile")}</Button>
          </Link>
        }
      />
    );
  }
  if (reference.isPending) return <LoadingState />;
  if (reference.isError) {
    return (
      <ErrorState
        title={t("loadError")}
        retryLabel={t("retry")}
        onRetry={() => reference.refetch()}
      />
    );
  }

  const disclaimer = locale === "ar" ? reference.data.disclaimer.ar : reference.data.disclaimer.en;

  return (
    <div className="flex flex-col gap-5">
      <div
        role="note"
        className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-warning)]/30 bg-[color:var(--color-warning-bg)] p-4 text-sm"
      >
        <Info
          className="mt-0.5 size-5 shrink-0 text-[color:var(--color-warning)]"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-0.5">
          <p className="font-semibold text-[color:var(--color-ink)]">{t("disclaimerTitle")}</p>
          <p className="text-[color:var(--color-ink-soft)]">{disclaimer}</p>
        </div>
      </div>

      <Input
        type="search"
        label={t("searchLabel")}
        placeholder={t("search")}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        startSlot={<Search className="size-4" aria-hidden="true" />}
      />

      <Tabs
        dir={locale === "ar" ? "rtl" : "ltr"}
        items={[
          {
            value: "terms",
            label: t("tabTerms"),
            content: <ResultList items={terms} render={(item) => <TermCard item={item} />} />,
          },
          {
            value: "drugs",
            label: t("tabDrugs"),
            content: <ResultList items={drugs} render={(item) => <DrugClassCard item={item} />} />,
          },
        ]}
      />
    </div>
  );
}
