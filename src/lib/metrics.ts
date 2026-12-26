import {
  LOCATION_SWITCH_MIN,
  SHOT_META,
  SHOOTING_RATIO,
  STATUS_LABEL,
  type Filters,
  type Project,
  type Reel,
  type Scene,
  type SceneStatus,
} from "../types";

/* ------------------------------------------------------------------ */
/* Ordering helpers                                                    */
/* ------------------------------------------------------------------ */

export function orderedReelScenes(scenes: Scene[], reelId: string): Scene[] {
  return scenes
    .filter((scene) => scene.reelId === reelId)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

export function orderedDayScenes(scenes: Scene[], day: number): Scene[] {
  return scenes
    .filter((scene) => scene.shootDay === day)
    .sort((a, b) => a.shootOrder - b.shootOrder || a.order - b.order || a.id.localeCompare(b.id));
}

/** Scenes flat in storyboard order: reels in project order, scenes in story order. */
export function storyOrder(project: Project): Scene[] {
  return project.reels.flatMap((reel) => orderedReelScenes(project.scenes, reel.id));
}

/** Scenes in waiting-tray order: storyboard order, unscheduled only. */
export function unscheduledScenes(project: Project): Scene[] {
  return storyOrder(project).filter((scene) => scene.shootDay === null);
}

export function scenesByReel(project: Project): { reel: Reel; scenes: Scene[] }[] {
  return project.reels.map((reel) => ({
    reel,
    scenes: orderedReelScenes(project.scenes, reel.id),
  }));
}

/* ------------------------------------------------------------------ */
/* Simple totals                                                       */
/* ------------------------------------------------------------------ */

export function totalRuntime(scenes: Scene[]): number {
  return scenes.reduce((sum, scene) => sum + scene.durationSec, 0);
}

export function scheduledCount(scenes: Scene[]): number {
  return scenes.filter((scene) => scene.shootDay !== null).length;
}

export function scheduledDays(scenes: Scene[]): number {
  return new Set(scenes.filter((scene) => scene.shootDay !== null).map((scene) => scene.shootDay)).size;
}

export function statusCounts(scenes: Scene[]): Record<SceneStatus, number> {
  const counts: Record<SceneStatus, number> = {
    idea: 0,
    scripted: 0,
    filmed: 0,
    edited: 0,
    ready: 0,
  };
  for (const scene of scenes) counts[scene.status] += 1;
  return counts;
}

/* ------------------------------------------------------------------ */
/* Setup / changeover estimate                                         */
/* ------------------------------------------------------------------ */

function locationKey(location: string): string {
  return location.trim().toLowerCase() || "somewhere";
}

/** A "setup" is a shot type at a location. */
export function setupKeyOf(scene: Scene): string {
  return `${locationKey(scene.location)}||${scene.shotType}`;
}

/**
 * Setup / changeover time for scenes in a given shoot order.
 *
 * A run of the same setup is charged once (the first scene's rig time).
 * Starting a different setup costs its rig time; if the location also
 * changes, a location move charge is added. Returning to a setup later
 * in the day pays again — which is exactly what batching removes.
 */
export function estimateSetupMinutes(orderedScenes: Scene[]): number {
  let total = 0;
  let previousKey: string | null = null;
  let previousLocation = "";

  for (const scene of orderedScenes) {
    const key = setupKeyOf(scene);
    const location = locationKey(scene.location);

    if (previousKey === null) {
      total += SHOT_META[scene.shotType].setupMinutes;
    } else if (key !== previousKey) {
      total += SHOT_META[scene.shotType].setupMinutes;
      if (location !== previousLocation) total += LOCATION_SWITCH_MIN;
    }

    previousKey = key;
    previousLocation = location;
  }

  return total;
}

/**
 * Optimal batching for one day: group by location (in first-seen order),
 * then by shot type (in first-seen order within that location). Stable
 * ties keep the existing shoot order.
 */
export function batchDayScenes(scenes: Scene[]): Scene[] {
  const base = [...scenes].sort(
    (a, b) => a.shootOrder - b.shootOrder || a.order - b.order || a.id.localeCompare(b.id),
  );
  const locationRank = new Map<string, number>();
  const typeRank = new Map<string, number>();

  for (const scene of base) {
    const location = locationKey(scene.location);
    if (!locationRank.has(location)) locationRank.set(location, locationRank.size);
    const key = `${location}||${scene.shotType}`;
    if (!typeRank.has(key)) typeRank.set(key, typeRank.size);
  }

  return [...base].sort((a, b) => {
    const locationA = locationRank.get(locationKey(a.location)) ?? 0;
    const locationB = locationRank.get(locationKey(b.location)) ?? 0;
    if (locationA !== locationB) return locationA - locationB;

    const typeA = typeRank.get(setupKeyOf(a)) ?? 0;
    const typeB = typeRank.get(setupKeyOf(b)) ?? 0;
    if (typeA !== typeB) return typeA - typeB;

    return a.shootOrder - b.shootOrder || a.order - b.order;
  });
}

export interface SetupSummary {
  /** Setup minutes at the current shoot order. */
  current: number;
  /** Setup minutes after grouping identical setups per day. */
  batched: number;
  /** Minutes that batching could recover. Never negative. */
  savings: number;
}

export function setupSummary(project: Project): SetupSummary {
  let current = 0;
  let batched = 0;

  for (let day = 0; day < 7; day += 1) {
    const scenes = orderedDayScenes(project.scenes, day);
    if (scenes.length === 0) continue;
    current += estimateSetupMinutes(scenes);
    batched += estimateSetupMinutes(batchDayScenes(scenes));
  }

  return { current, batched, savings: Math.max(0, current - batched) };
}

/** Runtime is multiplied by a rough shooting ratio, then converted to minutes. */
export function shootingMinutes(scenes: Scene[]): number {
  return Math.ceil((totalRuntime(scenes) * SHOOTING_RATIO) / 60);
}

/** Setup estimate + shooting time. Used for the call-sheet wrap estimate. */
export function estimatedShootBlockMinutes(orderedScenes: Scene[]): number {
  return estimateSetupMinutes(orderedScenes) + shootingMinutes(orderedScenes);
}

/* ------------------------------------------------------------------ */
/* Filtering                                                           */
/* ------------------------------------------------------------------ */

export function filterScenes(project: Project, filters: Filters): Scene[] {
  const query = filters.query.trim().toLowerCase();
  const reelTitles = new Map(project.reels.map((reel) => [reel.id, reel.title]));

  return storyOrder(project).filter((scene) => {
    if (filters.status !== "all" && scene.status !== filters.status) return false;
    if (filters.shotType !== "all" && scene.shotType !== filters.shotType) return false;
    if (filters.reelId !== "all" && scene.reelId !== filters.reelId) return false;
    if (!query) return true;

    const haystack = [
      scene.title,
      scene.onScreenText,
      scene.dialogue,
      scene.location,
      scene.notes,
      scene.shotType,
      STATUS_LABEL[scene.status],
      scene.props.join(" "),
      reelTitles.get(scene.reelId) ?? "",
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });
}

/* ------------------------------------------------------------------ */
/* Hook score — five transparent rules, 100 points                     */
/* ------------------------------------------------------------------ */

export type HookRuleState = "pass" | "partial" | "miss";

export interface HookRule {
  id: string;
  label: string;
  detail: string;
  points: number;
  max: number;
  state: HookRuleState;
}

export interface HookResult {
  score: number;
  grade: string;
  color: string;
  rules: HookRule[];
  scene: Scene | null;
}

const HOOK_WORD_RE =
  /\b(why|how|stop|never|nobody|secret|truth|mistake|actually|wait|until|before|instead|finally|should|wrong|don'?t|what|hide|hate|regret|missed|without|no)\b/i;

function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function stateFor(points: number, max: number): HookRuleState {
  if (points >= max) return "pass";
  if (points > 0) return "partial";
  return "miss";
}

function shotChoiceDetail(scene: Scene): { points: number; detail: string } {
  const type = scene.shotType;

  if (type === "POV") {
    return { points: 20, detail: "POV puts the viewer inside the scene — a clean pattern interrupt." };
  }
  if (type === "Before & after") {
    return { points: 20, detail: "A before/after promises a change in the first beat. Strong interrupt." };
  }
  if (type === "Text on screen") {
    return {
      points: 20,
      detail: "Words lead the frame and hold the eye. Just make sure they read in one glance.",
    };
  }
  if (type === "Talking head") {
    return {
      points: 12,
      detail: "Direct address is familiar. It works, but it isn't a pattern interrupt on its own.",
    };
  }
  if (type === "B-roll") {
    return {
      points: 12,
      detail: "B-roll is passive without a sharp line over it. Lead with the line, not the location.",
    };
  }
  return {
    points: 8,
    detail: `${type} takes a beat to settle. Cut to the payoff sooner or add a harder visual hook.`,
  };
}

function gradeFor(score: number): { grade: string; color: string } {
  if (score >= 85) return { grade: "Scroll-stopper", color: "#C7F04B" };
  if (score >= 70) return { grade: "Strong open", color: "#C7F04B" };
  if (score >= 50) return { grade: "Needs a sharper bite", color: "#F4A623" };
  return { grade: "Slow start", color: "#FF7A47" };
}

/**
 * Rules (max points):
 *  1. On-screen text is snackable — 1–8 words (25 / 12 / 4 / 0)
 *  2. Opening line is tight — ≤12 words (20 / 10 / 3 / 0)
 *  3. Shot choice interrupts the scroll (20 / 12 / 8)
 *  4. Scene length is 2–6 seconds (20 / 12 / 6 / 0)
 *  5. A curiosity cue exists — question, number, or tension word (15 / 0)
 */
export function hookScore(scene: Scene | null): HookResult {
  const rules: HookRule[] = [];

  /* 1 — on-screen text */
  {
    const overlay = scene?.onScreenText.trim() ?? "";
    const words = wordCount(overlay);
    let points = 0;
    let detail = "No on-screen text yet. Give muted viewers a reason to keep watching.";

    if (words > 0 && words <= 8) {
      points = 25;
      detail = `${words} word${words === 1 ? "" : "s"} on screen. Short enough to read in one glance.`;
    } else if (words > 8 && words <= 14) {
      points = 12;
      detail = `${words} words on screen. Trim toward 8 so the line lands before the thumb moves.`;
    } else if (words > 14) {
      points = 4;
      detail = `${words} words on screen is a paragraph, not an overlay. Cut it to one signpost line.`;
    }

    rules.push({
      id: "overlay",
      label: "Overlay is snackable",
      detail,
      points,
      max: 25,
      state: stateFor(points, 25),
    });
  }

  /* 2 — opening line */
  {
    const line = scene?.dialogue.trim() ?? "";
    const words = wordCount(line);
    let points = 0;
    let detail = "No opening line yet. Even a short spoken or VO line gives the first frame a job.";

    if (words > 0 && words <= 12) {
      points = 20;
      detail = `${words} spoken word${words === 1 ? "" : "s"}. Tight enough to land before the cut.`;
    } else if (words > 12 && words <= 20) {
      points = 10;
      detail = `${words} spoken words. Try cutting this to one breath, 12 words or fewer.`;
    } else if (words > 20) {
      points = 3;
      detail = `${words} spoken words is a monologue. Start in the middle and save the rest for scene two.`;
    }

    rules.push({
      id: "line",
      label: "Opening line is tight",
      detail,
      points,
      max: 20,
      state: stateFor(points, 20),
    });
  }

  /* 3 — shot choice */
  {
    if (scene) {
      const choice = shotChoiceDetail(scene);
      rules.push({
        id: "shot",
        label: "Shot interrupts the scroll",
        detail: choice.detail,
        points: choice.points,
        max: 20,
        state: stateFor(choice.points, 20),
      });
    } else {
      rules.push({
        id: "shot",
        label: "Shot interrupts the scroll",
        detail: "Add an opening scene to score its shot choice.",
        points: 0,
        max: 20,
        state: "miss",
      });
    }
  }

  /* 4 — length */
  {
    if (!scene) {
      rules.push({
        id: "length",
        label: "Opening runs 2–6 seconds",
        detail: "Add an opening scene to score its length.",
        points: 0,
        max: 20,
        state: "miss",
      });
    } else {
      const seconds = scene.durationSec;
      let points = 0;
      let detail = `${seconds}s opening. Two to six seconds is the sweet spot.`;

      if (seconds >= 2 && seconds <= 6) {
        points = 20;
        detail = `${seconds}s opening. Right in the two-to-six-second sweet spot.`;
      } else if (seconds >= 7 && seconds <= 10) {
        points = 12;
        detail = `${seconds}s opening. Trim two or three seconds, or move this beat later.`;
      } else if (seconds === 1 || (seconds >= 11 && seconds <= 15)) {
        points = 6;
        detail =
          seconds === 1
            ? "A one-second opener barely registers. Give it room to land (2–6s)."
            : `${seconds}s opening. That's a long time before the first cut. Try 2–6s.`;
      } else {
        detail = `${seconds}s before the first cut. Way too long for an opener — trim it or move it.`;
      }

      rules.push({
        id: "length",
        label: "Opening runs 2–6 seconds",
        detail,
        points,
        max: 20,
        state: stateFor(points, 20),
      });
    }
  }

  /* 5 — curiosity cue */
  {
    const combined = `${scene?.onScreenText ?? ""} ${scene?.dialogue ?? ""}`.trim();
    let cue = "";
    let detail = "Add a question, a specific number, or a tension word (why, stop, never, no…) to open a loop.";

    if (combined.includes("?")) {
      cue = "a question";
    } else if (/\d/.test(combined)) {
      cue = "a specific number";
    } else {
      const match = HOOK_WORD_RE.exec(combined);
      if (match) cue = `the tension word “${match[0].toLowerCase()}”`;
    }

    if (combined && cue) detail = `Curiosity cue found: ${cue}. It gives the viewer a reason to stay for the answer.`;

    rules.push({
      id: "curiosity",
      label: "Opens a curiosity loop",
      detail,
      points: cue ? 15 : 0,
      max: 15,
      state: cue ? "pass" : "miss",
    });
  }

  const score = rules.reduce((sum, rule) => sum + rule.points, 0);
  const { grade, color } = gradeFor(score);

  return { score, grade, color, rules, scene };
}

export interface ReelHookInfo {
  reel: Reel;
  scenes: Scene[];
  hook: HookResult;
}

/** Hook result for each reel, scored on its current opening scene. */
export function projectHooks(project: Project): ReelHookInfo[] {
  return project.reels.map((reel) => {
    const scenes = orderedReelScenes(project.scenes, reel.id);
    return { reel, scenes, hook: hookScore(scenes[0] ?? null) };
  });
}

export function hookForReel(project: Project, reelId: string): ReelHookInfo {
  const reel = project.reels.find((item) => item.id === reelId) ?? project.reels[0];
  const scenes = reel ? orderedReelScenes(project.scenes, reel.id) : [];
  return {
    reel: reel ?? { id: "missing", title: "Reel" },
    scenes,
    hook: hookScore(scenes[0] ?? null),
  };
}

/** Average hook score across reels that contain at least one scene. */
export function averageHookScore(project: Project): number | null {
  const scored = projectHooks(project).filter((info) => info.scenes.length > 0);
  if (scored.length === 0) return null;
  const total = scored.reduce((sum, info) => sum + info.hook.score, 0);
  return Math.round(total / scored.length);
}
