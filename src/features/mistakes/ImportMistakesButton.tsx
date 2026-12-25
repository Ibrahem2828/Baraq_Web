"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { NotebookPen } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { ApiErrorText, useRateLimitWait } from "@/components/feedback/ApiErrorText";
import { useToast } from "@/components/feedback/Toast";
import { useImportFromAttempt } from "./hooks/useMistakes";

/** Quiz result action: copy this attempt's wrong answers into the notebook (idempotent on the server). */
export function ImportMistakesButton({ attemptId }: { attemptId: number }) {
  const t = useTranslations("mistakes.import");
  const { toast } = useToast();
  const importer = useImportFromAttempt();
  const [added, setAdded] = useState<number | null>(null);
  const busy = useRef(false);
  const wait = useRateLimitWait(importer.error);

  const run = () => {
    if (busy.current || importer.isPending || wait > 0) return;
    busy.current = true;
    importer.mutate(attemptId, {
      onSuccess: (created) => {
        setAdded(created.length);
        toast({
          title: created.length > 0 ? t("added", { count: created.length }) : t("alreadyThere"),
          variant: "success",
        });
      },
      onSettled: () => {
        busy.current = false;
      },
    });
  };

  if (added !== null) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm font-semibold text-[color:var(--color-success)]">
          {added > 0 ? t("added", { count: added }) : t("alreadyThere")}
        </p>
        <Button asChild variant="secondary" size="sm">
          <Link href="/mistakes">{t("open")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button variant="secondary" onClick={run} loading={importer.isPending} disabled={wait > 0}>
        <NotebookPen className="size-4" aria-hidden="true" />
        {t("action")}
      </Button>
      {importer.isError ? <ApiErrorText error={importer.error} /> : null}
    </div>
  );
}
