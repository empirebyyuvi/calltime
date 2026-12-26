import type {
  ChecklistItem,
  Project,
  ProjectMetaPatch,
  Reel,
  Scene,
  SceneDraft,
} from "../types";

export const DEFAULT_CHECKLIST_LABELS = [
  "Hook lands inside the first two seconds",
  "Watched once with sound off — the text still tells the story",
  "Audio clean; music sits under the voice",
  "Captions / subtitles checked for typos",
  "Cover frame picked and readable at thumbnail size",
  "Props returned, set restored, files backed up",
  "Title, caption and hashtags pasted into the scheduler",
  "Posted, then replied to the first few comments",
];

export function uid(prefix = "id"): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
    }
  } catch {
    /* fall through to the non-crypto path */
  }
  const stamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${stamp}-${random}`;
}

export function nowISO(): string {
  return new Date().toISOString();
}

/** `checked` may be a list of default item indexes, or "all". */
export function makeChecklist(checked: number[] | "all" = []): ChecklistItem[] {
  return DEFAULT_CHECKLIST_LABELS.map((label, index) => ({
    id: uid("chk"),
    label,
    done: checked === "all" || checked.includes(index),
  }));
}

export function emptySceneDraft(reelId: string): SceneDraft {
  return {
    title: "",
    reelId,
    shotType: "Talking head",
    durationSec: 5,
    onScreenText: "",
    dialogue: "",
    location: "",
    props: [],
    status: "idea",
    shootDay: null,
    notes: "",
  };
}

const STARTER_DRAFTS: Omit<SceneDraft, "reelId">[] = [
  {
    title: "Opening hook",
    shotType: "Talking head",
    durationSec: 4,
    onScreenText: "",
    dialogue: "",
    location: "",
    props: [],
    status: "idea",
    shootDay: null,
    notes: "Make the first frame a pattern interrupt. Lead with the line, not the setup.",
  },
  {
    title: "The turn",
    shotType: "B-roll",
    durationSec: 6,
    onScreenText: "",
    dialogue: "",
    location: "",
    props: [],
    status: "idea",
    shootDay: null,
    notes: "Show the change. One visual idea, no filler.",
  },
  {
    title: "Payoff + next step",
    shotType: "Talking head",
    durationSec: 5,
    onScreenText: "",
    dialogue: "",
    location: "",
    props: [],
    status: "idea",
    shootDay: null,
    notes: "Land the promise, then give one clear next step.",
  },
];

export interface NewProjectInput {
  title: string;
  premise: string;
  weekStart: string;
  callTime: string;
  targetRuntimeSec: number;
  starter?: boolean;
}

export function createProjectFromInput(input: NewProjectInput): Project {
  const projectId = uid("p");
  const reel: Reel = { id: uid("r"), title: "Reel 1" };
  const now = nowISO();

  const scenes: Scene[] = input.starter
    ? STARTER_DRAFTS.map((draft, index) => ({
        id: uid("s"),
        reelId: reel.id,
        title: draft.title,
        shotType: draft.shotType,
        durationSec: draft.durationSec,
        onScreenText: draft.onScreenText,
        dialogue: draft.dialogue,
        location: draft.location,
        props: [],
        status: draft.status,
        order: index,
        shootDay: null,
        shootOrder: 0,
        notes: draft.notes,
      }))
    : [];

  return {
    id: projectId,
    title: input.title.trim() || "Untitled production",
    premise: input.premise.trim(),
    weekStart: input.weekStart,
    callTime: input.callTime,
    targetRuntimeSec: Math.max(5, Math.round(input.targetRuntimeSec)),
    reels: [reel],
    scenes,
    checklist: makeChecklist(),
    createdAt: now,
    updatedAt: now,
  };
}

export function newReelTitle(existing: Reel[]): string {
  const titles = new Set(existing.map((reel) => reel.title.trim().toLowerCase()));
  let number = existing.length + 1;
  while (titles.has(`reel ${number}`.toLowerCase())) number += 1;
  return `Reel ${number}`;
}

/** Metadata fields only — used when applying a project dialog edit. */
export function projectMetaFrom(project: Project): ProjectMetaPatch {
  return {
    title: project.title,
    premise: project.premise,
    weekStart: project.weekStart,
    callTime: project.callTime,
    targetRuntimeSec: project.targetRuntimeSec,
    reels: project.reels,
  };
}
