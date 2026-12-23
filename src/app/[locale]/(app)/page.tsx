"use client";

import { useTranslations } from "next-intl";
import { useCurrentUser } from "@/lib/auth/client";
import { useTodayPlan } from "@/features/study-plans/hooks/useStudyPlans";
import { TodayPanel, TodayEmpty } from "@/features/study-plans/TodayPanel";
import { useIsClient } from "@/lib/utils/use-is-client";
import { Reveal } from "@/components/motion/Reveal";
import { CharacterGrid } from "@/components/brand/CharacterGrid";
import { ExamCountdownCard } from "@/features/exams/ExamCountdownCard";
import { MistakesDueCard } from "@/features/mistakes/MistakesDueCard";
import { StudyReferenceCard } from "@/features/health/StudyReferenceCard";
import { HomeHero } from "@/features/home/HomeHero";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";

export default function HomePage() {
  const t = useTranslations();
  const { data: user } = useCurrentUser();
  const today = useTodayPlan();

  // `user` comes from a client-only query with no SSR data, so the server
  // always renders the name-less greeting. On a fast localhost round trip
  // the query can resolve before React finishes hydrating, and reading
  // `user?.full_name` directly here made the client's *first* render
  // already include the name — a genuine hydration mismatch (found live in
  // Phase 2.5 QA, reproducible on a cold load). `useIsClient` keeps the
  // first client render identical to the server's, then upgrades to the
  // personalized greeting once hydration is done.
  const mounted = useIsClient();

  return (
    <div>
      <HomeHero name={mounted ? user?.full_name : undefined} />

      <div className="mb-8 grid gap-4 empty:hidden sm:grid-cols-2">
        <MistakesDueCard />
        <ExamCountdownCard />
        <StudyReferenceCard />
      </div>

      <section className="mb-10">
        <SectionHeader title={t("home.todayTasks")} />
        {today.isPending ? (
          <LoadingState />
        ) : today.isError ? (
          <ApiErrorState error={today.error} onRetry={() => today.refetch()} />
        ) : today.data.tasks.length === 0 ? (
          <TodayEmpty />
        ) : (
          <TodayPanel
            completed={today.data.summary.completed_tasks}
            total={today.data.summary.total_tasks}
            tasks={today.data.tasks}
          />
        )}
      </section>

      <Reveal>
        <section>
          <SectionHeader title={t("characters.hub.title")} />
          <CharacterGrid />
        </section>
      </Reveal>
    </div>
  );
}
