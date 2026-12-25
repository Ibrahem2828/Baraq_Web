"use client";

import { useState } from "react";
import Image from "next/image";
import { Copy, Download, Maximize2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export const SHAM_CASH_ACCOUNT = "311aaa83225199c444a79dc92fe7c6e9";
const cardImage = "/sham-cash-account.png";

export function ShamCashTransfer({ amount, currency }: { amount: string; currency: string }) {
  const t = useTranslations("wallet");
  const [expanded, setExpanded] = useState(false);
  const [feedback, setFeedback] = useState("");
  const payment = <bdi dir="ltr">{amount} {currency}</bdi>;

  async function copyAccount() {
    try {
      await navigator.clipboard.writeText(SHAM_CASH_ACCOUNT);
      setFeedback(t("copiedAccount"));
    } catch {
      setFeedback(t("copyAccountFallback"));
    }
  }

  return (
    <div className="grid justify-items-center gap-4 rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] p-4 sm:grid-cols-[minmax(0,1fr)_9rem] sm:items-center sm:justify-items-stretch">
      <div className="min-w-0 text-center sm:text-start">
        <p className="text-base font-bold text-[color:var(--color-ink)]">
          {t.rich("transferAmount", { amount: () => payment })}
        </p>
        <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]">{t("scanOrCopy")}</p>
        <div className="mt-3 text-sm text-[color:var(--color-ink)]">
          <p>{t("accountLabel")}</p>
          <bdi dir="ltr" className="break-all font-mono text-xs">{SHAM_CASH_ACCOUNT}</bdi>
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
          <Button type="button" variant="outline" size="sm" onClick={copyAccount}>
            <Copy className="size-4" aria-hidden="true" />{t("copyAccount")}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setExpanded(true)}>
            <Maximize2 className="size-4" aria-hidden="true" />{t("enlargeQr")}
          </Button>
          <a
            href={cardImage}
            download="baraq-sham-cash.png"
            className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-sm)] px-3 text-sm font-semibold text-[color:var(--color-ink)] underline underline-offset-4"
          >
            <Download className="size-4" aria-hidden="true" />{t("downloadQr")}
          </a>
        </div>
        <p role="status" className="mt-2 text-xs text-[color:var(--color-ink-soft)]">{feedback}</p>
      </div>
      <Image src={cardImage} alt={t("qrAlt")} width={720} height={960} unoptimized
        className="w-36 rounded-[var(--radius-sm)]" />
      <Modal open={expanded} onOpenChange={setExpanded} title={t("qrAlt")}
        description={t("scanOrCopy")}>
        <Image src={cardImage} alt={t("qrAlt")} width={720} height={960} unoptimized
          className="mx-auto max-h-[62dvh] w-auto object-contain" />
      </Modal>
    </div>
  );
}
