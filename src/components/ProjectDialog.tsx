import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { formatWeekRangeLong, isValidCallTime, isValidISODate, mondayISO } from "../lib/dates";
import {
  newReelTitle,
  uid,
  type NewProjectInput,
} from "../lib/factories";
import {
  REEL_ACCENTS,
  type Project,
  type ProjectMetaPatch,
  type Reel,
} from "../types";
import { cn } from "../utils/cn";
import { Button, Modal, inputCls, labelCls, textareaCls } from "./ui";

interface ProjectDialogProps {
  mode: "new" | "edit";
  project?: Project;
  canDelete: boolean;
  onClose: () => void;
  onCreate: (input: NewProjectInput) => void;
  onUpdate: (projectId: string, patch: ProjectMetaPatch) => void;
  onRequestDelete?: (project: Project) => void;
}

interface ProjectFormState {
  title: string;
  premise: string;
  weekStart: string;
  callTime: string;
  targetRuntimeSec: string;
  starter: boolean;
}

function initialForm(project?: Project): ProjectFormState {
  if (project) {
    return {
      title: project.title,
      premise: project.premise,
      weekStart: project.weekStart,
      callTime: project.callTime,
      targetRuntimeSec: String(project.targetRuntimeSec),
      starter: false,
    };
  }
  return {
    title: "",
    premise: "",
    weekStart: mondayISO(),
    callTime: "09:00",
    targetRuntimeSec: "60",
    starter: true,
  };
}

/**
 * One dialog for creating a production and for editing its metadata.
 * Edit mode also manages reels; a reel can only be removed when it is empty
 * (move or delete its scenes first) and at least one reel must remain.
 */
export function ProjectDialog({
  mode,
  project,
  canDelete,
  onClose,
  onCreate,
  onUpdate,
  onRequestDelete,
}: ProjectDialogProps) {
  const [form, setForm] = useState<ProjectFormState>(() => initialForm(project));
  const [reels, setReels] = useState<Reel[]>(() =>
    project ? project.reels.map((reel) => ({ ...reel })) : [],
  );
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof ProjectFormState>(key: K, value: ProjectFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    if (error) setError(null);
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = form.title.trim();
    if (!title) {
      setError("Give this production a title so it's easy to find later.");
      window.requestAnimationFrame(() => document.getElementById("pd-title")?.focus());
      return;
    }
    if (!isValidISODate(form.weekStart)) {
      setError("Pick a valid week-start date (any day works — Calltime uses the Monday of that week).");
      return;
    }
    if (!isValidCallTime(form.callTime)) {
      setError("Call time needs to be a 24-hour time like 08:30.");
      return;
    }
    const target = Number(form.targetRuntimeSec);
    if (!Number.isFinite(target) || target < 5) {
      setError("Set a weekly runtime target of at least 5 seconds.");
      return;
    }
    const targetRuntimeSec = Math.min(7200, Math.round(target));

    if (mode === "new") {
      onCreate({
        title,
        premise: form.premise,
        weekStart: form.weekStart,
        callTime: form.callTime,
        targetRuntimeSec,
        starter: form.starter,
      });
      return;
    }

    if (project) {
      onUpdate(project.id, {
        title,
        premise: form.premise,
        weekStart: form.weekStart,
        callTime: form.callTime,
        targetRuntimeSec,
        reels: reels.map((reel, index) => ({
          id: reel.id,
          title: reel.title.trim() || `Reel ${index + 1}`,
        })),
      });
    }
  };

  const addReel = () => {
    setReels((current) => [...current, { id: uid("r"), title: newReelTitle(current) }]);
  };

  const renameReel = (id: string, title: string) => {
    setReels((current) => current.map((reel) => (reel.id === id ? { ...reel, title } : reel)));
  };

  const removeReel = (id: string) => {
    setReels((current) => {
      if (current.length <= 1) return current;
      return current.filter((reel) => reel.id !== id);
    });
  };

  const title = mode === "new" ? "New production" : "Project settings";
  const eyebrow = mode === "new" ? "Start something" : "Production setup";
  const description =
    mode === "new"
      ? "Name the week, set the target, and decide whether to begin with a three-scene skeleton."
      : "Rename the production, move its week, adjust the runtime target, or tidy the reels.";

  return (
    <Modal
      title={title}
      eyebrow={eyebrow}
      description={description}
      onClose={onClose}
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div>
            {mode === "edit" && project && onRequestDelete ? (
              <Button
                variant="ghost"
                size="sm"
                className="text-red-700 hover:bg-red-50"
                disabled={!canDelete}
                title={
                  canDelete
                    ? "Delete this production and all of its scenes"
                    : "Keep at least one production in the workspace"
                }
                onClick={() => onRequestDelete(project)}
              >
                <Trash2 aria-hidden="true" />
                Delete production
              </Button>
            ) : null}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="flame" size="md" type="submit" form="project-form">
              {mode === "new" ? "Create production" : "Save changes"}
            </Button>
          </div>
        </div>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-800"
          >
            {error}
          </p>
        ) : null}

        <div>
          <label htmlFor="pd-title" className={labelCls}>
            <span>Production title</span>
            <span className="normal-case tracking-normal text-ink/35">Required</span>
          </label>
          <input
            id="pd-title"
            type="text"
            value={form.title}
            onChange={(event) => update("title", event.target.value)}
            placeholder="e.g. Kitchen Reset Week"
            maxLength={90}
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="pd-premise" className={labelCls}>
            Premise
          </label>
          <textarea
            id="pd-premise"
            rows={2}
            value={form.premise}
            onChange={(event) => update("premise", event.target.value)}
            placeholder="One or two sentences about what this week of reels is really saying."
            maxLength={420}
            className={cn(textareaCls, "min-h-[70px]")}
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink/40">
            Shown under the title and used as the opening of the story-recap caption draft.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="pd-week" className={labelCls}>
              Week start
            </label>
            <input
              id="pd-week"
              type="date"
              value={form.weekStart}
              onChange={(event) => update("weekStart", event.target.value)}
              className={inputCls}
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink/40">
              {isValidISODate(form.weekStart)
                ? `Week of ${formatWeekRangeLong(form.weekStart)}`
                : "Pick a date to set the shoot week."}
            </p>
          </div>

          <div>
            <label htmlFor="pd-calltime" className={labelCls}>
              Call time
            </label>
            <input
              id="pd-calltime"
              type="time"
              value={form.callTime}
              onChange={(event) => update("callTime", event.target.value)}
              className={inputCls}
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink/40">
              Used on every daily call sheet as the starting point for wrap estimates.
            </p>
          </div>

          <div>
            <label htmlFor="pd-target" className={labelCls}>
              Weekly target
            </label>
            <div className="relative">
              <input
                id="pd-target"
                type="number"
                inputMode="numeric"
                min={5}
                max={7200}
                step={5}
                value={form.targetRuntimeSec}
                onChange={(event) => update("targetRuntimeSec", event.target.value)}
                className={cn(inputCls, "pr-11 tabular-nums")}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[9px] uppercase tracking-[0.1em] text-ink/35">
                sec
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink/40">
              Total across all reels. The header bar turns flame-coloured if you go over.
            </p>
          </div>
        </div>

        {mode === "new" ? (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-ink/10 bg-paper/50 p-3.5">
            <input
              id="pd-starter"
              type="checkbox"
              checked={form.starter}
              onChange={(event) => update("starter", event.target.checked)}
              className="peer sr-only"
            />
            <span
              className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border border-ink/25 bg-white text-transparent transition peer-checked:border-ink peer-checked:bg-ink peer-checked:text-acid peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-flame"
              aria-hidden="true"
            >
              {form.starter ? (
                <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" aria-hidden="true">
                  <path
                    d="M2.2 6.3 4.8 8.8 9.8 3.4"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : null}
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold leading-snug text-ink">
                Start with a three-scene skeleton
              </span>
              <span className="mt-0.5 block text-[11.5px] leading-relaxed text-ink/50">
                Opening hook, the turn, and payoff + next step. All editable, unscheduled, and
                ready for your words.
              </span>
            </span>
          </label>
        ) : null}

        {mode === "edit" && project ? (
          <div className="rounded-xl border border-ink/10 bg-paper/50 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className={labelCls}>Reels in this production</p>
                <p className="text-[11.5px] leading-relaxed text-ink/45">
                  Each reel gets its own storyboard and hook score. A reel can be removed only when
                  it has no scenes, and one reel must remain.
                </p>
              </div>
              <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.1em] text-ink/35">
                {reels.length} reel{reels.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {reels.map((reel, index) => {
                const sceneCount = project.scenes.filter(
                  (scene) => scene.reelId === reel.id,
                ).length;
                const removeBlocked = sceneCount > 0 || reels.length <= 1;
                const removeReason =
                  reels.length <= 1
                    ? "A production needs at least one reel"
                    : sceneCount > 0
                      ? "Move or delete this reel's scenes first"
                      : "Remove this reel";
                return (
                  <div key={reel.id} className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: REEL_ACCENTS[index % REEL_ACCENTS.length] }}
                      aria-hidden="true"
                    />
                    <label htmlFor={`pd-reel-${reel.id}`} className="sr-only">
                      Reel {index + 1} title
                    </label>
                    <input
                      id={`pd-reel-${reel.id}`}
                      type="text"
                      value={reel.title}
                      onChange={(event) => renameReel(reel.id, event.target.value)}
                      placeholder={`Reel ${index + 1}`}
                      maxLength={80}
                      className={cn(inputCls, "h-9 min-w-0 flex-1 text-[13px]")}
                    />
                    <span className="hidden w-[62px] shrink-0 font-mono text-[9px] uppercase tracking-[0.06em] text-ink/35 sm:block">
                      {sceneCount} scene{sceneCount === 1 ? "" : "s"}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove reel: ${reel.title || `Reel ${index + 1}`}`}
                      title={removeReason}
                      disabled={removeBlocked}
                      onClick={() => removeReel(reel.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/35 transition hover:bg-red-50 hover:text-red-700 disabled:pointer-events-none disabled:opacity-25"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>

            <Button variant="ghost" size="sm" className="mt-2.5 h-8 px-2.5" onClick={addReel}>
              <Plus aria-hidden="true" />
              Add reel
            </Button>
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
