"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Copy, ExternalLink, ImagePlus, Landmark } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useApiErrorMessage } from "@/lib/api/useApiErrorMessage";
import { cn } from "@/lib/utils/cn";
import { useSubmitReceipt } from "../hooks/useWallet";
import type { Wallet } from "../types";
import { currencyLabel, isValidReference, receiptProblem } from "../validate";
import { PricingCard } from "./PricingCard";
import { SHAM_CASH_ACCOUNT, ShamCashTransfer } from "./ShamCashTransfer";

function Step({ n, title, done }: { n: number; title: string; done: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors duration-[var(--duration-normal)]",
          done
            ? "bg-[color:var(--color-success-solid)] text-white"
            : "bg-[color:var(--color-bg-soft)] text-[color:var(--color-ink-soft)]",
        )}
      >
        {done ? <Check className="size-4" /> : n}
      </span>
      <h3 className="text-sm font-bold text-[color:var(--color-ink)]">{title}</h3>
    </div>
  );
}

/** Submit a Sham Cash receipt against the server's current package quote. */
export function TopUp({ wallet }: { wallet: Wallet }) {
  const t = useTranslations("wallet");
  const locale = useLocale();
  const errorMessage = useApiErrorMessage();
  const submit = useSubmitReceipt();
  const groupId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [quote, setQuote] = useState("");
  const [reference, setReference] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const offer = wallet.packages.find((candidate) => candidate.quote === quote);
  const hasQr = wallet.sham_cash_account === SHAM_CASH_ACCOUNT;
  const refValid = isValidReference(reference);
  const canSend = Boolean(offer && file && refValid) && !submit.isPending;

  function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!next) return;
    const problem = receiptProblem(next);
    setFileError(problem ? t(`receipt.${problem}`) : null);
    setFile(problem ? null : next);
  }

  function send() {
    if (!canSend || !file) return;
    submit.mutate(
      { quote, reference, receipt: file },
      {
        onSuccess: () => {
          setSent(true);
          setQuote("");
          setReference("");
          setFile(null);
        },
      },
    );
  }

  const link = wallet.payment?.link ?? "";
  const words = (wallet.payment?.instructions ?? wallet.instructions).trim();

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (wallet.packages.length === 0) {
    return (
      <Card>
        <p className="text-sm text-[color:var(--color-ink-soft)]">{t("topUpUnavailable")}</p>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-6">
      <div className="flex items-center gap-2 text-[color:var(--color-ink)]">
        <Landmark className="size-5 text-[color:var(--color-accent)]" aria-hidden="true" />
        <h2 className="text-lg font-bold">{t("topUpTitle")}</h2>
      </div>

      <div className="flex flex-col gap-3">
        <Step n={1} title={t("step1")} done={Boolean(offer)} />
        <div
          role="radiogroup"
          aria-labelledby={groupId}
          className="grid grid-cols-1 gap-5 pt-3 md:grid-cols-3"
        >
          <span id={groupId} className="sr-only">
            {t("step1")}
          </span>
          {wallet.packages.map((offer) => (
            <PricingCard
              key={offer.quote}
              offer={offer}
              selected={offer.quote === quote}
              disabled={submit.isPending}
              onSelect={() => {
                if (offer.quote !== quote) {
                  setReference("");
                  setFile(null);
                  setFileError(null);
                  submit.reset();
                }
                setQuote(offer.quote);
                setSent(false);
              }}
            />
          ))}
        </div>
      </div>

      {offer ? (
        <div className="message-in flex flex-col gap-4">
          <Step n={2} title={t("paymentMethod")} done />
          <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[color:var(--color-border)] p-3 font-semibold">
            <Landmark className="size-4 text-[color:var(--color-accent)]" aria-hidden="true" />
            {t("shamCash")}
          </div>
          <Step n={3} title={t("step2")} done={refValid} />
          <p className="text-sm font-semibold text-[color:var(--color-ink)]">
            {t("amountDue", {
              amount: new Intl.NumberFormat(locale).format(Number(offer.amount)),
              currency: currencyLabel(offer.currency, locale),
            })}
          </p>
          {hasQr ? (
            <ShamCashTransfer amount={offer.amount} currency={currencyLabel(offer.currency, locale)} />
          ) : words ? (
            <p className="rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] p-4 text-sm leading-7 whitespace-pre-wrap text-[color:var(--color-ink)]">
              {words}
            </p>
          ) : null}
          {link ? (
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="press inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[color:var(--color-accent-solid)] px-4 py-2.5 text-sm font-bold text-[color:var(--color-accent-contrast)]"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
                {t("payOpen")}
              </a>
              <Button type="button" variant="outline" onClick={() => void copyLink()}>
                <Copy className="size-4" aria-hidden="true" />
                {copied ? t("payCopied") : t("payCopy")}
              </Button>
            </div>
          ) : null}
          <Step n={4} title={t("step3")} done={Boolean(file) && refValid} />
          <p className="text-xs text-[color:var(--color-ink-soft)]">{t("receipt.hint")}</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png"
            className="sr-only"
            onChange={pick}
            tabIndex={-1}
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" disabled={submit.isPending} onClick={() => fileRef.current?.click()}>
              <ImagePlus className="size-4" aria-hidden="true" />
              {file ? t("receipt.change") : t("receipt.choose")}
            </Button>
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- local blob preview, not optimisable
              <img
                src={preview}
                alt={t("receipt.previewAlt")}
                className="h-16 w-16 rounded-[var(--radius-sm)] border border-[color:var(--color-border)] object-cover"
              />
            ) : null}
          </div>
          {fileError ? (
            <p role="alert" className="text-xs text-[color:var(--color-destructive)]">
              {fileError}
            </p>
          ) : null}
          <Input
            label={t("reference")}
            dir="ltr"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={90}
            value={reference}
            disabled={submit.isPending}
            onChange={(event) => setReference(event.target.value)}
            error={reference && !refValid ? t("referenceInvalid") : undefined}
          />

          {submit.isError ? (
            <p role="alert" className="text-xs text-[color:var(--color-destructive)]">
              {errorMessage(submit.error)} {t("checkHistory")}
            </p>
          ) : null}
          <Button size="lg" onClick={send} disabled={!canSend} loading={submit.isPending}>
            {t("send")}
          </Button>
        </div>
      ) : null}

      {sent ? (
        <p
          role="status"
          className="message-in flex items-center gap-2 text-sm font-medium text-[color:var(--color-success)]"
        >
          <Check className="size-4" aria-hidden="true" />
          {t("sent")}
        </p>
      ) : null}
    </Card>
  );
}
