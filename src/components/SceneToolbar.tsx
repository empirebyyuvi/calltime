import { Search, X } from "lucide-react";
import {
  EMPTY_FILTERS,
  SHOT_TYPES,
  STATUSES,
  STATUS_LABEL,
  hasActiveFilters,
  type Filters,
  type Reel,
  type SceneStatus,
  type ShotType,
} from "../types";
import { cn } from "../utils/cn";
import { Button, Select, inputCls } from "./ui";

interface SceneToolbarProps {
  filters: Filters;
  onChange: (filters: Filters) => void;
  onClear: () => void;
  reels: Reel[];
  visibleCount: number;
  totalCount: number;
}

/**
 * Search + filter controls shared by Storyboard, Status board and Shoot week.
 * Shows how many scenes match and notes that drag-reordering pauses while a
 * filter is active.
 */
export function SceneToolbar({
  filters,
  onChange,
  onClear,
  reels,
  visibleCount,
  totalCount,
}: SceneToolbarProps) {
  const active = hasActiveFilters(filters);

  const patch = (partial: Partial<Filters>) => onChange({ ...filters, ...partial });

  return (
    <div className="rounded-xl border border-ink/10 bg-cream/85 p-2.5 shadow-[0_1px_0_0_rgba(22,22,15,0.04)] backdrop-blur-sm">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35"
            aria-hidden="true"
          />
          <input
            id="scene-search"
            type="text"
            role="searchbox"
            aria-label="Search scenes"
            spellCheck={false}
            autoComplete="off"
            value={filters.query}
            onChange={(event) => patch({ query: event.target.value })}
            placeholder="Search scenes, hooks, locations, props…"
            className={cn(inputCls, "h-9 pl-9 pr-16 text-[13px]")}
          />
          {filters.query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => patch({ query: "" })}
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-ink/35 transition hover:bg-ink/[0.06] hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-ink/15 bg-paper px-1.5 py-0.5 font-mono text-[9px] text-ink/40 sm:block">
              ⌘K
            </kbd>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by reel"
            value={filters.reelId}
            onChange={(event) => patch({ reelId: event.target.value })}
            wrapperClassName="min-w-[126px] flex-1 sm:flex-none sm:w-[142px]"
            className="h-9 text-xs"
          >
            <option value="all">All reels</option>
            {reels.map((reel) => (
              <option key={reel.id} value={reel.id}>
                {reel.title}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(event) => patch({ status: event.target.value as SceneStatus | "all" })}
            wrapperClassName="min-w-[116px] flex-1 sm:flex-none sm:w-[128px]"
            className="h-9 text-xs"
          >
            <option value="all">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABEL[status]}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by shot type"
            value={filters.shotType}
            onChange={(event) => patch({ shotType: event.target.value as ShotType | "all" })}
            wrapperClassName="min-w-[124px] flex-1 sm:flex-none sm:w-[138px]"
            className="h-9 text-xs"
          >
            <option value="all">All shot types</option>
            {SHOT_TYPES.map((shot) => (
              <option key={shot} value={shot}>
                {shot}
              </option>
            ))}
          </Select>

          {active ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClear}
              className="h-9 px-2.5"
              aria-label="Clear all search and filters"
            >
              <X />
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {active ? (
        <p className="mt-2 px-0.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink/45">
          Showing {visibleCount} of {totalCount} scene{totalCount === 1 ? "" : "s"} · drag-reordering
          is paused while filters are on
        </p>
      ) : null}
    </div>
  );
}

/** Used by views that need a one-click escape from an empty filtered state. */
export function ClearFiltersButton({ onClear }: { onClear: () => void }) {
  return (
    <Button variant="outline" size="sm" onClick={onClear}>
      Clear filters
    </Button>
  );
}

export { EMPTY_FILTERS };
