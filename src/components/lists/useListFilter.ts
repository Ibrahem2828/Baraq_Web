"use client";

import { useCallback, useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { FilterOption } from "./FilterChips";

/** `"all"` shows every item; any other value is one of the item statuses. */
export type ListFilterValue<TFilter extends string> = "all" | TFilter;

export interface UseListFilterOptions<TItem, TFilter extends string> {
  /** Every loaded item, unfiltered. */
  items: readonly TItem[];
  /** Reads the status an item is counted and filtered by. */
  getStatus: (item: TItem) => TFilter;
  /** Statuses in chip order; empty statuses are omitted from `options`. */
  statuses: readonly TFilter[];
  /** Localized label for a status chip. */
  getLabel: (status: TFilter) => string;
  /** Localized label for the "all" chip. */
  allLabel: string;
}

export interface UseListFilterResult<TItem, TFilter extends string> {
  filter: ListFilterValue<TFilter>;
  setFilter: Dispatch<SetStateAction<ListFilterValue<TFilter>>>;
  /** `all` first, then every status that currently has at least one item. */
  options: FilterOption<ListFilterValue<TFilter>>[];
  /** The items matching the selected filter. */
  visibleItems: TItem[];
  /** Number of items with the given status (0 when none). */
  countOf: (status: TFilter) => number;
  /** Total number of loaded items. */
  total: number;
}

/**
 * Filter state, status counts and the `FilterOption[]` chips for a status-
 * filtered list page. Pure view logic: callers keep the query and the empty
 * state; `ListResults` renders `filter`, `options` and `visibleItems`.
 */
export function useListFilter<TItem, TFilter extends string>({
  items,
  getStatus,
  statuses,
  getLabel,
  allLabel,
}: UseListFilterOptions<TItem, TFilter>): UseListFilterResult<TItem, TFilter> {
  const [filter, setFilter] = useState<ListFilterValue<TFilter>>("all");

  const counts = useMemo(() => {
    const result = {} as Record<TFilter, number>;
    for (const status of statuses) result[status] = 0;
    for (const item of items) {
      const status = getStatus(item);
      if (status in result) result[status] += 1;
    }
    return result;
  }, [getStatus, items, statuses]);

  const total = items.length;

  const options = useMemo<FilterOption<ListFilterValue<TFilter>>[]>(
    () => [
      { value: "all", label: allLabel, count: total },
      ...statuses
        .filter((status) => counts[status] > 0)
        .map((status) => ({ value: status, label: getLabel(status), count: counts[status] })),
    ],
    [allLabel, counts, getLabel, statuses, total],
  );

  const visibleItems = useMemo(
    () => (filter === "all" ? [...items] : items.filter((item) => getStatus(item) === filter)),
    [filter, getStatus, items],
  );

  const countOf = useCallback((status: TFilter) => counts[status] ?? 0, [counts]);

  return { filter, setFilter, options, visibleItems, countOf, total };
}
