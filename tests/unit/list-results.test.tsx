import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import enMessages from "@/messages/en.json";
import { ApiError } from "@/lib/api/errors";
import { useListFilter } from "@/components/lists/useListFilter";
import { ListGrid, ListResults, ListState } from "@/components/lists/ListResults";

// jsdom lacks matchMedia; report reduced motion so StaggerIn/StaggerItem render plain divs.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) =>
    ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList,
});

type Status = "todo" | "doing" | "done";
interface Task {
  id: number;
  title: string;
  status: Status;
}

const STATUSES: readonly Status[] = ["todo", "doing", "done"];
const LABELS: Record<Status, string> = { todo: "To do", doing: "Doing", done: "Done" };
const TASKS: Task[] = [
  { id: 1, title: "First task", status: "todo" },
  { id: 2, title: "Second task", status: "done" },
  { id: 3, title: "Third task", status: "todo" },
];

function renderEn(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function useTasksFilter(items: Task[]) {
  return useListFilter({
    items,
    getStatus: (task) => task.status,
    statuses: STATUSES,
    getLabel: (status) => LABELS[status],
    allLabel: "All",
  });
}

describe("useListFilter", () => {
  it("builds options with the all chip first and only non-empty statuses in configured order", () => {
    const { result } = renderHook(() => useTasksFilter(TASKS));

    expect(result.current.filter).toBe("all");
    expect(result.current.total).toBe(3);
    expect(result.current.options).toEqual([
      { value: "all", label: "All", count: 3 },
      { value: "todo", label: "To do", count: 2 },
      { value: "done", label: "Done", count: 1 },
    ]);
    expect(result.current.countOf("todo")).toBe(2);
    expect(result.current.countOf("done")).toBe(1);
    expect(result.current.countOf("doing")).toBe(0);
    expect(result.current.visibleItems).toEqual(TASKS);
  });

  it("narrows visibleItems when the filter changes and restores everything for all", () => {
    const { result } = renderHook(() => useTasksFilter(TASKS));
    const optionsBefore = result.current.options;

    act(() => result.current.setFilter("done"));
    expect(result.current.filter).toBe("done");
    expect(result.current.visibleItems).toEqual([TASKS[1]]);
    expect(result.current.options).toEqual(optionsBefore);

    // A filter that matches nothing is allowed (the page shows its "no match" copy).
    act(() => result.current.setFilter("doing"));
    expect(result.current.visibleItems).toEqual([]);
    expect(result.current.options).toEqual(optionsBefore);

    act(() => result.current.setFilter("all"));
    expect(result.current.visibleItems).toEqual(TASKS);
  });

  it("keeps the selected filter when the items change and recomputes counts", () => {
    const { result, rerender } = renderHook(({ items }) => useTasksFilter(items), {
      initialProps: { items: TASKS },
    });
    act(() => result.current.setFilter("todo"));

    rerender({ items: [{ id: 9, title: "Only done", status: "done" }] });
    expect(result.current.filter).toBe("todo");
    expect(result.current.visibleItems).toEqual([]);
    expect(result.current.total).toBe(1);
    expect(result.current.options).toEqual([
      { value: "all", label: "All", count: 1 },
      { value: "done", label: "Done", count: 1 },
    ]);
    expect(result.current.countOf("todo")).toBe(0);
  });

  it("keeps the all chip with zero when there are no items and ignores unknown statuses", () => {
    const { result, rerender } = renderHook(({ items }) => useTasksFilter(items), {
      initialProps: { items: [] as Task[] },
    });
    expect(result.current.options).toEqual([{ value: "all", label: "All", count: 0 }]);
    expect(result.current.visibleItems).toEqual([]);

    rerender({ items: [{ id: 5, title: "Mystery", status: "archived" as never }] });
    expect(result.current.total).toBe(1);
    expect(result.current.options).toEqual([{ value: "all", label: "All", count: 1 }]);
    act(() => result.current.setFilter("todo"));
    expect(result.current.visibleItems).toEqual([]);
  });
});

function FilterableList({
  items = TASKS,
  ...query
}: {
  items?: Task[];
  isPending?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
}) {
  const list = useTasksFilter(items);
  return (
    <ListResults
      isPending={query.isPending ?? false}
      isError={query.isError ?? false}
      error={query.error ?? null}
      onRetry={query.onRetry ?? (() => undefined)}
      items={items}
      filter={list.filter}
      onFilterChange={list.setFilter}
      options={list.options}
      visibleItems={list.visibleItems}
      empty={<p data-testid="empty">Nothing here yet</p>}
      noMatchLabel="No tasks have this status."
      getKey={(task) => task.id}
      renderItem={(task, index) => (
        <span data-testid={`item-${task.id}`}>
          {task.title} #{index}
        </span>
      )}
    />
  );
}

describe("ListResults", () => {
  it("renders the loading state while pending, without chips or a grid", () => {
    renderEn(<FilterableList isPending />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading...");
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.queryByTestId("empty")).toBeNull();
    expect(screen.queryByTestId("item-1")).toBeNull();
  });

  it("renders the shared API error state with a working retry", () => {
    const onRetry = vi.fn();
    renderEn(
      <FilterableList
        isError
        error={new ApiError({ code: "SERVER", message: "x" })}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(enMessages.errors.SERVER);
    expect(screen.queryByRole("group")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: enMessages.common.retry }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("renders the supplied empty state when there are no items at all", () => {
    renderEn(<FilterableList items={[]} />);
    expect(screen.getByTestId("empty")).toHaveTextContent("Nothing here yet");
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.queryByTestId("item-1")).toBeNull();
  });

  it("renders filter chips, the staggered grid and filters items with DOM parity", () => {
    renderEn(<FilterableList />);

    const group = screen.getByRole("group", { name: enMessages.lists.filterLabel });
    const chips = group.querySelectorAll("button");
    expect(Array.from(chips).map((chip) => chip.textContent)).toEqual([
      "All3",
      "To do2",
      "Done1",
    ]);
    expect(chips[0]).toHaveAttribute("aria-pressed", "true");
    expect(chips[1]).toHaveAttribute("aria-pressed", "false");

    const first = screen.getByTestId("item-1");
    expect(first).toHaveTextContent("First task #0");
    expect(screen.getByTestId("item-2")).toHaveTextContent("Second task #1");
    expect(screen.getByTestId("item-3")).toHaveTextContent("Third task #2");

    // Grid + item wrapper keep the list page's exact classes.
    const grid = first.closest("div.h-full")?.parentElement;
    expect(grid).toHaveClass("grid", "grid-cols-1", "gap-4", "sm:grid-cols-2", "lg:grid-cols-3");
    expect(first.parentElement).toHaveClass("h-full");

    fireEvent.click(chips[2]);
    expect(screen.getByRole("button", { name: "Done1" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByTestId("item-1")).toBeNull();
    // The filtered view re-indexes items from 0 for the staggered spine animation.
    expect(screen.getByTestId("item-2")).toHaveTextContent("Second task #0");

    fireEvent.click(screen.getByRole("button", { name: "All3" }));
    expect(screen.getByTestId("item-1")).toBeInTheDocument();
    expect(screen.getByTestId("item-3")).toBeInTheDocument();
  });

  it("shows the no-match notice instead of the grid when the active filter hides every item", () => {
    renderEn(
      <ListResults
        isPending={false}
        isError={false}
        error={null}
        onRetry={() => undefined}
        items={TASKS}
        filter="doing"
        onFilterChange={() => undefined}
        options={[
          { value: "all", label: "All", count: 3 },
          { value: "todo", label: "To do", count: 2 },
          { value: "done", label: "Done", count: 1 },
        ]}
        visibleItems={[]}
        empty={<p data-testid="empty">Nothing here yet</p>}
        noMatchLabel="No tasks have this status."
        getKey={(task) => task.id}
        renderItem={(task) => <span>{task.title}</span>}
      />,
    );
    const notice = screen.getByText("No tasks have this status.");
    expect(notice.tagName).toBe("P");
    expect(notice).toHaveClass("py-10", "text-center", "text-sm");
    expect(screen.queryByText("First task")).toBeNull();
    expect(screen.queryByTestId("empty")).toBeNull();
    // Chips stay visible so another filter can be chosen.
    expect(screen.getByRole("group", { name: enMessages.lists.filterLabel })).toBeInTheDocument();
  });

  it("hides the chips when there is nothing to choose between, but still renders the grid", () => {
    renderEn(
      <ListResults
        isPending={false}
        isError={false}
        error={null}
        onRetry={() => undefined}
        items={TASKS}
        filter="all"
        onFilterChange={() => undefined}
        options={[
          { value: "all", label: "All", count: 3 },
          { value: "todo", label: "To do", count: 2 },
        ]}
        visibleItems={TASKS}
        empty={<p data-testid="empty">Nothing here yet</p>}
        noMatchLabel="No tasks have this status."
        getKey={(task) => task.id}
        renderItem={(task) => <span>{task.title}</span>}
      />,
    );
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.getByText("First task")).toBeInTheDocument();
    expect(screen.getByText("Third task")).toBeInTheDocument();
  });
});

describe("ListState and ListGrid", () => {
  it("renders children only when not pending, errored or empty", () => {
    renderEn(
      <ListState
        isPending={false}
        isError={false}
        error={null}
        onRetry={() => undefined}
        isEmpty={false}
        empty={<p>empty</p>}
      >
        <p>content</p>
      </ListState>,
    );
    expect(screen.getByText("content")).toBeInTheDocument();
    expect(screen.queryByText("empty")).toBeNull();
  });

  it("renders the empty slot when isEmpty is true", () => {
    renderEn(
      <ListState
        isPending={false}
        isError={false}
        error={null}
        onRetry={() => undefined}
        isEmpty
        empty={<p>empty</p>}
      >
        <p>content</p>
      </ListState>,
    );
    expect(screen.getByText("empty")).toBeInTheDocument();
    expect(screen.queryByText("content")).toBeNull();
  });

  it("ListGrid supports a custom class and key extractor", () => {
    renderEn(
      <ListGrid
        items={TASKS.slice(0, 2)}
        getKey={(task) => `k-${task.id}`}
        renderItem={(task, index) => <span>{`${task.title}:${index}`}</span>}
        animationKey="todo"
        className="extra-grid"
      />,
    );
    const first = screen.getByText("First task:0");
    const grid = first.parentElement?.parentElement;
    expect(grid).toHaveClass("grid", "extra-grid");
    expect(screen.getByText("Second task:1")).toBeInTheDocument();
  });
});
