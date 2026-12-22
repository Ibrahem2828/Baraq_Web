"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Reveal } from "@/components/motion/Reveal";
import { useClaimWelcome, useWallet } from "../hooks/useWallet";
import { TokenCard } from "./TokenCard";
import { TopUp } from "./TopUp";
import { WalletHistory } from "./WalletHistory";

/** The learner's token wallet: balance, Sham Cash top-up, and history. Same flow as the mobile app. */
export function WalletPanel() {
  const t = useTranslations();
  const [page, setPage] = useState(1);
  const wallet = useWallet(page);
  const claim = useClaimWelcome();

  if (wallet.isPending) {
    return (
      <div aria-hidden="true" className="flex flex-col gap-4">
        <Skeleton className="h-52 w-full rounded-[var(--radius-lg)]" />
        <Skeleton className="h-40 w-full rounded-[var(--radius-lg)]" />
      </div>
    );
  }
  if (wallet.isError || !wallet.data) {
    return (
      <ErrorState
        title={t("wallet.unavailable")}
        retryLabel={t("common.retry")}
        onRetry={() => wallet.refetch()}
      />
    );
  }

  const data = wallet.data;

  return (
    <div className="flex flex-col gap-6">
      <TokenCard wallet={data} onClaim={() => claim.mutate()} claiming={claim.isPending} />
      {page === 1 ? (
        <Reveal>
          <TopUp wallet={data} />
        </Reveal>
      ) : null}
      <WalletHistory wallet={data} />
      <div className="flex gap-3">
        {data.more ? (
          <Button variant="outline" onClick={() => setPage((p) => p + 1)}>
            {t("wallet.older")}
          </Button>
        ) : null}
        {page > 1 ? (
          <Button variant="ghost" onClick={() => setPage(1)}>
            {t("wallet.newest")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
