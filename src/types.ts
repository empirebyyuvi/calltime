export const SHOT_TYPES = [
  "Talking head",
  "POV",
  "B-roll",
  "Tutorial demo",
  "Before & after",
  "Voiceover montage",
  "Text on screen",
  "Screen capture",
] as const;

export type ShotType = (typeof SHOT_TYPES)[number];

export const STATUSES = ["idea", "scripted", "filmed", "edited", "ready"] as const;

export type SceneStatus = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<SceneStatus, string> = {
  idea: "Idea",
  scripted: "Scripted",
  filmed: "Filmed",
  edited: "Edited",
  ready: "Ready",
};

/** Full literal class strings so Tailwind can see them. */
export const STATUS_META: Record<
  SceneStatus,
  { label: string; dot: string; chip: string; ring: string }
> = {
  idea: {
    label: "Idea",
    dot: "bg-stone-400",
    chip: "border-stone-300/70 bg-stone-200/70 text-stone-700",
    ring: "bg-stone-400",
  },
  scripted: {
    label: "Scripted",
    dot: "bg-sky-500",
    chip: "border-sky-200 bg-sky-100 text-sky-800",
    ring: "bg-sky-500",
  },
  filmed: {
    label: "Filmed",
    dot: "bg-amber-500",
    chip: "border-amber-200 bg-amber-100 text-amber-900",
    ring: "bg-amber-500",
  },
  edited: {
    label: "Edited",
    dot: "bg-violet-500",
    chip: "border-violet-200 bg-violet-100 text-violet-800",
    ring: "bg-violet-500",
  },
  ready: {
    label: "Ready",
    dot: "bg-lime-500",
    chip: "border-lime-200 bg-lime-100 text-lime-900",
    ring: "bg-lime-500",
  },
};

export interface ShotMeta {
  /** Estimated rig / lighting time when this shot type starts a new run. */
  setupMinutes: number;
  /** Storyboard frame gradient. */
  tint: string;
  blurb: string;
}

export const SHOT_META: Record<ShotType, ShotMeta> = {
  "Talking head": {
    setupMinutes: 35,
    tint: "linear-gradient(155deg, #172033 0%, #2d4be0 100%)",
    blurb: "Direct-to-camera. Audio and eyeline matter most.",
  },
  POV: {
    setupMinutes: 18,
    tint: "linear-gradient(155deg, #11352b 0%, #3f9a70 100%)",
    blurb: "Put the viewer inside the moment. Hands, feet, movement.",
  },
  "B-roll": {
    setupMinutes: 15,
    tint: "linear-gradient(155deg, #3a2418 0%, #c06432 100%)",
    blurb: "Supporting footage that gives the voice room to breathe.",
  },
  "Tutorial demo": {
    setupMinutes: 30,
    tint: "linear-gradient(155deg, #1f3321 0%, #6c9c3e 100%)",
    blurb: "Overhead or hands-on demonstration. Usually repeats takes.",
  },
  "Before & after": {
    setupMinutes: 25,
    tint: "linear-gradient(155deg, #3c1a28 0%, #b8496a 100%)",
    blurb: "A matched pair of frames. Lock the angle between halves.",
  },
  "Voiceover montage": {
    setupMinutes: 10,
    tint: "linear-gradient(155deg, #2e291a 0%, #a0862f 100%)",
    blurb: "Recorded lines over assembled visuals. Low rig, high edit.",
  },
  "Text on screen": {
    setupMinutes: 8,
    tint: "linear-gradient(155deg, #261b3d 0%, #7554c7 100%)",
    blurb: "A designed card. Fast to shoot, must be readable muted.",
  },
  "Screen capture": {
    setupMinutes: 12,
    tint: "linear-gradient(155deg, #152b2e 0%, #3d7d89 100%)",
    blurb: "Recorded screen take. Clean up notifications first.",
  },
};

export const LOCATION_SWITCH_MIN = 20;
export const SHOOTING_RATIO = 8;

export const REEL_ACCENTS = [
  "#FF5A2A",
  "#2D4BE0",
  "#C48A1C",
  "#0E7C6B",
  "#7B4BD6",
  "#B23A64",
];

export interface Scene {
  id: string;
  reelId: string;
  title: string;
  shotType: ShotType;
  durationSec: number;
  onScreenText: string;
  dialogue: string;
  location: string;
  props: string[];
  status: SceneStatus;
  /** Story order inside its reel. Lower comes first. */
  order: number;
  /** 0 = Monday … 6 = Sunday, or null when not yet scheduled. */
  shootDay: number | null;
  /** Call-sheet order inside the shoot day. Lower comes first. */
  shootOrder: number;
  notes: string;
}

export interface SceneDraft {
  title: string;
  reelId: string;
  shotType: ShotType;
  durationSec: number;
  onScreenText: string;
  dialogue: string;
  location: string;
  props: string[];
  status: SceneStatus;
  shootDay: number | null;
  notes: string;
}

export type ScenePatch = Partial<SceneDraft>;

export interface Reel {
  id: string;
  title: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface Project {
  id: string;
  title: string;
  premise: string;
  /** ISO date (yyyy-mm-dd) for the Monday that starts this shoot week. */
  weekStart: string;
  /** 24-hour local call time for call sheets, e.g. "08:30". */
  callTime: string;
  /** Weekly runtime target in seconds across all reels. */
  targetRuntimeSec: number;
  reels: Reel[];
  scenes: Scene[];
  checklist: ChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

export type ProjectMetaPatch = Pick<
  Project,
  "title" | "premise" | "weekStart" | "callTime" | "targetRuntimeSec"
> & { reels?: Reel[] };

export interface Workspace {
  version: 1;
  activeProjectId: string;
  projects: Project[];
}

export type ViewId = "storyboard" | "board" | "week" | "callsheet" | "publish";

export interface Filters {
  query: string;
  status: SceneStatus | "all";
  shotType: ShotType | "all";
  reelId: string | "all";
}

export const EMPTY_FILTERS: Filters = {
  query: "",
  status: "all",
  shotType: "all",
  reelId: "all",
};

export function hasActiveFilters(filters: Filters): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.status !== "all" ||
    filters.shotType !== "all" ||
    filters.reelId !== "all"
  );
}
