import type { ReactNode } from "react";
import { Plus, Settings2 } from "lucide-react";
import {
  formatClock,
  formatMinutes,
  formatWeekRange,
  getISOWeekNumber,
  parseISODate,
  relativeWeekLabel,
} from "../lib/dates";
import {
  averageHookScore,
  scheduledCount,
  scheduledDays,
  setupSummary,
  statusCounts,
  totalRuntime,
} from "../lib/metrics";
import type { Project } from "../types";
import { cn } from "../utils/cn";
import { Button, MiniBar } from "./ui";

interface ProjectHeaderProps {
  project: Project;
  onOpenSettings: () => void;
  onAddScene: () => void;
}

export function ProjectHeader({ project, onOpenSettings, onAddScene }: ProjectHeaderProps) {
  const total = project.scenes.length;
  const runtime = totalRuntime(project.scenes);
  const target = project.targetRuntimeSec;
  const delta = runtime - target;
  const runtimePct = target > 0 ? Math.min(100, Math.round((runtime / target) * 100)) : 0;
  const counts = statusCounts(project.scenes);
  const scheduled = scheduledCount(project.scenes);
  const days = scheduledDays(project.scenes);
  const hooks = averageHookScore(project);
  const setup = setupSummary(project);
  const weekNumber = getISOWeekNumber(parseISODate(project.weekStart));

  const runtimeHint =
    total === 0
      ? "Add a scene and the clock starts"
      : delta === 0
        ? "Right on the weekly runtime target"
        : delta > 0
          ? `${formatClock(delta)} over the weekly target`
          : `${formatClock(-delta)} under the weekly target`;

  const hookHint =
    hooks === null
      ? "Add a scene to score the opening"
      : hooks >= 70
        ? "Strong opens across the board"
        : hooks >= 50
          ? "Good bones. Sharpen the first beat."
          : "The openings need a harder hook";

  const setupHint =
    scheduled === 0
      ? "Schedule scenes to estimate setups"
      : setup.savings > 0
        ? `Batch alike shots to save ~${formatMinutes(setup.savings)}`
        : "Already grouped tightly for your current order";

  const stats: { label: string; value: ReactNode; hint: string; bar?: number; barTone?: "ink" | "flame" }[] = [
    {
      label: "Week runtime",
      value: (
        <>
          {formatClock(runtime)}
          <span className="font-sans text-[11px] font-medium tracking-normal text-ink/40">
            / {formatClock(target)}
          </span>
        </>
      ),
      hint: runtimeHint,
      bar: runtimePct,
      barTone: delta > 0 ? "flame" : "ink",
    },
    {
      label: "Scenes",
      value: total,
      hint: total === 0 ? "A blank canvas for the week" : `${counts.ready} ready · ${total - counts.ready} to go`,
    },
    {
      label: "Scheduled",
      value: (
        <>
          {scheduled}
          <span className="font-sans text-[11px] font-medium tracking-normal text-ink/40">
            / {total}
          </span>
        </>
      ),
      hint: scheduled === 0 ? "Nothing on the call sheet yet" : `${days} shoot day${days === 1 ? "" : "s"} on the calendar`,
    },
    {
      label: "Avg. hook",
      value:
        hooks === null ? (
          "—"
        ) : (
          <>
            {hooks}
            <span className="font-sans text-[11px] font-medium tracking-normal text-ink/40">/ 100</span>
          </>
        ),
      hint: hookHint,
    },
    {
      label: "Setup estimate",
      value: scheduled === 0 ? "—" : formatMinutes(setup.current),
      hint: setupHint,
    },
  ];

  return (
    <header>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[9.5px] uppercase tracking-[0.18em] text-ink/45">
            <span className="inline-flex items-center gap-1.5 text-flame">
              <span className="h-1.5 w-1.5 rounded-full bg-flame" aria-hidden="true" />
              Production
            </span>
            <span aria-hidden="true">·</span>
            <span>Week {weekNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{formatWeekRange(project.weekStart)}</span>
            <span aria-hidden="true">·</span>
            <span>{relativeWeekLabel(project.weekStart)}</span>
          </div>

          <h1 className="mt-2.5 max-w-[23ch] text-balance font-display text-[clamp(2.3rem,4.2vw,3.6rem)] font-semibold leading-[0.93] tracking-[-0.035em] text-ink">
            {project.title}
          </h1>

          <p
            className={cn(
              "mt-3 max-w-[64ch] text-[13.5px] leading-relaxed text-ink/60",
              !project.premise && "italic text-ink/40",
            )}
          >
            {project.premise ||
              "No premise yet. Add one in project settings so every scene pulls in the same direction."}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 lg:justify-end lg:pt-5">
          <Button variant="outline" size="md" onClick={onOpenSettings}>
            <Settings2 aria-hidden="true" />
            Project settings
          </Button>
          <Button variant="flame" size="md" onClick={onAddScene}>
            <Plus aria-hidden="true" />
            Add scene
          </Button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={cn(
              "flex min-w-0 flex-col rounded-xl border border-ink/10 bg-cream/70 p-3.5",
              index === stats.length - 1 && "col-span-2 sm:col-span-1",
            )}
          >
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/45">
              {stat.label}
            </p>
            <p className="mt-1.5 flex flex-wrap items-baseline gap-x-1 font-display text-[25px] font-semibold leading-none tracking-[-0.025em] text-ink">
              {stat.value}
            </p>
            <p className="mt-1.5 text-[11px] leading-snug text-ink/50">{stat.hint}</p>
            {stat.bar !== undefined ? (
              <MiniBar value={stat.bar} tone={stat.barTone} className="mt-2.5 h-1" />
            ) : null}
          </div>
        ))}
      </div>
    </header>
  );
}
