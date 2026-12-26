import { Fragment, useState, type DragEvent } from "react";
import { ArrowRight, CalendarDays, GripVertical, MapPin, Plus, Zap } from "lucide-react";
import {
  DAY_LONG,
  DAY_SHORT,
  MONTH_SHORT,
  formatClock,
  formatMinutes,
  toISODate,
  weekDates,
} from "../lib/dates";
import {
  estimateSetupMinutes,
  filterScenes,
  orderedDayScenes,
  scheduledCount,
  scheduledDays,
  setupKeyOf,
  setupSummary,
  totalRuntime,
  unscheduledScenes,
} from "../lib/metrics";
import {
  LOCATION_SWITCH_MIN,
  REEL_ACCENTS,
  SHOOTING_RATIO,
  STATUS_META,
  hasActiveFilters,
  type Filters,
  type Project,
  type Scene,
} from "../types";
import { cn } from "../utils/cn";
import { ShotIcon } from "./ShotIcon";
import { Button } from "./ui";

interface WeekViewProps {
  project: Project;
  filters: Filters;
  onEditScene: (scene: Scene) => void;
  onAddScene: (day: number | null) => void;
  onSchedule: (sceneId: string, day: number | null, beforeSceneId: string | null) => void;
  onAutoBatch: () => void;
  onOpenCallSheet: (day: number) => void;
}

type OverDay = number | "tray" | null;

/**
 * Shoot week: seven drop-target days and an unscheduled tray. Dragging a
 * card before another card rewrites the call-sheet order for that day.
 * Auto-batch groups identical setups per day and reports the setup minutes
 * recovered.
 */
export function WeekView({
  project,
  filters,
  onEditScene,
  onAddScene,
  onSchedule,
  onAutoBatch,
  onOpenCallSheet,
}: WeekViewProps) {
  const filterActive = hasActiveFilters(filters);
  const dndEnabled = !filterActive;

  const [dragId, setDragId] = useState<string | null>(null);
  const [overDay, setOverDay] = useState<OverDay>(null);
  const [overBeforeId, setOverBeforeId] = useState<string | null>(null);

  const visibleIds = new Set(filterScenes(project, filters).map((scene) => scene.id));
  const dates = weekDates(project.weekStart);
  const todayISO = toISODate(new Date());

  const plannedByDay = Array.from({ length: 7 }, (_, day) => orderedDayScenes(project.scenes, day));
  const shownByDay = plannedByDay.map((list) =>
    filterActive ? list.filter((scene) => visibleIds.has(scene.id)) : list,
  );

  const allUnscheduled = unscheduledScenes(project);
  const shownUnscheduled = filterActive
    ? allUnscheduled.filter((scene) => visibleIds.has(scene.id))
    : allUnscheduled;

  const reelTitleById = new Map(project.reels.map((reel) => [reel.id, reel.title]));
  const reelIndexById = new Map(project.reels.map((reel, index) => [reel.id, index]));

  const totalSceneCount = project.scenes.length;
  const totalScheduled = scheduledCount(project.scenes);
  const shootDays = scheduledDays(project.scenes);
  const scheduledRuntime = totalRuntime(project.scenes.filter((scene) => scene.shootDay !== null));
  const setup = setupSummary(project);

  const resetDrag = () => {
    setDragId(null);
    setOverDay(null);
    setOverBeforeId(null);
  };

  const sourceIdFrom = (event: DragEvent<HTMLElement>): string =>
    dragId ?? event.dataTransfer.getData("text/plain");

  const handleDragStart = (event: DragEvent<HTMLElement>, sceneId: string) => {
    if (!dndEnabled) {
      event.preventDefault();
      return;
    }
    setDragId(sceneId);
    setOverDay(null);
    setOverBeforeId(null);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", sceneId);
  };

  const handleCardDragOver = (event: DragEvent<HTMLElement>, day: number, beforeId: string) => {
    if (!dndEnabled || !dragId) return;
    if (dragId === beforeId) {
      event.stopPropagation();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    if (overDay !== day || overBeforeId !== beforeId) {
      setOverDay(day);
      setOverBeforeId(beforeId);
    }
  };

  const handleColumnDragOver = (event: DragEvent<HTMLElement>, day: number) => {
    if (!dndEnabled || !dragId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (overDay !== day || overBeforeId !== null) {
      setOverDay(day);
      setOverBeforeId(null);
    }
  };

  const handleDropOnCard = (event: DragEvent<HTMLElement>, day: number, beforeId: string) => {
    if (!dndEnabled) return;
    event.preventDefault();
    event.stopPropagation();
    const sourceId = sourceIdFrom(event);
    resetDrag();
    if (sourceId && sourceId !== beforeId) onSchedule(sourceId, day, beforeId);
  };

  const handleDropOnDay = (event: DragEvent<HTMLElement>, day: number) => {
    if (!dndEnabled) return;
    event.preventDefault();
    const sourceId = sourceIdFrom(event);
    resetDrag();
    if (sourceId) onSchedule(sourceId, day, null);
  };

  const handleTrayDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!dndEnabled || !dragId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (overDay !== "tray" || overBeforeId !== null) {
      setOverDay("tray");
      setOverBeforeId(null);
    }
  };

  const handleDropOnTray = (event: DragEvent<HTMLDivElement>) => {
    if (!dndEnabled) return;
    event.preventDefault();
    const sourceId = sourceIdFrom(event);
    resetDrag();
    if (sourceId) onSchedule(sourceId, null, null);
  };

  const autoBatchDisabled = !dndEnabled || totalScheduled === 0 || setup.savings <= 0;
  const autoBatchTitle = filterActive
    ? "Clear filters to auto-batch"
    : totalScheduled === 0
      ? "Schedule scenes first"
      : setup.savings <= 0
        ? "Already grouped tightly — nothing to recover"
        : "Group identical setups on every day. Scenes stay on their days.";

  const batchPotentialCard = setup.savings > 0;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-[64ch] text-xs leading-relaxed text-ink/50">
          Drag a scene onto a day to schedule it, drag it within a day to change the call-sheet
          order, or drag it back to the waiting tray to unschedule it. On a computer you can also
          right-click and drag a scene anywhere.
        </p>
        <Button
          variant="flame"
          size="md"
          onClick={onAutoBatch}
          disabled={autoBatchDisabled}
          title={autoBatchTitle}
        >
          <Zap aria-hidden="true" />
          {setup.savings > 0 ? `Auto-batch · save ${formatMinutes(setup.savings)}` : "Auto-batch"}
        </Button>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-ink/10 bg-cream/70 p-3.5">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/45">Scheduled</p>
          <p className="mt-1.5 font-display text-[23px] font-semibold leading-none tracking-[-0.025em] text-ink">
            {totalScheduled}
            <span className="font-sans text-[11px] font-medium tracking-normal text-ink/40">
              {" "}
              / {totalSceneCount}
            </span>
          </p>
          <p className="mt-1.5 text-[11px] leading-snug text-ink/50">
            {shootDays} shoot day{shootDays === 1 ? "" : "s"} · {totalSceneCount - totalScheduled}{" "}
            waiting
          </p>
        </div>

        <div className="rounded-xl border border-ink/10 bg-cream/70 p-3.5">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/45">
            Shoot runtime
          </p>
          <p className="mt-1.5 font-display text-[23px] font-semibold leading-none tracking-[-0.025em] text-ink">
            {formatClock(scheduledRuntime)}
          </p>
          <p className="mt-1.5 text-[11px] leading-snug text-ink/50">
            across scheduled scenes only
          </p>
        </div>

        <div className="rounded-xl border border-ink/10 bg-cream/70 p-3.5">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/45">Setup now</p>
          <p className="mt-1.5 font-display text-[23px] font-semibold leading-none tracking-[-0.025em] text-ink">
            {totalScheduled > 0 ? formatMinutes(setup.current) : "—"}
          </p>
          <p className="mt-1.5 text-[11px] leading-snug text-ink/50">
            at the current call-sheet order
          </p>
        </div>

        <div
          className={cn(
            "rounded-xl border p-3.5",
            batchPotentialCard ? "border-ink/15 bg-acid" : "border-ink/10 bg-cream/70",
          )}
        >
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/45">
            Batch potential
          </p>
          <p className="mt-1.5 font-display text-[23px] font-semibold leading-none tracking-[-0.025em] text-ink">
            {batchPotentialCard ? `Save ${formatMinutes(setup.savings)}` : "0 min"}
          </p>
          <p className="mt-1.5 text-[11px] leading-snug text-ink/55">
            {batchPotentialCard
              ? "group identical runs on each day"
              : totalScheduled > 0
                ? "already grouped tightly"
                : "schedule scenes to see savings"}
          </p>
        </div>
      </div>

      {/* Waiting tray ------------------------------------------------- */}
      <div
        onDragOver={handleTrayDragOver}
        onDrop={handleDropOnTray}
        className={cn(
          "mb-4 rounded-2xl border p-3 transition-colors",
          dragId !== null && overDay === "tray"
            ? "border-flame/60 bg-flame/[0.05] ring-2 ring-flame/15"
            : "border-ink/10 bg-cream/60",
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-ink/45">
              Waiting for a slot
            </p>
            <p className="mt-1 max-w-[70ch] text-[11.5px] leading-relaxed text-ink/50">
              {allUnscheduled.length === 0
                ? dndEnabled
                  ? "Every scene has a day. Drop a scheduled scene here to pull it off the call sheet."
                  : "No unscheduled scenes."
                : filterActive && shownUnscheduled.length === 0
                  ? "Unscheduled scenes are hidden by the current filters."
                  : dndEnabled
                    ? "Drag a tray scene onto a day. Drag a scheduled scene back here to unschedule it."
                    : "Drag becomes available when filters are cleared."}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center rounded-full border border-ink/10 bg-white/70 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-ink/50">
            {shownUnscheduled.length} waiting
          </span>
        </div>

        {shownUnscheduled.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {shownUnscheduled.map((scene) => {
              const accent =
                REEL_ACCENTS[(reelIndexById.get(scene.reelId) ?? 0) % REEL_ACCENTS.length];
              return (
                <div
                  key={scene.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Edit unscheduled scene: ${scene.title}`}
                  title={dndEnabled ? "Click to edit · drag onto a day" : "Click to edit"}
                  draggable={dndEnabled}
                  onDragStart={(event) => handleDragStart(event, scene.id)}
                  onDragEnd={resetDrag}
                  onClick={() => onEditScene(scene)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onEditScene(scene);
                    }
                  }}
                  className={cn(
                    "flex min-w-0 max-w-full items-center gap-2 rounded-lg border border-ink/10 bg-cream px-2.5 py-2 text-left shadow-[2px_2px_0_0_rgba(22,22,15,0.05)] transition hover:-translate-y-0.5 hover:border-ink/25 sm:max-w-[280px]",
                    dndEnabled ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
                    dragId === scene.id && "opacity-40 ring-2 ring-flame/35",
                  )}
                >
                  <GripVertical className="h-3.5 w-3.5 shrink-0 text-ink/25" aria-hidden="true" />
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: accent }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] font-semibold leading-tight text-ink">
                      {scene.title}
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-[8.5px] uppercase tracking-[0.08em] text-ink/40">
                      {reelTitleById.get(scene.reelId) ?? "Unassigned reel"} · {scene.durationSec}s
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Seven-day board --------------------------------------------- */}
      <div className="nice-scroll -mx-1 overflow-x-auto px-1 pb-2">
        <div className="grid min-w-[1120px] grid-cols-7 gap-2.5">
          {dates.map((date, day) => {
            const plannedDay = plannedByDay[day];
            const shownDay = shownByDay[day];
            const dayRuntime = totalRuntime(plannedDay);
            const daySetup = estimateSetupMinutes(plannedDay);
            const setupPosition = new Map(plannedDay.map((scene, index) => [scene.id, index]));
            const isToday = toISODate(date) === todayISO;
            const countLabel = filterActive
              ? `${shownDay.length}/${plannedDay.length}`
              : `${plannedDay.length}`;
            const overAppend =
              dndEnabled && dragId !== null && overDay === day && overBeforeId === null;

            return (
              <div
                key={day}
                role="group"
                aria-label={`${DAY_LONG[day]} shoot day`}
                onDragOver={(event) => handleColumnDragOver(event, day)}
                onDrop={(event) => handleDropOnDay(event, day)}
                className={cn(
                  "flex min-h-[330px] min-w-0 flex-col rounded-2xl border p-2 transition-colors",
                  overAppend
                    ? "border-flame/55 bg-flame/[0.035]"
                    : dragId !== null && overDay === day
                      ? "border-flame/30 bg-flame/[0.02]"
                      : "border-ink/10 bg-cream/40",
                )}
              >
                <button
                  type="button"
                  onClick={() => onOpenCallSheet(day)}
                  title={`Open the call sheet for ${DAY_LONG[day]}`}
                  className="group block w-full px-1 pb-2 pt-1 text-left"
                >
                  <span className="flex items-start justify-between gap-1">
                    <span className="min-w-0">
                      <span
                        className={cn(
                          "block font-mono text-[9px] uppercase tracking-[0.16em]",
                          isToday ? "text-flame" : "text-ink/40",
                        )}
                      >
                        {DAY_SHORT[day]}
                        {isToday ? " · Today" : ""}
                      </span>
                      <span className="mt-1 flex items-baseline gap-1">
                        <span className="font-display text-[23px] font-semibold leading-none tracking-[-0.025em] text-ink">
                          {date.getDate()}
                        </span>
                        <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink/35">
                          {MONTH_SHORT[date.getMonth()]}
                        </span>
                      </span>
                    </span>
                    <span className="rounded-full border border-ink/10 bg-cream px-2 py-0.5 font-mono text-[9px] tabular-nums text-ink/45">
                      {countLabel}
                    </span>
                  </span>
                  <span className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[8.5px] uppercase tracking-[0.08em] text-ink/40">
                    <span>{formatClock(dayRuntime)}</span>
                    <span className="text-ink/20" aria-hidden="true">
                      ·
                    </span>
                    <span>setup {formatMinutes(daySetup)}</span>
                  </span>
                  <span className="mt-1.5 inline-flex items-center gap-1 font-mono text-[8.5px] uppercase tracking-[0.12em] text-ink/30 transition group-hover:text-flame">
                    <CalendarDays className="h-3 w-3" aria-hidden="true" />
                    Call sheet
                    <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
                  </span>
                </button>

                <div className="flex flex-1 flex-col gap-2">
                  {shownDay.length === 0 && !overAppend ? (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-ink/15 px-2 py-6 text-center">
                      <p className="max-w-[20ch] text-[10.5px] leading-relaxed text-ink/35">
                        {filterActive
                          ? plannedDay.length > 0
                            ? "No matching scenes on this day."
                            : "Nothing scheduled on this day."
                          : plannedDay.length === 0
                            ? "Open day. Drop a scene here or add the first one."
                            : "No scenes to show on this day."}
                      </p>
                    </div>
                  ) : null}

                  {shownDay.map((scene) => {
                    const dayPosition = setupPosition.get(scene.id) ?? 0;
                    const previousScene = dayPosition > 0 ? plannedDay[dayPosition - 1] : null;
                    const isNewSetup =
                      !previousScene || setupKeyOf(previousScene) !== setupKeyOf(scene);
                    const accent =
                      REEL_ACCENTS[(reelIndexById.get(scene.reelId) ?? 0) % REEL_ACCENTS.length];
                    const meta = STATUS_META[scene.status];
                    const showBefore =
                      dndEnabled &&
                      dragId !== null &&
                      dragId !== scene.id &&
                      overDay === day &&
                      overBeforeId === scene.id;

                    return (
                      <Fragment key={scene.id}>
                        {showBefore ? (
                          <div className="h-1.5 shrink-0 rounded-full bg-flame" aria-hidden="true" />
                        ) : null}

                        <div
                          role="button"
                          tabIndex={0}
                          aria-label={`Edit scene: ${scene.title}`}
                          title={
                            dndEnabled
                              ? "Click to edit · drag to reorder or reschedule"
                              : "Click to edit"
                          }
                          draggable={dndEnabled}
                          onDragStart={(event) => handleDragStart(event, scene.id)}
                          onDragEnd={resetDrag}
                          onDragOver={(event) => handleCardDragOver(event, day, scene.id)}
                          onDrop={(event) => handleDropOnCard(event, day, scene.id)}
                          onClick={() => onEditScene(scene)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              onEditScene(scene);
                            }
                          }}
                          className={cn(
                            "group min-w-0 rounded-xl border border-ink/10 bg-cream p-2.5 text-left shadow-[2px_2px_0_0_rgba(22,22,15,0.05)] transition duration-150 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-[3px_3px_0_0_rgba(22,22,15,0.09)]",
                            dndEnabled
                              ? "cursor-grab active:cursor-grabbing"
                              : "cursor-pointer",
                            dragId === scene.id &&
                              "rotate-[-0.8deg] opacity-40 ring-2 ring-flame/35",
                          )}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span
                              className={cn(
                                "font-mono text-[8px] uppercase tracking-[0.08em]",
                                isNewSetup ? "text-flame" : "text-ink/30",
                              )}
                            >
                              {isNewSetup ? "New setup" : "Same setup"}
                            </span>
                            <GripVertical
                              className="h-3.5 w-3.5 shrink-0 text-ink/20 transition group-hover:text-ink/40"
                              aria-hidden="true"
                            />
                          </div>

                          <p className="mt-1.5 text-[12px] font-semibold leading-snug text-ink">
                            {scene.title}
                          </p>

                          {scene.onScreenText ? (
                            <p className="mt-1 line-clamp-2 text-[10.5px] leading-snug text-ink/50">
                              {scene.onScreenText}
                            </p>
                          ) : null}

                          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9.5px] leading-none text-ink/40">
                            <span className="inline-flex shrink-0 items-center gap-1">
                              <ShotIcon type={scene.shotType} className="h-3 w-3 shrink-0" />
                              <span className="font-mono tabular-nums">{scene.durationSec}s</span>
                            </span>
                            {scene.location ? (
                              <span className="inline-flex min-w-0 items-center gap-1">
                                <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span className="max-w-[86px] truncate">{scene.location}</span>
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-2.5 flex items-center justify-between gap-1.5">
                            <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.08em] text-ink/40">
                              <span
                                className={cn("h-1.5 w-1.5 rounded-full", meta.dot)}
                                aria-hidden="true"
                              />
                              {meta.label}
                            </span>
                            <span className="flex min-w-0 items-center gap-1 font-mono text-[8px] uppercase tracking-[0.06em] text-ink/30">
                              <span
                                className="h-1.5 w-1.5 shrink-0 rounded-full"
                                style={{ backgroundColor: accent }}
                                aria-hidden="true"
                              />
                              <span className="truncate">
                                {reelTitleById.get(scene.reelId) ?? "Reel"}
                              </span>
                            </span>
                          </div>
                        </div>
                      </Fragment>
                    );
                  })}

                  {overAppend ? (
                    <div className="rounded-lg border border-dashed border-flame/60 bg-flame/[0.06] px-2 py-2 text-center font-mono text-[8.5px] uppercase tracking-[0.1em] text-flame">
                      Drop at the end of {DAY_SHORT[day]}
                    </div>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => onAddScene(day)}
                  aria-label={`Add a scene on ${DAY_LONG[day]}`}
                  className="mt-2 flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink/15 py-1.5 font-mono text-[8.5px] uppercase tracking-[0.1em] text-ink/40 transition hover:border-ink/30 hover:bg-cream/70 hover:text-ink/70"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  Add scene
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-4 max-w-[110ch] text-[11px] leading-relaxed text-ink/40">
        Setup math: a run of one setup (shot type + location) is charged that shot type&apos;s rig
        time. When the setup changes, the next rig time applies, plus {LOCATION_SWITCH_MIN} minutes
        if the location also changes. Repeating an identical setup directly after itself costs
        nothing extra. Call-sheet wrap estimates add {SHOOTING_RATIO}× runtime for extra takes.
        Auto-batch only reorders scenes within each day — it never moves a scene to a different day.
      </p>
    </div>
  );
}
