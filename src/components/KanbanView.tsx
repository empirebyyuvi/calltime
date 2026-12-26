import { useState, type DragEvent } from "react";
import { GripVertical, MapPin, Plus } from "lucide-react";
import { DAY_SHORT, formatClock } from "../lib/dates";
import { filterScenes, totalRuntime } from "../lib/metrics";
import {
  REEL_ACCENTS,
  STATUSES,
  STATUS_META,
  hasActiveFilters,
  type Filters,
  type Project,
  type Scene,
  type SceneStatus,
} from "../types";
import { cn } from "../utils/cn";
import { ShotIcon } from "./ShotIcon";

interface KanbanViewProps {
  project: Project;
  filters: Filters;
  onEditScene: (scene: Scene) => void;
  onMoveStatus: (sceneId: string, status: SceneStatus) => void;
  onAddScene: (status: SceneStatus) => void;
}

/**
 * Production pipeline: Idea → Scripted → Filmed → Edited → Ready.
 * Cards are listed in story order; dragging between columns changes status.
 */
export function KanbanView({
  project,
  filters,
  onEditScene,
  onMoveStatus,
  onAddScene,
}: KanbanViewProps) {
  const filterActive = hasActiveFilters(filters);
  const dndEnabled = !filterActive;

  const [dragId, setDragId] = useState<string | null>(null);
  const [overStatus, setOverStatus] = useState<SceneStatus | null>(null);

  const visible = filterScenes(project, filters);
  const reelTitleById = new Map(project.reels.map((reel) => [reel.id, reel.title]));
  const reelIndexById = new Map(project.reels.map((reel, index) => [reel.id, index]));

  const columns = STATUSES.map((status) => {
    const scenes = visible.filter((scene) => scene.status === status);
    return {
      status,
      meta: STATUS_META[status],
      scenes,
      runtime: totalRuntime(scenes),
    };
  });

  const resetDrag = () => {
    setDragId(null);
    setOverStatus(null);
  };

  const handleDragStart = (event: DragEvent<HTMLDivElement>, sceneId: string) => {
    if (!dndEnabled) {
      event.preventDefault();
      return;
    }
    setDragId(sceneId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", sceneId);
  };

  const handleColumnDragOver = (event: DragEvent<HTMLElement>, status: SceneStatus) => {
    if (!dndEnabled || !dragId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (overStatus !== status) setOverStatus(status);
  };

  const handleColumnDrop = (event: DragEvent<HTMLElement>, status: SceneStatus) => {
    if (!dndEnabled) return;
    event.preventDefault();
    const sourceId = dragId ?? event.dataTransfer.getData("text/plain");
    resetDrag();
    if (!sourceId) return;
    const scene = project.scenes.find((item) => item.id === sourceId);
    if (scene && scene.status !== status) onMoveStatus(sourceId, status);
  };

  return (
    <div>
      <p className="mb-3 flex items-start gap-2 text-xs leading-relaxed text-ink/50">
        <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink/30" aria-hidden="true" />
        <span>
          {filterActive
            ? "Status dragging is paused while filters are on. Clear them to move scenes between columns."
            : "Drag a card into another column to move the shoot forward. Click any card to edit it."}
        </span>
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {columns.map(({ status, meta, scenes, runtime }) => {
          const isOver = dndEnabled && dragId !== null && overStatus === status;
          return (
            <section
              key={status}
              aria-label={`${meta.label} column`}
              onDragOver={(event) => handleColumnDragOver(event, status)}
              onDrop={(event) => handleColumnDrop(event, status)}
              className={cn(
                "flex min-h-[280px] min-w-0 flex-col rounded-2xl border p-2.5 transition-colors",
                isOver
                  ? "border-flame/60 bg-flame/[0.045] ring-2 ring-flame/15"
                  : "border-ink/10 bg-cream/45",
              )}
            >
              <header className="mb-1 flex items-center justify-between gap-2 px-1 pt-1">
                <div className="flex min-w-0 items-center gap-2">
                  <span className={cn("h-2 w-2 shrink-0 rounded-full", meta.dot)} aria-hidden="true" />
                  <h3 className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/70">
                    {meta.label}
                  </h3>
                  <span className="font-mono text-[10px] tabular-nums text-ink/35">{scenes.length}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onAddScene(status)}
                  aria-label={`Add a scene in ${meta.label}`}
                  title={`Add a scene in ${meta.label}`}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink/35 transition hover:bg-ink/[0.06] hover:text-ink"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </header>

              <p className="mb-2.5 px-1 font-mono text-[9px] uppercase tracking-[0.12em] text-ink/35">
                {formatClock(runtime)} runtime
              </p>

              <div className="flex flex-1 flex-col gap-2">
                {scenes.map((scene) => {
                  const accent =
                    REEL_ACCENTS[(reelIndexById.get(scene.reelId) ?? 0) % REEL_ACCENTS.length];
                  return (
                    <div
                      key={scene.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Edit scene: ${scene.title}. Status ${meta.label}.`}
                      title={dndEnabled ? "Click to edit · drag to change status" : "Click to edit"}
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
                        "group min-w-0 rounded-xl border border-ink/10 bg-cream p-3 text-left shadow-[2px_2px_0_0_rgba(22,22,15,0.05)] transition duration-150 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-[3px_3px_0_0_rgba(22,22,15,0.09)]",
                        dndEnabled
                          ? "cursor-grab active:cursor-grabbing"
                          : "cursor-pointer",
                        dragId === scene.id && "rotate-[-0.7deg] opacity-40 ring-2 ring-flame/35",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: accent }}
                            aria-hidden="true"
                          />
                          <span className="truncate font-mono text-[9px] uppercase tracking-[0.1em] text-ink/40">
                            {reelTitleById.get(scene.reelId) ?? "Unassigned reel"}
                          </span>
                        </span>
                        <GripVertical
                          className="h-3.5 w-3.5 shrink-0 text-ink/20 transition group-hover:text-ink/40"
                          aria-hidden="true"
                        />
                      </div>

                      <p className="mt-1.5 text-[13px] font-semibold leading-snug text-ink">
                        {scene.title}
                      </p>

                      <p className="mt-1 line-clamp-2 text-[11.5px] italic leading-relaxed text-ink/50">
                        {scene.onScreenText
                          ? `“${scene.onScreenText}”`
                          : scene.dialogue
                            ? `“${scene.dialogue}”`
                            : "No overlay or line yet."}
                      </p>

                      <div className="mt-2.5 space-y-1.5 text-[10.5px] leading-none text-ink/45">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="inline-flex min-w-0 items-center gap-1.5">
                            <ShotIcon type={scene.shotType} className="h-3 w-3 shrink-0" />
                            <span className="truncate">{scene.shotType}</span>
                          </span>
                          <span className="font-mono tabular-nums tracking-tight text-ink/40">
                            {scene.durationSec}s
                          </span>
                          {scene.shootDay !== null ? (
                            <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-ink/35">
                              {DAY_SHORT[scene.shootDay]}
                            </span>
                          ) : null}
                        </div>
                        {scene.location ? (
                          <div className="flex min-w-0 items-center gap-1.5">
                            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{scene.location}</span>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}

                {scenes.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-ink/15 px-3 py-8 text-center">
                    <p className="max-w-[22ch] text-[11px] leading-relaxed text-ink/35">
                      {filterActive
                        ? "No scenes match the current filters."
                        : dndEnabled
                          ? `Nothing here yet. Drop a scene to mark it ${meta.label.toLowerCase()}.`
                          : "Nothing here yet."}
                    </p>
                  </div>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
