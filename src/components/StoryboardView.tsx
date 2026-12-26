import { Fragment, useState, type DragEvent } from "react";
import {
  CalendarDays,
  Clock,
  GripVertical,
  MapPin,
  Package,
  Plus,
} from "lucide-react";
import { DAY_SHORT, dayDate, formatClock } from "../lib/dates";
import {
  filterScenes,
  hookScore,
  orderedReelScenes,
  totalRuntime,
} from "../lib/metrics";
import {
  REEL_ACCENTS,
  STATUS_META,
  hasActiveFilters,
  type Filters,
  type Project,
  type Scene,
} from "../types";
import { cn } from "../utils/cn";
import { HookPanel } from "./HookPanel";
import { SceneFrame } from "./SceneFrame";
import { ShotIcon } from "./ShotIcon";
import { Button } from "./ui";

interface StoryboardViewProps {
  project: Project;
  filters: Filters;
  onEditScene: (scene: Scene) => void;
  onAddScene: (reelId?: string) => void;
  onAddReel: () => void;
  onReorder: (sceneId: string, targetReelId: string, beforeSceneId: string | null) => void;
  onClearFilters: () => void;
}

/**
 * Reels stacked as film strips. Each reel is its own lane; dragging a card
 * before another card (or dropping on a lane to append) rewrites story
 * order, which is also what the Hook Doctor scores.
 */
export function StoryboardView({
  project,
  filters,
  onEditScene,
  onAddScene,
  onAddReel,
  onReorder,
  onClearFilters,
}: StoryboardViewProps) {
  const filterActive = hasActiveFilters(filters);
  const dndEnabled = !filterActive;

  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<{ reelId: string; beforeId: string | null } | null>(null);

  const visibleScenes = filterScenes(project, filters);
  const visibleIds = new Set(visibleScenes.map((scene) => scene.id));

  const lanes = project.reels
    .map((reel, index) => {
      const all = orderedReelScenes(project.scenes, reel.id);
      const shown = filterActive ? all.filter((scene) => visibleIds.has(scene.id)) : all;
      return { reel, index, all, shown };
    })
    .filter((lane) => !filterActive || lane.shown.length > 0);

  const resetDrag = () => {
    setDragId(null);
    setOver(null);
  };

  const sourceIdFrom = (event: DragEvent<HTMLElement>): string =>
    dragId ?? event.dataTransfer.getData("text/plain");

  const handleDragStart = (event: DragEvent<HTMLElement>, sceneId: string) => {
    if (!dndEnabled) {
      event.preventDefault();
      return;
    }
    setDragId(sceneId);
    setOver(null);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", sceneId);
  };

  const handleCardDragOver = (
    event: DragEvent<HTMLElement>,
    reelId: string,
    beforeId: string,
  ) => {
    if (!dndEnabled || !dragId) return;
    if (dragId === beforeId) {
      event.stopPropagation();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    setOver((current) =>
      current && current.reelId === reelId && current.beforeId === beforeId
        ? current
        : { reelId, beforeId },
    );
  };

  const handleLaneDragOver = (event: DragEvent<HTMLElement>, reelId: string) => {
    if (!dndEnabled || !dragId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setOver((current) =>
      current && current.reelId === reelId && current.beforeId === null
        ? current
        : { reelId, beforeId: null },
    );
  };

  const dropOnCard = (
    event: DragEvent<HTMLElement>,
    reelId: string,
    beforeId: string,
  ) => {
    if (!dndEnabled) return;
    event.preventDefault();
    event.stopPropagation();
    const sourceId = sourceIdFrom(event);
    resetDrag();
    if (sourceId && sourceId !== beforeId) onReorder(sourceId, reelId, beforeId);
  };

  const dropOnLane = (event: DragEvent<HTMLElement>, reelId: string) => {
    if (!dndEnabled) return;
    event.preventDefault();
    const sourceId = sourceIdFrom(event);
    resetDrag();
    if (sourceId) onReorder(sourceId, reelId, null);
  };

  const laneCount = lanes.length;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <aside className="order-1 min-w-0 xl:order-2" aria-label="Hook check">
        <HookPanel project={project} />
      </aside>

      <div className="order-2 min-w-0 space-y-3 xl:order-1">
        {laneCount === 0 ? (
          <div className="rounded-2xl border border-dashed border-ink/20 bg-cream/50 px-6 py-12 text-center">
            <p className="font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink">
              No scenes match those filters.
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink/55">
              Try a different word, or clear the filters to see the whole storyboard again.
            </p>
            <Button variant="outline" size="md" className="mt-5" onClick={onClearFilters}>
              Clear filters
            </Button>
          </div>
        ) : null}

        {lanes.map(({ reel, index, all, shown }) => {
          const opening = all[0] ?? null;
          const laneRuntime = totalRuntime(all);
          const accent = REEL_ACCENTS[index % REEL_ACCENTS.length];
          const hook = hookScore(opening);
          const isDropLane = over?.reelId === reel.id && dragId !== null;
          const overLaneBg = isDropLane && over.beforeId === null;

          return (
            <section
              key={reel.id}
              aria-label={`Reel ${index + 1}: ${reel.title}`}
              onDragOver={(event) => handleLaneDragOver(event, reel.id)}
              onDrop={(event) => dropOnLane(event, reel.id)}
              className={cn(
                "rounded-2xl border bg-cream/55 p-3.5 transition-colors sm:p-4",
                overLaneBg ? "border-flame/55 bg-flame/[0.035]" : "border-ink/10",
              )}
            >
              <div className="mb-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className="mt-1 h-10 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: accent }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink/40">
                      Reel {String(index + 1).padStart(2, "0")}
                    </p>
                    <h2 className="mt-0.5 font-display text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink">
                      {reel.title}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center rounded-full border border-ink/10 bg-white/70 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink/55">
                    {formatClock(laneRuntime)}
                  </span>
                  {opening ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-full border border-ink/10 bg-white/70 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink/55"
                      title="Hook score for this reel's opening scene"
                    >
                      Hook <span className="font-semibold text-ink">{hook.score}</span>
                    </span>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2.5"
                    onClick={() => onAddScene(reel.id)}
                    aria-label={`Add a scene to ${reel.title}`}
                  >
                    <Plus aria-hidden="true" />
                    Scene
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                {shown.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-ink/15 px-4 py-7 text-center">
                    <p className="text-xs text-ink/40">No scenes in this reel yet.</p>
                    <button
                      type="button"
                      onClick={() => onAddScene(reel.id)}
                      className="font-mono text-[9px] uppercase tracking-[0.14em] text-flame transition hover:underline"
                    >
                      + Add the first scene
                    </button>
                  </div>
                ) : null}

                {shown.map((scene) => {
                  const isOpening = scene.id === opening?.id;
                  const showBefore =
                    dndEnabled &&
                    dragId !== null &&
                    dragId !== scene.id &&
                    over?.reelId === reel.id &&
                    over.beforeId === scene.id;
                  const meta = STATUS_META[scene.status];

                  return (
                    <Fragment key={scene.id}>
                      {showBefore ? (
                        <div className="h-1.5 rounded-full bg-flame" aria-hidden="true" />
                      ) : null}

                      <div
                        role="button"
                        tabIndex={0}
                        aria-label={`Edit scene: ${scene.title}`}
                        title={dndEnabled ? "Click to edit · drag to reorder" : "Click to edit"}
                        draggable={dndEnabled}
                        onDragStart={(event) => handleDragStart(event, scene.id)}
                        onDragEnd={resetDrag}
                        onDragOver={(event) => handleCardDragOver(event, reel.id, scene.id)}
                        onDrop={(event) => dropOnCard(event, reel.id, scene.id)}
                        onClick={() => onEditScene(scene)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onEditScene(scene);
                          }
                        }}
                        className={cn(
                          "group relative flex items-stretch gap-3 rounded-xl border border-ink/10 bg-cream p-2.5 text-left shadow-[2px_2px_0_0_rgba(22,22,15,0.06)] transition duration-150 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-[3px_3px_0_0_rgba(22,22,15,0.10)] sm:p-3",
                          dndEnabled
                            ? "cursor-grab active:cursor-grabbing"
                            : "cursor-pointer",
                          dragId === scene.id &&
                            "rotate-[-0.7deg] opacity-40 ring-2 ring-flame/40",
                        )}
                      >
                        <SceneFrame scene={scene} size="sm" className="w-[64px] sm:w-[70px]" />

                        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-[14px] font-semibold leading-snug tracking-[-0.005em] text-ink">
                                {scene.title}
                              </h3>
                              <GripVertical
                                className="mt-0.5 h-4 w-4 shrink-0 text-ink/20 transition group-hover:text-ink/45"
                                aria-hidden="true"
                              />
                            </div>

                            {scene.onScreenText ? (
                              <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-ink/60">
                                <span className="mr-1 font-mono text-[8.5px] uppercase tracking-[0.12em] text-ink/35">
                                  Text
                                </span>
                                {scene.onScreenText}
                              </p>
                            ) : scene.dialogue ? (
                              <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-ink/60">
                                <span className="mr-1 font-mono text-[8.5px] uppercase tracking-[0.12em] text-ink/35">
                                  VO
                                </span>
                                {scene.dialogue}
                              </p>
                            ) : (
                              <p className="mt-1 text-[11.5px] italic leading-snug text-ink/35">
                                No overlay or line yet.
                              </p>
                            )}

                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] leading-none text-ink/50">
                              <span className="inline-flex min-w-0 items-center gap-1">
                                <ShotIcon type={scene.shotType} className="h-3 w-3 shrink-0" />
                                <span className="truncate">{scene.shotType}</span>
                              </span>
                              <span className="inline-flex shrink-0 items-center gap-1">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {scene.durationSec}s
                              </span>
                              {scene.location ? (
                                <span className="inline-flex min-w-0 items-center gap-1">
                                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span className="max-w-[128px] truncate">{scene.location}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-ink/35">
                                  <MapPin className="h-3 w-3" aria-hidden="true" />
                                  No location
                                </span>
                              )}
                              {scene.props.length > 0 ? (
                                <span
                                  className="inline-flex shrink-0 items-center gap-1"
                                  title={scene.props.join(", ")}
                                >
                                  <Package className="h-3 w-3" aria-hidden="true" />
                                  {scene.props.length}
                                </span>
                              ) : null}
                            </div>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em]",
                                meta.chip,
                              )}
                            >
                              <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} aria-hidden="true" />
                              {meta.label}
                            </span>

                            {scene.shootDay !== null ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-ink/10 bg-paper px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-ink/55">
                                <CalendarDays className="h-3 w-3" aria-hidden="true" />
                                {DAY_SHORT[scene.shootDay]} {dayDate(project.weekStart, scene.shootDay).getDate()}
                              </span>
                            ) : (
                              <span className="rounded-full border border-dashed border-ink/15 px-2 py-1 font-mono text-[8.5px] uppercase tracking-[0.1em] text-ink/35">
                                Unscheduled
                              </span>
                            )}

                            {isOpening ? (
                              <span
                                className="rounded-full border border-flame/25 bg-flame/[0.08] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-flame"
                                title="This scene is scored by the Hook check"
                              >
                                Opening
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </Fragment>
                  );
                })}

                {isDropLane && over.beforeId === null && shown.length > 0 ? (
                  <div className="rounded-lg border border-dashed border-flame/60 bg-flame/[0.06] px-3 py-2 text-center font-mono text-[9px] uppercase tracking-[0.14em] text-flame">
                    Drop at the end of this reel
                  </div>
                ) : null}
              </div>
            </section>
          );
        })}

        {!filterActive && laneCount > 0 ? (
          <button
            type="button"
            onClick={onAddReel}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/20 px-4 py-4 text-sm font-semibold text-ink/50 transition hover:border-ink/40 hover:bg-cream/60 hover:text-ink"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add another reel
          </button>
        ) : null}

        {filterActive && laneCount > 0 ? (
          <p className="px-1 font-mono text-[9px] uppercase tracking-[0.12em] text-ink/35">
            Reordering is paused while filters are on. Clear filters to drag scenes.
          </p>
        ) : null}
      </div>
    </div>
  );
}
