"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Pause, Play, RotateCcw, Timer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";
import { remaining } from "./schedule";

const PRESETS = [15, 25, 45] as const;

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * A deadline-based focus timer: it computes the time left from a fixed end
 * instant, so a background tab or a throttled interval cannot make it drift.
 */
export function FocusTimer() {
  const t = useTranslations("study.focus");
  const [minutes, setMinutes] = useState<(typeof PRESETS)[number]>(25);
  const [left, setLeft] = useState(25 * 60);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const total = minutes * 60;
  const deadlineRef = useRef<number | null>(null);

  useEffect(() => {
    deadlineRef.current = deadline;
    if (deadline === null) return;
    const tick = () => {
      const end = deadlineRef.current;
      if (end === null) return;
      const seconds = remaining(end, Date.now(), total);
      setLeft(seconds);
      if (seconds === 0) {
        setDeadline(null);
        setFinished(true);
      }
    };
    const timer = window.setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline, total]);

  const running = deadline !== null;
  const choose = (value: (typeof PRESETS)[number]) => {
    setMinutes(value);
    setLeft(value * 60);
    setDeadline(null);
    setFinished(false);
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center gap-2 text-[color:var(--color-ink)]">
        <Timer className="size-5 text-[color:var(--color-accent)]" aria-hidden="true" />
        <h3 className="text-base font-bold">{t("title")}</h3>
      </div>
      <div role="radiogroup" aria-label={t("length")} className="flex gap-2">
        {PRESETS.map((value) => (
          <Button
            key={value}
            size="sm"
            variant={minutes === value ? "primary" : "outline"}
            role="radio"
            aria-checked={minutes === value}
            disabled={running}
            onClick={() => choose(value)}
          >
            {t("minutes", { count: value })}
          </Button>
        ))}
      </div>
      <p
        role="timer"
        aria-live="off"
        className="text-5xl font-extrabold text-[color:var(--color-ink)] tabular-nums"
      >
        {clock(left)}
      </p>
      <Progress value={total - left} max={total} className="[&>div:first-child]:hidden" />
      {finished ? (
        <p
          role="status"
          className="message-in text-sm font-medium text-[color:var(--color-success)]"
        >
          {t("done")}
        </p>
      ) : null}
      <div className="flex gap-3">
        <Button
          onClick={() => {
            setFinished(false);
            setDeadline(running ? null : Date.now() + left * 1000);
          }}
        >
          {running ? (
            <Pause className="size-4" aria-hidden="true" />
          ) : (
            <Play className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          )}
          {running ? t("pause") : left === total ? t("start") : t("resume")}
        </Button>
        <Button variant="ghost" onClick={() => choose(minutes)}>
          <RotateCcw className="size-4" aria-hidden="true" />
          {t("reset")}
        </Button>
      </div>
    </Card>
  );
}
