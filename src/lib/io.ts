import {
  SHOT_TYPES,
  STATUSES,
  STATUS_LABEL,
  type ChecklistItem,
  type Project,
  type Reel,
  type Scene,
  type SceneStatus,
  type ShotType,
  type Workspace,
} from "../types";
import {
  DAY_LONG,
  formatClock,
  isValidCallTime,
  isValidISODate,
  mondayISO,
  toISODate,
  weekDates,
} from "./dates";
import { makeChecklist, nowISO, uid } from "./factories";
import { orderedDayScenes, totalRuntime } from "./metrics";

type Dict = Record<string, unknown>;

function isRecord(value: unknown): value is Dict {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asText(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function asDay(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 6) return null;
  return parsed;
}

function uniqueStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const trimmed = value.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* Project sanitising                                                  */
/* ------------------------------------------------------------------ */

export function sanitizeProject(raw: unknown, fallbackWeekStart = mondayISO()): Project | null {
  if (!isRecord(raw)) return null;

  const title = asText(raw.title).trim() || "Imported production";
  const premise = asText(raw.premise).trim();
  const weekStartRaw = asText(raw.weekStart);
  const weekStart = isValidISODate(weekStartRaw) ? weekStartRaw : fallbackWeekStart;
  const callTimeRaw = asText(raw.callTime);
  const callTime = isValidCallTime(callTimeRaw) ? callTimeRaw : "09:00";
  const targetRuntimeSec = Math.min(7200, Math.max(5, Math.round(asNumber(raw.targetRuntimeSec, 60))));

  const reels: Reel[] = [];
  const usedReelIds = new Set<string>();
  const rawReels = Array.isArray(raw.reels) ? raw.reels : [];

  rawReels.forEach((item) => {
    if (!isRecord(item)) return;
    let id = asText(item.id).trim() || uid("r");
    while (usedReelIds.has(id)) id = uid("r");
    usedReelIds.add(id);
    reels.push({
      id,
      title: asText(item.title).trim() || `Reel ${reels.length + 1}`,
    });
  });

  if (reels.length === 0) {
    const id = uid("r");
    reels.push({ id, title: "Reel 1" });
    usedReelIds.add(id);
  }

  const usedSceneIds = new Set<string>();
  const rawScenes = Array.isArray(raw.scenes) ? raw.scenes : [];
  const scenes: Scene[] = [];

  rawScenes.forEach((item, index) => {
    if (!isRecord(item)) return;

    let id = asText(item.id).trim() || uid("s");
    while (usedSceneIds.has(id)) id = uid("s");
    usedSceneIds.add(id);

    const shotRaw = asText(item.shotType);
    const shotType: ShotType = (SHOT_TYPES as readonly string[]).includes(shotRaw)
      ? (shotRaw as ShotType)
      : "B-roll";

    const statusRaw = asText(item.status);
    const status: SceneStatus = (STATUSES as readonly string[]).includes(statusRaw)
      ? (statusRaw as SceneStatus)
      : "idea";

    const reelRaw = asText(item.reelId);
    const reelId = usedReelIds.has(reelRaw) ? reelRaw : reels[0].id;

    let props: string[] = [];
    if (Array.isArray(item.props)) {
      props = uniqueStrings(item.props.map((prop) => asText(prop)));
    } else if (typeof item.props === "string") {
      props = uniqueStrings(item.props.split(","));
    }

    scenes.push({
      id,
      reelId,
      title: asText(item.title).trim() || `Scene ${index + 1}`,
      shotType,
      durationSec: Math.min(600, Math.max(1, Math.round(asNumber(item.durationSec, 5)))),
      onScreenText: asText(item.onScreenText),
      dialogue: asText(item.dialogue),
      location: asText(item.location).trim(),
      props,
      status,
      order: asNumber(item.order, index),
      shootDay: asDay(item.shootDay),
      shootOrder: Math.max(0, Math.round(asNumber(item.shootOrder, 0))),
      notes: asText(item.notes),
    });
  });

  // Normalise story order inside each reel, then call-sheet order inside each day.
  for (const reel of reels) {
    const list = scenes
      .filter((scene) => scene.reelId === reel.id)
      .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
    list.forEach((scene, index) => {
      scene.order = index;
    });
  }
  for (let day = 0; day < 7; day += 1) {
    const list = orderedDayScenes(scenes, day).sort(
      (a, b) => a.shootOrder - b.shootOrder || a.order - b.order || a.id.localeCompare(b.id),
    );
    list.forEach((scene, index) => {
      scene.shootOrder = index;
    });
  }

  let checklist: ChecklistItem[];
  if (Array.isArray(raw.checklist)) {
    checklist = [];
    const usedChecklistIds = new Set<string>();
    raw.checklist.forEach((item) => {
      if (!isRecord(item)) return;
      const label = asText(item.label).trim();
      if (!label) return;
      let id = asText(item.id).trim() || uid("chk");
      while (usedChecklistIds.has(id)) id = uid("chk");
      usedChecklistIds.add(id);
      checklist.push({ id, label, done: Boolean(item.done) });
    });
  } else {
    checklist = makeChecklist();
  }

  const now = nowISO();
  return {
    id: asText(raw.id).trim() || uid("p"),
    title,
    premise,
    weekStart,
    callTime,
    targetRuntimeSec,
    reels,
    scenes,
    checklist,
    createdAt: asText(raw.createdAt) || now,
    updatedAt: asText(raw.updatedAt) || now,
  };
}

function dedupeProjectIds(projects: Project[]): Project[] {
  const used = new Set<string>();
  return projects.map((project) => {
    let id = project.id;
    if (used.has(id)) id = uid("p");
    used.add(id);
    return id === project.id ? project : { ...project, id };
  });
}

function looksLikeProject(value: unknown): boolean {
  return (
    isRecord(value) &&
    (typeof value.title === "string" || Array.isArray(value.scenes) || Array.isArray(value.reels))
  );
}

/** Validates a workspace read back from localStorage. */
export function hydrateWorkspace(raw: unknown): Workspace | null {
  if (!isRecord(raw) || !Array.isArray(raw.projects)) return null;

  const fallbackWeekStart = mondayISO();
  const projects = dedupeProjectIds(
    raw.projects
      .map((item) => sanitizeProject(item, fallbackWeekStart))
      .filter((project): project is Project => project !== null),
  );

  if (projects.length === 0) return null;

  const requested = asText(raw.activeProjectId);
  const activeProjectId = projects.some((project) => project.id === requested)
    ? requested
    : projects[0].id;

  return { version: 1, activeProjectId, projects };
}

/**
 * Parses user-provided JSON into projects. Accepts a single project, an
 * array of projects, a Calltime project export, or a full workspace export.
 * Throws an Error with a human-readable message when nothing is usable.
 */
export function parseImport(textInput: string): Project[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(textInput);
  } catch {
    throw new Error("That isn't valid JSON. Pick a Calltime export or a project JSON file.");
  }

  const candidates: unknown[] = [];
  const collect = (value: unknown) => {
    if (looksLikeProject(value)) candidates.push(value);
  };

  if (Array.isArray(parsed)) {
    parsed.forEach(collect);
  } else if (isRecord(parsed)) {
    if (Array.isArray(parsed.projects)) parsed.projects.forEach(collect);
    else if (isRecord(parsed.project)) collect(parsed.project);
    else collect(parsed);
  }

  if (candidates.length === 0) {
    throw new Error(
      "No projects found. A Calltime export contains a “projects” array or a single “project” object.",
    );
  }

  const fallbackWeekStart = mondayISO();
  const projects = dedupeProjectIds(
    candidates
      .map((item) => sanitizeProject(item, fallbackWeekStart))
      .filter((project): project is Project => project !== null),
  );

  if (projects.length === 0) {
    throw new Error("Those projects couldn't be read. Try a fresh Calltime export.");
  }

  return projects;
}

/* ------------------------------------------------------------------ */
/* Export bundles                                                      */
/* ------------------------------------------------------------------ */

export function projectExportBundle(project: Project): string {
  return JSON.stringify(
    {
      app: "calltime",
      kind: "project",
      version: 1,
      exportedAt: nowISO(),
      project,
    },
    null,
    2,
  );
}

export function workspaceExportBundle(workspace: Workspace): string {
  return JSON.stringify(
    {
      app: "calltime",
      kind: "workspace",
      version: 1,
      exportedAt: nowISO(),
      activeProjectId: workspace.activeProjectId,
      projects: workspace.projects,
    },
    null,
    2,
  );
}

export function fileSlug(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || "production";
}

export function downloadFile(filename: string, contents: string, mime: string): void {
  const isCsv = mime.includes("csv");
  const blob = new Blob([isCsv ? "\uFEFF" : "", contents], {
    type: `${mime};charset=utf-8`,
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ------------------------------------------------------------------ */
/* CSV call sheets                                                     */
/* ------------------------------------------------------------------ */

function csvCell(value: string | number): string {
  const raw = String(value ?? "");
  return /[",\r\n]/.test(raw) ? `"${raw.replace(/"/g, '""')}"` : raw;
}

const CSV_HEADER = [
  "Shoot day",
  "Date",
  "Call time",
  "Call sheet #",
  "Reel",
  "Scene title",
  "Shot type",
  "Duration (sec)",
  "Location",
  "Props",
  "On-screen text",
  "Dialogue / VO",
  "Status",
  "Notes",
];

/**
 * Builds a CSV for one shoot day (`day` 0–6) or for every scheduled scene
 * in the week (`day` null). Unscheduled scenes are left out on purpose.
 */
export function buildCallSheetCsv(project: Project, day: number | null): string {
  const dates = weekDates(project.weekStart);
  const reelTitles = new Map(project.reels.map((reel) => [reel.id, reel.title]));
  const days = day === null ? [0, 1, 2, 3, 4, 5, 6] : [day];
  const rows: (string | number)[][] = [CSV_HEADER];

  for (const dayIndex of days) {
    if (dayIndex < 0 || dayIndex > 6) continue;
    const scenes = orderedDayScenes(project.scenes, dayIndex);
    scenes.forEach((scene, index) => {
      rows.push([
        DAY_LONG[dayIndex],
        toISODate(dates[dayIndex]),
        project.callTime,
        index + 1,
        reelTitles.get(scene.reelId) ?? "",
        scene.title,
        scene.shotType,
        scene.durationSec,
        scene.location,
        scene.props.join("; "),
        scene.onScreenText,
        scene.dialogue,
        STATUS_LABEL[scene.status],
        scene.notes,
      ]);
    });
  }

  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export function callSheetCsvFilename(project: Project, day: number | null): string {
  const suffix = day === null ? "week" : DAY_LONG[day].toLowerCase();
  return `${fileSlug(project.title)}-call-sheet-${suffix}.csv`;
}

/** Tiny helper used in blank-state copy, exported for reuse in views. */
export function callSheetTotals(scenes: Scene[]): string {
  return `${formatClock(totalRuntime(scenes))} runtime`;
}
