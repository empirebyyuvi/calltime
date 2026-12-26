import { Clapperboard, Download, Printer } from "lucide-react";
import {
  DAY_LONG,
  DAY_SHORT,
  MONTH_SHORT,
  addMinutesToTime,
  formatClock,
  formatFullDate,
  formatMinutes,
  formatWeekRange,
  getISOWeekNumber,
  parseISODate,
  toISODate,
  weekDates,
} from "../lib/dates";
import {
  estimateSetupMinutes,
  estimatedShootBlockMinutes,
  orderedDayScenes,
  scheduledCount,
  totalRuntime,
} from "../lib/metrics";
import { SHOOTING_RATIO, STATUS_META, type Project } from "../types";
import { cn } from "../utils/cn";
import { ShotIcon } from "./ShotIcon";
import { Button } from "./ui";

interface CallSheetViewProps {
  project: Project;
  day: number;
  onDayChange: (day: number) => void;
  onPrint: () => void;
  onExportDay: () => void;
  onExportWeek: () => void;
}

/**
 * A printable, paper-like daily call sheet: day picker, shoot date, call
 * time, wrap estimate, scenes in call-sheet order, locations and a
 * consolidated props list. Everything here also prints cleanly.
 */
export function CallSheetView({
  project,
  day,
  onDayChange,
  onPrint,
  onExportDay,
  onExportWeek,
}: CallSheetViewProps) {
  const safeDay = day >= 0 && day <= 6 ? day : 0;
  const dates = weekDates(project.weekStart);
  const date = dates[safeDay];
  const todayISO = toISODate(new Date());
  const isToday = toISODate(date) === todayISO;

  const scenes = orderedDayScenes(project.scenes, safeDay);
  const runtime = totalRuntime(scenes);
  const setupMinutes = estimateSetupMinutes(scenes);
  const shootBlock = estimatedShootBlockMinutes(scenes);
  const wrap = addMinutesToTime(project.callTime, shootBlock);

  const totalScheduled = scheduledCount(project.scenes);
  const dayCounts = dates.map(
    (_, index) => project.scenes.filter((scene) => scene.shootDay === index).length,
  );

  const locations = Array.from(
    new Set(scenes.map((scene) => scene.location.trim()).filter(Boolean)),
  );
  const props = Array.from(
    new Set(scenes.flatMap((scene) => scene.props.map((prop) => prop.trim()).filter(Boolean))),
  );
  const reelTitleById = new Map(project.reels.map((reel) => [reel.id, reel.title]));

  const facts: { label: string; value: string; hint?: string }[] = [
    { label: "Call time", value: project.callTime },
    {
      label: "Est. wrap",
      value: scenes.length > 0 ? wrap : "—",
      hint: scenes.length > 0 ? `${formatMinutes(shootBlock)} shoot block` : undefined,
    },
    { label: "Scenes", value: String(scenes.length) },
    { label: "Total runtime", value: formatClock(runtime) },
    { label: "Setup estimate", value: formatMinutes(setupMinutes) },
    { label: "Locations", value: String(locations.length) },
  ];

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="max-w-[58ch] text-xs leading-relaxed text-ink/50">
            Pick a shoot day below. Wrap estimates start at call time and include setup plus a{" "}
            {SHOOTING_RATIO}× runtime allowance for extra takes.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={onPrint} disabled={scenes.length === 0}>
              <Printer aria-hidden="true" />
              Print
            </Button>
            <Button variant="outline" size="sm" onClick={onExportDay} disabled={scenes.length === 0}>
              <Download aria-hidden="true" />
              Day CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onExportWeek}
              disabled={totalScheduled === 0}
            >
              <Download aria-hidden="true" />
              Week CSV
            </Button>
          </div>
        </div>

        <div
          className="nice-scroll flex gap-1.5 overflow-x-auto pb-1"
          role="group"
          aria-label="Choose shoot day"
        >
          {dates.map((dayDateValue, index) => {
            const isActive = index === safeDay;
            const count = dayCounts[index];
            return (
              <button
                key={index}
                type="button"
                aria-pressed={isActive}
                onClick={() => onDayChange(index)}
                className={cn(
                  "flex min-w-[84px] shrink-0 flex-col items-start rounded-xl border px-3 py-2 text-left transition",
                  isActive
                    ? "border-ink bg-ink text-cream shadow-[2px_2px_0_0_#ff5a2a]"
                    : "border-ink/10 bg-cream/80 text-ink/60 hover:border-ink/30 hover:text-ink",
                )}
              >
                <span
                  className={cn(
                    "font-mono text-[8.5px] uppercase tracking-[0.16em]",
                    isActive ? "text-acid" : "text-ink/35",
                  )}
                >
                  {DAY_SHORT[index]}
                </span>
                <span className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display text-[22px] font-semibold leading-none tracking-[-0.02em]">
                    {dayDateValue.getDate()}
                  </span>
                  <span className="font-mono text-[8.5px] uppercase tracking-[0.1em] opacity-50">
                    {MONTH_SHORT[dayDateValue.getMonth()]}
                  </span>
                </span>
                <span className="mt-1.5 font-mono text-[8.5px] uppercase tracking-[0.08em] opacity-55">
                  {count} scene{count === 1 ? "" : "s"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <article className="print-area mx-auto w-full max-w-5xl rounded-2xl border border-ink bg-cream p-5 shadow-[6px_6px_0_0_rgba(22,22,15,0.10)] sm:p-8 lg:p-10">
        <header>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/20 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-cream">
                <Clapperboard className="h-4 w-4" aria-hidden="true" strokeWidth={2} />
              </span>
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-ink/45">
                  Calltime
                </p>
                <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-ink/45">
                  Daily call sheet
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/45">
                Shoot day {safeDay + 1} of 7
              </p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-ink/45">
                Week {getISOWeekNumber(parseISODate(project.weekStart))} ·{" "}
                {formatWeekRange(project.weekStart)}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-flame">
                Call sheet
              </p>
              <h2 className="mt-1.5 text-balance font-display text-[clamp(1.95rem,4vw,2.9rem)] font-semibold leading-[0.98] tracking-[-0.03em] text-ink">
                {project.title}
              </h2>
              <p className="mt-2.5 max-w-[62ch] text-[13px] leading-relaxed text-ink/60">
                {project.premise || "No premise written yet."}
              </p>
            </div>

            <div className="rounded-xl border border-ink/15 bg-paper/70 p-4 lg:min-w-[250px]">
              <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink/45">
                Shoot date
              </p>
              <p className="mt-1.5 font-display text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink">
                {formatFullDate(date)}
              </p>
              {isToday ? (
                <span className="mt-2 inline-flex rounded-full bg-flame px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-white">
                  Today
                </span>
              ) : null}
            </div>
          </div>
        </header>

        <section className="mt-6 grid grid-cols-2 gap-x-5 gap-y-4 border-y border-ink/15 py-4 sm:grid-cols-3 lg:grid-cols-6">
          {facts.map((fact) => (
            <div key={fact.label} className="min-w-0">
              <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-ink/45">
                {fact.label}
              </p>
              <p className="mt-1.5 font-display text-[23px] font-semibold leading-none tracking-[-0.025em] text-ink">
                {fact.value}
              </p>
              {fact.hint ? (
                <p className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.08em] text-ink/35">
                  {fact.hint}
                </p>
              ) : null}
            </div>
          ))}
        </section>

        {scenes.length === 0 ? (
          <div className="mt-7 rounded-xl border border-dashed border-ink/20 px-5 py-10 text-center">
            <p className="font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">
              No call sheet for {DAY_LONG[safeDay]} yet.
            </p>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-ink/50">
              Pick another day above, or drag a scene onto this day in Shoot week and the sheet
              will build itself.
            </p>
          </div>
        ) : (
          <>
            <div className="table-scroll nice-scroll mt-7 overflow-x-auto">
              <table className="w-full min-w-[840px] border-collapse text-left align-top">
                <thead>
                  <tr className="border-b-2 border-ink/80 font-mono text-[8.5px] uppercase tracking-[0.14em] text-ink/45">
                    <th className="w-9 py-2 pr-2 font-medium">#</th>
                    <th className="py-2 pr-3 font-medium">Scene</th>
                    <th className="py-2 pr-3 font-medium">Shot</th>
                    <th className="py-2 pr-3 font-medium">Len</th>
                    <th className="py-2 pr-3 font-medium">On screen / spoken</th>
                    <th className="py-2 pr-3 font-medium">Location &amp; props</th>
                    <th className="py-2 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {scenes.map((scene, index) => {
                    const meta = STATUS_META[scene.status];
                    return (
                      <tr key={scene.id} className="border-b border-ink/10 align-top">
                        <td className="py-3 pr-2 font-mono text-[11px] tabular-nums text-ink/35">
                          {String(index + 1).padStart(2, "0")}
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-ink/40">
                            {reelTitleById.get(scene.reelId) ?? "Unassigned reel"}
                          </p>
                          <p className="mt-0.5 text-[13px] font-semibold leading-snug text-ink">
                            {scene.title}
                          </p>
                          {scene.notes ? (
                            <p className="mt-1 max-w-[34ch] text-[11px] leading-relaxed text-ink/45">
                              {scene.notes}
                            </p>
                          ) : null}
                        </td>
                        <td className="py-3 pr-3 text-[12px] leading-snug text-ink/70">
                          <span className="inline-flex items-start gap-1.5">
                            <ShotIcon type={scene.shotType} className="mt-0.5 h-3 w-3 shrink-0" />
                            <span>{scene.shotType}</span>
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3 pr-3 font-mono text-[11px] tabular-nums text-ink/60">
                          {scene.durationSec}s
                        </td>
                        <td className="py-3 pr-3 text-[12px] leading-relaxed">
                          {scene.onScreenText ? (
                            <p className="text-ink">
                              <span className="mr-1 font-mono text-[8px] uppercase tracking-[0.1em] text-ink/40">
                                Text
                              </span>
                              {scene.onScreenText}
                            </p>
                          ) : null}
                          {scene.dialogue ? (
                            <p
                              className={cn(
                                "text-ink/65",
                                scene.onScreenText && "mt-1.5",
                              )}
                            >
                              <span className="mr-1 font-mono text-[8px] uppercase tracking-[0.1em] text-ink/40">
                                VO
                              </span>
                              {scene.dialogue}
                            </p>
                          ) : null}
                          {!scene.onScreenText && !scene.dialogue ? (
                            <span className="text-ink/35">Silent / visual only</span>
                          ) : null}
                        </td>
                        <td className="py-3 pr-3 text-[12px] leading-relaxed">
                          <p className="text-ink/70">
                            {scene.location || (
                              <span className="text-ink/35">Location TBC</span>
                            )}
                          </p>
                          {scene.props.length > 0 ? (
                            <p className="mt-1 text-[11px] text-ink/45">
                              {scene.props.join(" · ")}
                            </p>
                          ) : null}
                        </td>
                        <td className="py-3 text-right">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.08em]",
                              meta.chip,
                            )}
                          >
                            <span
                              className={cn("h-1.5 w-1.5 rounded-full", meta.dot)}
                              aria-hidden="true"
                            />
                            {meta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-7 grid gap-6 border-t border-ink/15 pt-5 sm:grid-cols-2">
              <div>
                <h3 className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-ink/45">
                  Locations in shooting order
                </h3>
                {locations.length > 0 ? (
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink/70">
                    {locations.join(" → ")}
                  </p>
                ) : (
                  <p className="mt-2 text-[12px] leading-relaxed text-ink/40">
                    No locations set yet. Add them to scenes before you leave the house.
                  </p>
                )}
                <p className="mt-2 text-[11px] leading-relaxed text-ink/40">
                  {setupMinutes > 0
                    ? `Setup estimate for this order: ${formatMinutes(setupMinutes)}. Shoot week can auto-batch identical setups to bring that down.`
                    : "No setup estimate yet."}
                </p>
              </div>

              <div>
                <h3 className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-ink/45">
                  Props to pull
                </h3>
                {props.length > 0 ? (
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {props.map((prop) => (
                      <li
                        key={prop}
                        className="inline-flex items-center gap-1.5 rounded-md border border-ink/15 bg-white/60 px-2 py-1 text-[11.5px] text-ink/70"
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-[2px] border border-ink/30"
                          aria-hidden="true"
                        />
                        {prop}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[12px] leading-relaxed text-ink/40">
                    No props in the plan. Enjoy the light load.
                  </p>
                )}
              </div>
            </div>
          </>
        )}

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-4 font-mono text-[8.5px] uppercase tracking-[0.14em] text-ink/35">
          <span>Generated locally by Calltime · no account, no cloud</span>
          <span>Est. wrap = call time + setup + {SHOOTING_RATIO}× runtime</span>
        </footer>
      </article>
    </div>
  );
}
