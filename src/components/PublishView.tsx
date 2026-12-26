import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Check, Copy, ListChecks, Minus, Plus, Shuffle, Sparkles, X } from "lucide-react";
import { formatClock } from "../lib/dates";
import { generateIdeas } from "../lib/ideas";
import {
  projectHooks,
  scheduledCount,
  statusCounts,
  totalRuntime,
} from "../lib/metrics";
import type { Project } from "../types";
import { cn } from "../utils/cn";
import { Button, MiniBar, inputCls } from "./ui";

interface PublishViewProps {
  project: Project;
  onToggleChecklist: (itemId: string) => void;
  onAddChecklistItem: (label: string) => void;
  onRemoveChecklistItem: (itemId: string) => void;
  onCopy: (text: string, label: string) => void;
}

/**
 * Publish desk: template-built title/caption ideas for any reel, four
 * live readiness gates derived from the plan, and the persisted manual
 * pre-publish checklist.
 */
export function PublishView({
  project,
  onToggleChecklist,
  onAddChecklistItem,
  onRemoveChecklistItem,
  onCopy,
}: PublishViewProps) {
  const [selectedReelId, setSelectedReelId] = useState(project.reels[0]?.id ?? "");
  const [variant, setVariant] = useState(0);
  const [newItem, setNewItem] = useState("");

  useEffect(() => {
    setSelectedReelId(project.reels[0]?.id ?? "");
    setVariant(0);
  }, [project.id]);

  const activeReel =
    project.reels.find((reel) => reel.id === selectedReelId) ?? project.reels[0];

  const ideas = useMemo(
    () => (activeReel ? generateIdeas(project, activeReel, variant) : null),
    [project, activeReel, variant],
  );

  const scenes = project.scenes;
  const total = scenes.length;
  const counts = statusCounts(scenes);
  const scheduled = scheduledCount(scenes);
  const runtime = totalRuntime(scenes);
  const target = project.targetRuntimeSec;

  const scoredHooks = projectHooks(project).filter((info) => info.scenes.length > 0);
  const lowestHook =
    scoredHooks.length > 0 ? Math.min(...scoredHooks.map((info) => info.hook.score)) : null;

  const gates = [
    {
      label: "Every scene is ready to post",
      pass: total > 0 && counts.ready === total,
      detail: total > 0 ? `${counts.ready} of ${total} scenes ready` : "No scenes yet",
    },
    {
      label: "Every scene has a shoot day",
      pass: total > 0 && scheduled === total,
      detail: total > 0 ? `${scheduled} of ${total} scheduled` : "No scenes yet",
    },
    {
      label: "Every scored reel opens at 70+",
      pass: scoredHooks.length > 0 && (lowestHook ?? 0) >= 70,
      detail:
        scoredHooks.length > 0
          ? `Lowest reel opening: ${lowestHook} / 100`
          : "No reels scored yet",
    },
    {
      label: "Runtime is within 10s of target",
      pass: total > 0 && Math.abs(runtime - target) <= 10,
      detail: `${formatClock(runtime)} against a ${formatClock(target)} target`,
    },
  ];
  const passed = gates.filter((gate) => gate.pass).length;

  const checklistDone = project.checklist.filter((item) => item.done).length;
  const checklistTotal = project.checklist.length;
  const checklistPct = checklistTotal > 0 ? (checklistDone / checklistTotal) * 100 : 0;

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const label = newItem.trim();
    if (!label) return;
    onAddChecklistItem(label);
    setNewItem("");
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] xl:items-start">
      {/* Copy lab ---------------------------------------------------- */}
      <section className="min-w-0 rounded-2xl border border-ink/10 bg-cream/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-flame">
              Copy lab
            </p>
            <h2 className="mt-1.5 font-display text-[28px] font-semibold leading-[1.03] tracking-[-0.025em] text-ink">
              Title &amp; caption ideas
            </h2>
            <p className="mt-2 max-w-[60ch] text-xs leading-relaxed text-ink/50">
              Built from this reel&apos;s own hook, beats and locations with plain templates — no
              model, no network. Shuffle rotates the options.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setVariant((current) => current + 1)}
            title="Rotate the template suggestions"
          >
            <Shuffle aria-hidden="true" />
            Shuffle
          </Button>
        </div>

        {project.reels.length > 0 ? (
          <div className="mt-4">
            {project.reels.length > 1 ? (
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a reel for copy ideas">
                {project.reels.map((reel, index) => {
                  const isActive = reel.id === activeReel?.id;
                  return (
                    <button
                      key={reel.id}
                      type="button"
                      aria-pressed={isActive}
                      title={reel.title}
                      onClick={() => setSelectedReelId(reel.id)}
                      className={cn(
                        "max-w-full truncate rounded-full px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.1em] transition sm:max-w-[220px]",
                        isActive
                          ? "bg-ink text-cream"
                          : "border border-ink/10 bg-white/60 text-ink/50 hover:border-ink/30 hover:text-ink",
                      )}
                    >
                      {String(index + 1).padStart(2, "0")} · {reel.title}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/40">
                Reel 01 · {activeReel?.title ?? "Untitled reel"}
              </p>
            )}
          </div>
        ) : null}

        {ideas ? (
          <>
            <div className="mt-5">
              <h3 className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-ink/45">
                Title options
              </h3>
              <ol className="mt-2 divide-y divide-ink/10 border-y border-ink/10">
                {ideas.titles.map((idea, index) => (
                  <li key={`${idea.angle}-${index}`} className="flex items-start gap-3 py-3">
                    <span
                      className="mt-0.5 w-5 shrink-0 font-mono text-[10px] tabular-nums text-ink/25"
                      aria-hidden="true"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-flame">
                        {idea.angle}
                      </p>
                      <p className="mt-1 text-[17px] font-medium leading-[1.22] tracking-[-0.01em] text-ink [text-wrap:pretty] sm:text-[18px]">
                        {idea.text}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Copy title: ${idea.text}`}
                      title="Copy title"
                      onClick={() => onCopy(idea.text, "Title")}
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink/10 bg-white/70 text-ink/45 transition hover:border-ink/25 hover:bg-white hover:text-ink"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-5">
              <h3 className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-ink/45">
                Caption drafts
              </h3>
              <div className="mt-2 space-y-2">
                {ideas.captions.map((idea, index) => (
                  <div
                    key={`${idea.angle}-${index}`}
                    className="rounded-xl border border-ink/10 bg-white/55 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-flame">
                        {idea.angle}
                      </p>
                      <button
                        type="button"
                        aria-label={`Copy ${idea.angle} caption`}
                        title="Copy caption"
                        onClick={() => onCopy(idea.text, "Caption")}
                        className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink/40 transition hover:bg-ink/[0.06] hover:text-ink"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-ink/70">
                      {idea.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-ink/10 bg-paper/60 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-ink/45">
                  Hashtag starter
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2.5"
                  onClick={() => onCopy(ideas.hashtags.join(" "), "Hashtags")}
                >
                  <Copy aria-hidden="true" />
                  Copy tags
                </Button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ideas.hashtags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-ink/10 bg-cream px-2.5 py-1 font-mono text-[10px] text-ink/60"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </>
        ) : (
          <p className="mt-6 rounded-xl border border-dashed border-ink/15 p-5 text-sm text-ink/45">
            Add a reel in project settings and some copy ideas will show up here.
          </p>
        )}
      </section>

      {/* Gates + checklist ------------------------------------------- */}
      <div className="min-w-0 space-y-5">
        <section className="rounded-2xl bg-ink p-5 text-cream shadow-[5px_5px_0_0_rgba(215,242,107,0.9)] sm:p-6">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-acid">
            Readiness gates
          </p>
          <h2 className="mt-1.5 font-display text-[28px] font-semibold leading-[1.03] tracking-[-0.025em]">
            {passed} of {gates.length} green.
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-cream/50">
            Signals update live from the plan. They are prompts, not locks.
          </p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-cream/10">
            <div
              className="h-full rounded-full bg-acid transition-[width] duration-500"
              style={{ width: `${(passed / gates.length) * 100}%` }}
            />
          </div>

          <ul className="mt-5 space-y-3.5">
            {gates.map((gate) => (
              <li key={gate.label} className="flex items-start gap-3">
                <span
                  className={cn(
                    "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                    gate.pass ? "bg-acid text-ink" : "border border-cream/20 text-cream/30",
                  )}
                  aria-hidden="true"
                >
                  {gate.pass ? (
                    <Check className="h-3 w-3" strokeWidth={3} />
                  ) : (
                    <Minus className="h-3 w-3" strokeWidth={3} />
                  )}
                </span>
                <div className="min-w-0">
                  <p
                    className={cn(
                      "text-[13px] font-semibold leading-snug",
                      gate.pass ? "text-cream" : "text-cream/70",
                    )}
                  >
                    {gate.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-cream/45">{gate.detail}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-5 flex items-start gap-2 border-t border-cream/10 pt-4 text-[11px] leading-relaxed text-cream/50">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-acid" aria-hidden="true" />
            Publish when the gates are green and you are happy with the cut.
          </p>
        </section>

        <section className="rounded-2xl border border-ink/10 bg-cream/70 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-flame">
                Before you post
              </p>
              <h2 className="mt-1.5 font-display text-[26px] font-semibold leading-[1.03] tracking-[-0.025em] text-ink">
                {checklistTotal === 0
                  ? "Your checklist"
                  : `${checklistDone} of ${checklistTotal} done`}
              </h2>
            </div>
            <ListChecks className="mt-1 h-5 w-5 shrink-0 text-ink/25" aria-hidden="true" />
          </div>

          <MiniBar value={checklistPct} tone="flame" className="mt-3" />

          {project.checklist.length > 0 ? (
            <ul className="mt-3.5 space-y-0.5">
              {project.checklist.map((item) => (
                <li key={item.id} className="group flex items-start gap-1 rounded-lg px-1.5 transition hover:bg-white/60">
                  <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 py-1.5">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => onToggleChecklist(item.id)}
                      className="peer sr-only"
                    />
                    <span
                      className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border border-ink/25 bg-white text-transparent transition peer-checked:border-ink peer-checked:bg-ink peer-checked:text-acid peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-flame"
                      aria-hidden="true"
                    >
                      {item.done ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                    </span>
                    <span
                      className={cn(
                        "text-[13px] leading-snug transition",
                        item.done
                          ? "text-ink/35 line-through decoration-ink/20"
                          : "text-ink/80",
                      )}
                    >
                      {item.label}
                    </span>
                  </label>
                  <button
                    type="button"
                    aria-label={`Remove checklist item: ${item.label}`}
                    title="Remove this check"
                    onClick={() => onRemoveChecklistItem(item.id)}
                    className="mt-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink/20 opacity-60 transition hover:bg-red-50 hover:text-red-700 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-lg border border-dashed border-ink/15 p-4 text-center text-xs text-ink/40">
              Your checklist is empty. Add the checks you always forget.
            </p>
          )}

          <form className="mt-4 flex gap-2" onSubmit={handleAdd}>
            <label htmlFor="new-checklist-item" className="sr-only">
              Add a checklist item
            </label>
            <input
              id="new-checklist-item"
              type="text"
              value={newItem}
              onChange={(event) => setNewItem(event.target.value)}
              placeholder="Add your own check…"
              maxLength={160}
              className={cn(inputCls, "h-9 min-w-0 flex-1 text-[13px]")}
            />
            <Button
              type="submit"
              variant="primary"
              size="icon"
              disabled={!newItem.trim()}
              aria-label="Add checklist item"
            >
              <Plus aria-hidden="true" />
            </Button>
          </form>
          <p className="mt-2 text-[11px] leading-relaxed text-ink/40">
            Checklist items are saved with this production.
          </p>
        </section>
      </div>
    </div>
  );
}
