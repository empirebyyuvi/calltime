import { useEffect, useState } from "react";
import { Check, Minus, Sparkles, X } from "lucide-react";
import { hookForReel } from "../lib/metrics";
import type { Project } from "../types";
import { cn } from "../utils/cn";

/**
 * The Hook Doctor: scores the first storyboard scene of each reel using
 * five visible rules worth 100 points. Every rule shows its detail and
 * points so the score never feels like a black box.
 */
export function HookPanel({ project }: { project: Project }) {
  const [selectedReelId, setSelectedReelId] = useState(project.reels[0]?.id ?? "");

  useEffect(() => {
    setSelectedReelId(project.reels[0]?.id ?? "");
  }, [project.id, project.reels]);

  const activeReelId = project.reels.some((reel) => reel.id === selectedReelId)
    ? selectedReelId
    : (project.reels[0]?.id ?? "");
  const info = hookForReel(project, activeReelId);
  const opening = info.scenes[0] ?? null;
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dash = (circumference * Math.max(0, Math.min(100, info.hook.score))) / 100;

  return (
    <div className="nice-scroll rounded-2xl shadow-[5px_5px_0_0_rgba(255,90,42,0.95)] xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
      <section className="rounded-2xl bg-ink text-cream" aria-label="Hook check">
        <header className="flex items-start justify-between gap-3 border-b border-cream/10 px-5 pb-4 pt-5">
          <div className="min-w-0">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-acid">Hook check</p>
            <h2 className="mt-1.5 font-display text-[25px] font-semibold leading-[1.04] tracking-[-0.02em]">
              Will they stop at frame one?
            </h2>
          </div>
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-acid" aria-hidden="true" />
        </header>

        {project.reels.length > 0 ? (
          <div className="px-5 pt-4">
            {project.reels.length > 1 ? (
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label="Choose a reel to score"
              >
                {project.reels.map((reel, index) => {
                  const isActive = reel.id === activeReelId;
                  return (
                    <button
                      key={reel.id}
                      type="button"
                      aria-pressed={isActive}
                      title={reel.title}
                      onClick={() => setSelectedReelId(reel.id)}
                      className={cn(
                        "max-w-full truncate rounded-full px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] transition sm:max-w-[180px]",
                        isActive
                          ? "bg-cream text-ink"
                          : "border border-cream/15 text-cream/60 hover:border-cream/40 hover:text-cream",
                      )}
                    >
                      {String(index + 1).padStart(2, "0")} · {reel.title}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="truncate font-mono text-[9px] uppercase tracking-[0.16em] text-cream/40">
                Reel 01 · {info.reel.title}
              </p>
            )}
          </div>
        ) : null}

        <div className="flex items-center gap-4 px-5 pt-4">
          <div className="relative h-[92px] w-[92px] shrink-0">
            <svg
              viewBox="0 0 80 80"
              className="h-full w-full"
              role="img"
              aria-label={`Hook score ${info.hook.score} out of 100`}
            >
              <circle cx="40" cy="40" r={radius} fill="none" stroke="rgba(251,248,240,0.13)" strokeWidth="6" />
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                stroke={info.hook.color}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${dash} ${circumference - dash}`}
                transform="rotate(-90 40 40)"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-[30px] font-semibold leading-none tracking-[-0.03em]">
                {info.hook.score}
              </span>
              <span className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.16em] text-cream/40">
                of 100
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <p className="font-display text-[23px] font-semibold leading-[1.04] tracking-[-0.02em]">
              {info.hook.grade}
            </p>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-cream/60">
              {opening ? (
                <>
                  Opening scene: <span className="font-semibold text-cream/85">“{opening.title}”</span>
                </>
              ) : (
                "Add a scene to open this reel."
              )}
            </p>
            {opening ? (
              <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.14em] text-cream/35">
                {opening.durationSec}s · {opening.shotType}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-5 border-t border-cream/10 px-5">
          <ul className="space-y-2 py-4">
            {info.hook.rules.map((rule) => {
              const stateClass =
                rule.state === "pass"
                  ? "bg-acid text-ink"
                  : rule.state === "partial"
                    ? "bg-amber-400 text-ink"
                    : "bg-cream/10 text-cream/35";
              return (
                <li key={rule.id} className="rounded-xl border border-cream/10 bg-white/[0.045] p-3">
                  <div className="flex items-start gap-2.5">
                    <span
                      className={cn(
                        "mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                        stateClass,
                      )}
                      aria-hidden="true"
                    >
                      {rule.state === "pass" ? (
                        <Check className="h-3 w-3" strokeWidth={3} />
                      ) : rule.state === "partial" ? (
                        <Minus className="h-3 w-3" strokeWidth={3} />
                      ) : (
                        <X className="h-3 w-3" strokeWidth={2.6} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[12.5px] font-semibold leading-snug text-cream">
                          {rule.label}
                        </p>
                        <span className="shrink-0 font-mono text-[10px] tabular-nums text-cream/55">
                          {rule.points}/{rule.max}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-cream/55">{rule.detail}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <footer className="border-t border-cream/10 px-5 py-4 text-[11px] leading-relaxed text-cream/45">
          Five rules, 100 points. The opening scene is the one with the lowest story order in this
          reel. Its score updates live when you edit it or drag another scene to the front.
        </footer>
      </section>
    </div>
  );
}
