import { useState, type FormEvent } from "react";
import { Copy, Trash2 } from "lucide-react";
import { DAY_LONG, dayDate, formatShortDate } from "../lib/dates";
import { orderedReelScenes } from "../lib/metrics";
import {
  SHOT_META,
  SHOT_TYPES,
  STATUSES,
  STATUS_LABEL,
  type Project,
  type Scene,
  type SceneDraft,
  type SceneStatus,
  type ShotType,
} from "../types";
import { cn } from "../utils/cn";
import { SceneFrame } from "./SceneFrame";
import { ShotIcon } from "./ShotIcon";
import { Button, Drawer, Select, inputCls, labelCls, textareaCls } from "./ui";

export type SceneEditorDefaults = Partial<
  Pick<Scene, "reelId" | "shootDay" | "status">
>;

interface SceneEditorProps {
  project: Project;
  scene: Scene | null;
  defaults?: SceneEditorDefaults;
  onClose: () => void;
  onSave: (draft: SceneDraft, sceneId?: string) => void;
  onRequestDelete: (scene: Scene) => void;
  onDuplicate: (scene: Scene) => void;
}

interface FormState {
  title: string;
  reelId: string;
  shotType: ShotType;
  durationSec: string;
  onScreenText: string;
  dialogue: string;
  location: string;
  propsText: string;
  status: SceneStatus;
  shootDay: string;
  notes: string;
}

function wordCount(value: string): number {
  const trimmed = value.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function initialState(
  project: Project,
  scene: Scene | null,
  defaults?: SceneEditorDefaults,
): FormState {
  if (scene) {
    return {
      title: scene.title,
      reelId: scene.reelId,
      shotType: scene.shotType,
      durationSec: String(scene.durationSec),
      onScreenText: scene.onScreenText,
      dialogue: scene.dialogue,
      location: scene.location,
      propsText: scene.props.join(", "),
      status: scene.status,
      shootDay: scene.shootDay === null ? "unscheduled" : String(scene.shootDay),
      notes: scene.notes,
    };
  }

  const reel =
    project.reels.find((item) => item.id === defaults?.reelId) ?? project.reels[0];
  const day = defaults?.shootDay ?? null;

  return {
    title: "",
    reelId: reel?.id ?? "",
    shotType: "Talking head",
    durationSec: "5",
    onScreenText: "",
    dialogue: "",
    location: "",
    propsText: "",
    status: defaults?.status ?? "idea",
    shootDay: day === null ? "unscheduled" : String(day),
    notes: "",
  };
}

/**
 * Right-hand scene drawer used for both adding and editing. The preview
 * frame updates as you type; saving commits to the scene, which in turn
 * moves the storyboard order, shoot schedule, totals and hook score.
 */
export function SceneEditor({
  project,
  scene,
  defaults,
  onClose,
  onSave,
  onRequestDelete,
  onDuplicate,
}: SceneEditorProps) {
  const [form, setForm] = useState<FormState>(() => initialState(project, scene, defaults));
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const parsedDuration = Math.min(600, Math.max(1, Math.round(Number(form.durationSec) || 5)));
  const overlayWords = wordCount(form.onScreenText);
  const lineWords = wordCount(form.dialogue);
  const overlayTone =
    overlayWords === 0
      ? "text-ink/35"
      : overlayWords <= 8
        ? "text-lime-700"
        : overlayWords <= 14
          ? "text-amber-700"
          : "text-flame";
  const lineTone =
    lineWords === 0
      ? "text-ink/35"
      : lineWords <= 12
        ? "text-lime-700"
        : lineWords <= 20
          ? "text-amber-700"
          : "text-flame";

  const existingLocations = Array.from(
    new Set(project.scenes.map((item) => item.location.trim()).filter(Boolean)),
  );
  const currentReel = project.reels.find((reel) => reel.id === form.reelId) ?? project.reels[0];
  const currentReelTitle = currentReel?.title ?? "Reel";
  const openingNumber = scene
    ? orderedReelScenes(project.scenes, scene.reelId).findIndex((item) => item.id === scene.id) + 1
    : 0;
  const eyebrow = scene
    ? `Scene ${String(Math.max(1, openingNumber)).padStart(2, "0")} · ${currentReelTitle}`
    : `New scene · ${currentReelTitle}`;

  const preview = {
    shotType: form.shotType,
    title: form.title.trim() || "Untitled scene",
    durationSec: parsedDuration,
    onScreenText: form.onScreenText,
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = form.title.trim();

    if (!title) {
      setError("Give this scene a working title so the storyboard stays readable.");
      window.requestAnimationFrame(() => document.getElementById("scene-title")?.focus());
      return;
    }

    setError(null);
    const numericDay = form.shootDay === "unscheduled" ? null : Number(form.shootDay);
    const shootDay =
      numericDay !== null && Number.isInteger(numericDay) && numericDay >= 0 && numericDay <= 6
        ? numericDay
        : null;

    const draft: SceneDraft = {
      title,
      reelId: currentReel?.id ?? "",
      shotType: form.shotType,
      durationSec: parsedDuration,
      onScreenText: form.onScreenText.trim(),
      dialogue: form.dialogue.trim(),
      location: form.location.trim(),
      props: form.propsText
        .split(",")
        .map((prop) => prop.trim())
        .filter(Boolean),
      status: form.status,
      shootDay,
      notes: form.notes.trim(),
    };

    onSave(draft, scene?.id);
  };

  return (
    <Drawer title={scene ? "Edit scene" : "Add a scene"} eyebrow={eyebrow} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col">
        {/* Live preview ------------------------------------------------ */}
        <div className="flex gap-4 rounded-2xl bg-ink p-4 text-cream">
          <SceneFrame scene={preview} size="md" className="w-[86px] shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-acid">
              Live storyboard frame
            </p>
            <p className="mt-1.5 line-clamp-2 font-display text-[22px] font-semibold leading-[1.05] tracking-[-0.02em]">
              {preview.title}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[9px] uppercase tracking-[0.1em] text-cream/50">
              <span className="inline-flex items-center gap-1.5">
                <ShotIcon type={form.shotType} className="h-3.5 w-3.5 shrink-0" />
                {form.shotType}
              </span>
              <span className="text-cream/20" aria-hidden="true">
                ·
              </span>
              <span>{parsedDuration}s</span>
              <span className="text-cream/20" aria-hidden="true">
                ·
              </span>
              <span>
                {overlayWords > 0
                  ? `${overlayWords} word${overlayWords === 1 ? "" : "s"} on screen`
                  : "No overlay yet"}
              </span>
            </div>
            {form.dialogue.trim() ? (
              <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-cream/55">
                “{form.dialogue.trim()}”
              </p>
            ) : null}
          </div>
        </div>

        {/* Fields ------------------------------------------------------ */}
        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="scene-title" className={labelCls}>
              <span>Scene title</span>
              <span className="normal-case tracking-normal text-ink/35">Required</span>
            </label>
            <input
              id="scene-title"
              type="text"
              value={form.title}
              onChange={(event) => {
                update("title", event.target.value);
                if (error) setError(null);
              }}
              placeholder="What happens in this beat?"
              maxLength={90}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "scene-title-error" : undefined}
              className={cn(
                inputCls,
                error && "border-red-500 focus:border-red-600 focus:ring-red-500/20",
              )}
            />
            {error ? (
              <p id="scene-title-error" role="alert" className="mt-1.5 text-xs text-red-700">
                {error}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="scene-reel" className={labelCls}>
                Reel
              </label>
              <Select
                id="scene-reel"
                value={form.reelId}
                onChange={(event) => update("reelId", event.target.value)}
              >
                {project.reels.map((reel) => (
                  <option key={reel.id} value={reel.id}>
                    {reel.title}
                  </option>
                ))}
              </Select>
              {scene && form.reelId !== scene.reelId ? (
                <p className="mt-1.5 text-[11px] leading-relaxed text-ink/40">
                  Moving reels puts this scene at the end of the new story.
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="scene-status" className={labelCls}>
                Status
              </label>
              <Select
                id="scene-status"
                value={form.status}
                onChange={(event) => update("status", event.target.value as SceneStatus)}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABEL[status]}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_132px]">
            <div>
              <label htmlFor="scene-shot" className={labelCls}>
                Shot type
              </label>
              <Select
                id="scene-shot"
                value={form.shotType}
                onChange={(event) => update("shotType", event.target.value as ShotType)}
              >
                {SHOT_TYPES.map((shot) => (
                  <option key={shot} value={shot}>
                    {shot}
                  </option>
                ))}
              </Select>
              <p className="mt-1.5 text-[11px] leading-relaxed text-ink/40">
                {SHOT_META[form.shotType].blurb} Rig estimate:{" "}
                {SHOT_META[form.shotType].setupMinutes} min when it starts a new setup.
              </p>
            </div>

            <div>
              <label htmlFor="scene-duration" className={labelCls}>
                Length
              </label>
              <div className="relative">
                <input
                  id="scene-duration"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={600}
                  step={1}
                  value={form.durationSec}
                  onChange={(event) => update("durationSec", event.target.value)}
                  className={cn(inputCls, "pr-10 tabular-nums")}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[9px] uppercase tracking-[0.12em] text-ink/35">
                  sec
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-ink/40">2–6s for the opener.</p>
            </div>
          </div>

          <div>
            <label htmlFor="scene-overlay" className={labelCls}>
              <span>On-screen text</span>
              <span className={cn("normal-case tracking-normal", overlayTone)}>
                {overlayWords} word{overlayWords === 1 ? "" : "s"}
              </span>
            </label>
            <textarea
              id="scene-overlay"
              rows={2}
              value={form.onScreenText}
              onChange={(event) => update("onScreenText", event.target.value)}
              placeholder="The line that appears on screen"
              className={cn(textareaCls, "min-h-[68px]")}
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink/40">
              Hook check rewards 1–8 words here. It&apos;s the only text muted viewers see in frame.
            </p>
          </div>

          <div>
            <label htmlFor="scene-dialogue" className={labelCls}>
              <span>Dialogue / voiceover</span>
              <span className={cn("normal-case tracking-normal", lineTone)}>
                {lineWords} word{lineWords === 1 ? "" : "s"}
              </span>
            </label>
            <textarea
              id="scene-dialogue"
              rows={3}
              value={form.dialogue}
              onChange={(event) => update("dialogue", event.target.value)}
              placeholder="What is said out loud, or what the voiceover says"
              className={textareaCls}
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink/40">
              Aim for 12 words or fewer in an opening scene. Save the rest for the next beat.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="scene-location" className={labelCls}>
                Location
              </label>
              <input
                id="scene-location"
                type="text"
                list="scene-locations"
                value={form.location}
                onChange={(event) => update("location", event.target.value)}
                placeholder="Kitchen, studio desk, porch…"
                maxLength={80}
                className={inputCls}
              />
              <datalist id="scene-locations">
                {existingLocations.map((location) => (
                  <option key={location} value={location} />
                ))}
              </datalist>
              {existingLocations.length > 0 ? (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-ink/35">
                    Reuse
                  </span>
                  {existingLocations.slice(0, 6).map((location) => (
                    <button
                      key={location}
                      type="button"
                      onClick={() => update("location", location)}
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[9px] transition",
                        form.location === location
                          ? "border-ink/50 bg-ink text-cream"
                          : "border-ink/10 bg-white/60 text-ink/50 hover:border-ink/30 hover:text-ink",
                      )}
                    >
                      {location}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-[11px] leading-relaxed text-ink/40">
                  Used for setup batching and the call sheet.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="scene-day" className={labelCls}>
                Shoot day
              </label>
              <Select
                id="scene-day"
                value={form.shootDay}
                onChange={(event) => update("shootDay", event.target.value)}
              >
                <option value="unscheduled">Unscheduled</option>
                {Array.from({ length: 7 }, (_, index) => (
                  <option key={index} value={String(index)}>
                    {DAY_LONG[index]} · {formatShortDate(dayDate(project.weekStart, index))}
                  </option>
                ))}
              </Select>
              <p className="mt-1.5 text-[11px] leading-relaxed text-ink/40">
                Adding a day puts this scene at the end of that call sheet. Unscheduled scenes
                wait in the Shoot week tray.
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="scene-props" className={labelCls}>
              Props
            </label>
            <input
              id="scene-props"
              type="text"
              value={form.propsText}
              onChange={(event) => update("propsText", event.target.value)}
              placeholder="Phone, charger, notebook"
              maxLength={240}
              className={inputCls}
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink/40">
              Separate with commas. Every prop rolls onto the call sheet&apos;s pull list.
            </p>
          </div>

          <div>
            <label htmlFor="scene-notes" className={labelCls}>
              <span>Director&apos;s notes</span>
              <span className="normal-case tracking-normal text-ink/35">Optional</span>
            </label>
            <textarea
              id="scene-notes"
              rows={2}
              value={form.notes}
              onChange={(event) => update("notes", event.target.value)}
              placeholder="Framing, timing, a reminder for the edit"
              className={cn(textareaCls, "min-h-[64px]")}
            />
          </div>
        </div>

        {/* Footer ------------------------------------------------------ */}
        <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-6 flex flex-wrap items-center justify-between gap-2 rounded-b-2xl border-t border-ink/10 bg-cream/95 px-5 py-4 backdrop-blur sm:-mx-6 sm:px-6">
          {scene ? (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => onDuplicate(scene)}>
                <Copy aria-hidden="true" />
                Duplicate
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-red-700 hover:bg-red-50"
                onClick={() => onRequestDelete(scene)}
              >
                <Trash2 aria-hidden="true" />
                Delete
              </Button>
            </div>
          ) : (
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/35">
              Saved when you add it
            </p>
          )}

          <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="flame" size="md" type="submit">
              {scene ? "Save changes" : "Add scene"}
            </Button>
          </div>
        </div>
      </form>
    </Drawer>
  );
}
