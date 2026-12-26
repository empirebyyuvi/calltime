import type {
  Project,
  Reel,
  Scene,
  SceneDraft,
  ScenePatch,
  SceneStatus,
} from "../types";
import { uid } from "./factories";
import {
  batchDayScenes,
  estimateSetupMinutes,
  orderedDayScenes,
  orderedReelScenes,
} from "./metrics";

/* ------------------------------------------------------------------ */
/* Small normalization helpers                                         */
/* ------------------------------------------------------------------ */

function clampDay(day: number | null | undefined): number | null {
  if (typeof day !== "number" || !Number.isInteger(day) || day < 0 || day > 6) return null;
  return day;
}

function cleanProps(props: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of props) {
    const prop = raw.trim();
    if (!prop) continue;
    const key = prop.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(prop);
  }
  return result;
}

function reindexReel(scenes: Scene[], reelId: string): Scene[] {
  const ordered = scenes
    .filter((scene) => scene.reelId === reelId)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  const orderById = new Map(ordered.map((scene, index) => [scene.id, index]));
  return scenes.map((scene) =>
    scene.reelId === reelId ? { ...scene, order: orderById.get(scene.id) ?? scene.order } : scene,
  );
}

function reindexDay(scenes: Scene[], day: number): Scene[] {
  const ordered = orderedDayScenes(scenes, day);
  const orderById = new Map(ordered.map((scene, index) => [scene.id, index]));
  return scenes.map((scene) =>
    scene.shootDay === day ? { ...scene, shootOrder: orderById.get(scene.id) ?? scene.shootOrder } : scene,
  );
}

/* ------------------------------------------------------------------ */
/* Storyboard: order inside reels                                      */
/* ------------------------------------------------------------------ */

/**
 * Moves a scene before `beforeSceneId` inside the target reel, or to the
 * end when `beforeSceneId` is null. Orders are re-indexed from 0.
 */
export function reorderSceneInProject(
  project: Project,
  sceneId: string,
  targetReelId: string,
  beforeSceneId: string | null,
): Project {
  const dragged = project.scenes.find((scene) => scene.id === sceneId);
  if (!dragged) return project;
  if (!project.reels.some((reel) => reel.id === targetReelId)) return project;

  const sourceReelId = dragged.reelId;
  const updates = new Map<string, { reelId: string; order: number }>();

  if (sourceReelId === targetReelId) {
    const list = orderedReelScenes(project.scenes, targetReelId).filter((scene) => scene.id !== sceneId);
    const foundIndex =
      beforeSceneId && beforeSceneId !== sceneId
        ? list.findIndex((scene) => scene.id === beforeSceneId)
        : -1;
    const position = foundIndex >= 0 ? foundIndex : list.length;
    list.splice(position, 0, dragged);
    list.forEach((scene, index) => updates.set(scene.id, { reelId: targetReelId, order: index }));
  } else {
    const targetList = orderedReelScenes(project.scenes, targetReelId);
    const foundIndex =
      beforeSceneId && beforeSceneId !== sceneId
        ? targetList.findIndex((scene) => scene.id === beforeSceneId)
        : -1;
    const position = foundIndex >= 0 ? foundIndex : targetList.length;
    targetList.splice(position, 0, dragged);
    targetList.forEach((scene, index) => updates.set(scene.id, { reelId: targetReelId, order: index }));

    const sourceList = orderedReelScenes(project.scenes, sourceReelId).filter(
      (scene) => scene.id !== sceneId,
    );
    sourceList.forEach((scene, index) =>
      updates.set(scene.id, { reelId: sourceReelId, order: index }),
    );
  }

  if (updates.size === 0) return project;

  return {
    ...project,
    scenes: project.scenes.map((scene) => {
      const update = updates.get(scene.id);
      return update ? { ...scene, ...update } : scene;
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Shoot week: day assignment and call-sheet order                     */
/* ------------------------------------------------------------------ */

/**
 * Schedules a scene on a day (or unschedules it with `null`) and places it
 * before `beforeSceneId` in the call-sheet order, or at the end when null.
 */
export function scheduleSceneInProject(
  project: Project,
  sceneId: string,
  day: number | null,
  beforeSceneId: string | null,
): Project {
  const scene = project.scenes.find((item) => item.id === sceneId);
  if (!scene) return project;

  const targetDay = clampDay(day);
  if (day !== null && targetDay === null) return project;

  const oldDay = scene.shootDay;
  const updates = new Map<string, { shootDay: number | null; shootOrder: number }>();

  if (targetDay !== null) {
    const targetList = orderedDayScenes(project.scenes, targetDay).filter(
      (item) => item.id !== sceneId,
    );
    const foundIndex =
      beforeSceneId && beforeSceneId !== sceneId
        ? targetList.findIndex((item) => item.id === beforeSceneId)
        : -1;
    const position = foundIndex >= 0 ? foundIndex : targetList.length;
    targetList.splice(position, 0, scene);
    targetList.forEach((item, index) =>
      updates.set(item.id, { shootDay: targetDay, shootOrder: index }),
    );
  }

  if (oldDay !== null && oldDay !== targetDay) {
    const oldList = orderedDayScenes(project.scenes, oldDay).filter((item) => item.id !== sceneId);
    oldList.forEach((item, index) => updates.set(item.id, { shootDay: oldDay, shootOrder: index }));
  }

  if (targetDay === null) {
    if (oldDay === null) return project;
    updates.set(sceneId, { shootDay: null, shootOrder: 0 });
  }

  if (updates.size === 0) return project;

  return {
    ...project,
    scenes: project.scenes.map((item) => {
      const update = updates.get(item.id);
      return update ? { ...item, ...update } : item;
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Scene CRUD                                                          */
/* ------------------------------------------------------------------ */

export function updateSceneInProject(project: Project, sceneId: string, patch: ScenePatch): Project {
  const current = project.scenes.find((scene) => scene.id === sceneId);
  if (!current) return project;

  let next = project;

  if (
    typeof patch.reelId === "string" &&
    patch.reelId !== current.reelId &&
    next.reels.some((reel) => reel.id === patch.reelId)
  ) {
    next = reorderSceneInProject(next, sceneId, patch.reelId, null);
  }

  const nextDay = "shootDay" in patch ? clampDay(patch.shootDay ?? null) : current.shootDay;
  if ("shootDay" in patch && nextDay !== current.shootDay) {
    next = scheduleSceneInProject(next, sceneId, nextDay, null);
  }

  const safe: ScenePatch = { ...patch };
  if (typeof safe.reelId === "string" && !next.reels.some((reel) => reel.id === safe.reelId)) {
    delete safe.reelId;
  }
  if ("shootDay" in safe) safe.shootDay = nextDay;
  if (typeof safe.title === "string") safe.title = safe.title.trim() || "Untitled scene";
  if (typeof safe.durationSec === "number") {
    safe.durationSec = Math.min(600, Math.max(1, Math.round(safe.durationSec)));
  }
  if (Array.isArray(safe.props)) safe.props = cleanProps(safe.props);
  if (typeof safe.location === "string") safe.location = safe.location.trim();

  return {
    ...next,
    scenes: next.scenes.map((scene) => (scene.id === sceneId ? { ...scene, ...safe } : scene)),
  };
}

export function addSceneToProject(project: Project, draft: SceneDraft): Project {
  const reel = project.reels.find((item) => item.id === draft.reelId) ?? project.reels[0];
  if (!reel) return project;

  const order =
    project.scenes
      .filter((scene) => scene.reelId === reel.id)
      .reduce((highest, scene) => Math.max(highest, scene.order), -1) + 1;

  const day = clampDay(draft.shootDay);
  const scene: Scene = {
    ...draft,
    id: uid("s"),
    reelId: reel.id,
    title: draft.title.trim() || "Untitled scene",
    durationSec: Math.min(600, Math.max(1, Math.round(draft.durationSec || 5))),
    props: cleanProps(draft.props),
    shootDay: day,
    order,
    shootOrder: 0,
  };

  let next: Project = { ...project, scenes: [...project.scenes, scene] };
  if (day !== null) next = scheduleSceneInProject(next, scene.id, day, null);
  return next;
}

export function deleteSceneFromProject(project: Project, sceneId: string): Project {
  const scene = project.scenes.find((item) => item.id === sceneId);
  if (!scene) return project;

  let scenes = project.scenes.filter((item) => item.id !== sceneId);
  scenes = reindexReel(scenes, scene.reelId);
  if (scene.shootDay !== null) scenes = reindexDay(scenes, scene.shootDay);
  return { ...project, scenes };
}

export function duplicateSceneInProject(project: Project, sceneId: string): Project {
  const original = project.scenes.find((scene) => scene.id === sceneId);
  if (!original) return project;

  const copy: Scene = {
    ...original,
    id: uid("s"),
    title: `${original.title} (copy)`,
    props: [...original.props],
    order: original.order + 0.5,
    shootDay: null,
    shootOrder: 0,
  };

  const scenes = reindexReel([...project.scenes, copy], copy.reelId);
  return { ...project, scenes };
}

export function setSceneStatusInProject(
  project: Project,
  sceneId: string,
  status: SceneStatus,
): Project {
  return {
    ...project,
    scenes: project.scenes.map((scene) => (scene.id === sceneId ? { ...scene, status } : scene)),
  };
}

/* ------------------------------------------------------------------ */
/* Reels & batching                                                    */
/* ------------------------------------------------------------------ */

export function addReelToProject(project: Project, reel: Reel): Project {
  return { ...project, reels: [...project.reels, reel] };
}

/** Applies a reels edit while keeping every scene attached to a real reel. */
export function setProjectReelsInProject(project: Project, reels: Reel[]): Project {
  const seen = new Set<string>();
  const clean: Reel[] = [];

  reels.forEach((reel, index) => {
    let id = reel.id || uid("r");
    while (seen.has(id)) id = uid("r");
    seen.add(id);
    clean.push({ id, title: reel.title.trim() || `Reel ${index + 1}` });
  });

  if (clean.length === 0) return project;

  const validIds = new Set(clean.map((reel) => reel.id));
  const fallbackId = clean[0].id;
  let scenes = project.scenes.map((scene) =>
    validIds.has(scene.reelId) ? scene : { ...scene, reelId: fallbackId },
  );
  for (const reel of clean) scenes = reindexReel(scenes, reel.id);

  return { ...project, reels: clean, scenes };
}

export interface BatchResult {
  project: Project;
  beforeMinutes: number;
  afterMinutes: number;
  savedMinutes: number;
}

/**
 * Reorders each day so identical setups sit together. Nothing is scheduled
 * or unscheduled, and scenes are not moved between days.
 */
export function autoBatchProject(project: Project): BatchResult {
  const orderUpdates = new Map<string, number>();
  let beforeMinutes = 0;
  let afterMinutes = 0;

  for (let day = 0; day < 7; day += 1) {
    const list = orderedDayScenes(project.scenes, day);
    if (list.length === 0) continue;

    beforeMinutes += estimateSetupMinutes(list);
    const batched = batchDayScenes(list);
    afterMinutes += estimateSetupMinutes(batched);
    batched.forEach((scene, index) => orderUpdates.set(scene.id, index));
  }

  if (orderUpdates.size === 0) {
    return { project, beforeMinutes, afterMinutes, savedMinutes: 0 };
  }

  const scenes = project.scenes.map((scene) => {
    const shootOrder = orderUpdates.get(scene.id);
    return shootOrder === undefined ? scene : { ...scene, shootOrder };
  });

  return {
    project: { ...project, scenes },
    beforeMinutes,
    afterMinutes,
    savedMinutes: Math.max(0, beforeMinutes - afterMinutes),
  };
}
