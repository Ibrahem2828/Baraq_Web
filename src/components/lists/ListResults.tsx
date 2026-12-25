"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";
import { StaggerIn, StaggerItem } from "@/components/motion/FadeIn";
import { cn } from "@/lib/utils/cn";
import { FilterChips, type FilterOption } from "./FilterChips";
import type { ListFilterValue } from "./useListFilter";

export const LIST_GRID_CLASS = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";

/**
 * The shared query-state ladder for a list page:
 * pending → loading, error → retryable API error, empty → the caller's empty
 * state, otherwise the children. Keeps every list page's loading/error/empty
 * DOM and copy identical.
 */
export function ListState({
  isPending,
  isError,
  error,
  onRetry,
  isEmpty,
  empty,
  children,
}: {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  /** Whether the loaded list has no items at all. */
  isEmpty: boolean;
  /** Rendered when the list is empty (typically an `EmptyState`). */
  empty: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations();

  if (isPending) return <LoadingState label={t("common.loading")} />;
  if (isError) return <ApiErrorState error={error} onRetry={onRetry} />;
  if (isEmpty) return <>{empty}</>;
  return <>{children}</>;
}

/**
 * The shared staggered card grid: one `StaggerItem` ("h-full") per item
 * inside a `StaggerIn` keyed by the active filter so a filter change replays
 * the entrance animation.
 */
export function ListGrid<TItem>({
  items,
  getKey,
  renderItem,
  animationKey,
  className,
}: {
  items: readonly TItem[];
  getKey: (item: TItem) => string | number;
  renderItem: (item: TItem, index: number) => ReactNode;
  /** Changing this key remounts the grid (pass the active filter). */
  animationKey?: string;
  className?: string;
}) {
  return (
    <StaggerIn key={animationKey} className={cn(LIST_GRID_CLASS, className)}>
      {items.map((item, index) => (
        <StaggerItem key={getKey(item)} className="h-full">
          {renderItem(item, index)}
        </StaggerItem>
      ))}
    </StaggerIn>
  );
}

/**
 * Complete state machine for a status-filtered list page: the shared
 * `ListState` ladder, then filter chips, the "no match" notice when the
 * active filter hides everything, and the staggered grid of visible items.
 */
export function ListResults<TItem, TFilter extends string>({
  isPending,
  isError,
  error,
  onRetry,
  items,
  filter,
  onFilterChange,
  options,
  visibleItems,
  empty,
  noMatchLabel,
  getKey,
  renderItem,
  gridClassName,
}: {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  /** Every loaded item; drives the empty state. */
  items: readonly TItem[];
  filter: ListFilterValue<TFilter>;
  onFilterChange: (value: ListFilterValue<TFilter>) => void;
  options: FilterOption<ListFilterValue<TFilter>>[];
  /** Items matching `filter` (from `useListFilter`). */
  visibleItems: readonly TItem[];
  /** Shown when there are no items at all. */
  empty: ReactNode;
  /** Shown when the selected filter matches none of the loaded items. */
  noMatchLabel: string;
  getKey: (item: TItem) => string | number;
  renderItem: (item: TItem, index: number) => ReactNode;
  gridClassName?: string;
}) {
  const t = useTranslations();

  return (
    <ListState
      isPending={isPending}
      isError={isError}
      error={error}
      onRetry={onRetry}
      isEmpty={items.length === 0}
      empty={empty}
    >
      <FilterChips
        label={t("lists.filterLabel")}
        value={filter}
        onChange={onFilterChange}
        options={options}
      />
      {visibleItems.length === 0 ? (
        <p className="py-10 text-center text-sm text-[color:var(--color-ink-soft)]">
          {noMatchLabel}
        </p>
      ) : (
        <ListGrid
          items={visibleItems}
          getKey={getKey}
          renderItem={renderItem}
          animationKey={filter}
          className={gridClassName}
        />
      )}
    </ListState>
  );
}
