import { useEffect, useMemo, useState } from "react";
import { createSeedWorkspace } from "../data/seed";
import {
  createProjectFromInput,
  newReelTitle,
  uid,
  type NewProjectInput,
} from "../lib/factories";
import { hydrateWorkspace } from "../lib/io";
import {
  addReelToProject,
  addSceneToProject,
  autoBatchProject,
  deleteSceneFromProject,
  duplicateSceneInProject,
  reorderSceneInProject,
  scheduleSceneInProject,
  setProjectReelsInProject,
  setSceneStatusInProject,
  updateSceneInProject,
} from "../lib/sceneOps";
import type {
  Project,
  ProjectMetaPatch,
  SceneDraft,
  ScenePatch,
  SceneStatus,
  Workspace,
} from "../types";

const STORAGE_KEY = "calltime.workspace.v1";

function loadWorkspace(): Workspace {
  if (typeof window === "undefined") return createSeedWorkspace();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedWorkspace();
    const hydrated = hydrateWorkspace(JSON.parse(raw));
    return hydrated ?? createSeedWorkspace();
  } catch {
    return createSeedWorkspace();
  }
}

function mergeProjects(existing: Project[], incoming: Project[]): Project[] {
  const used = new Set(existing.map((project) => project.id));
  const deduped = incoming.map((project) => {
    if (!used.has(project.id)) {
      used.add(project.id);
      return project;
    }
    const id = uid("p");
    used.add(id);
    return { ...project, id };
  });
  return [...existing, ...deduped];
}

/** All workspace state, persistence and project mutations in one hook. */
export function useWorkspace() {
  const [workspace, setWorkspace] = useState<Workspace>(loadWorkspace);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
        setSavedAt(new Date());
        setSaveError(null);
      } catch {
        setSaveError("Browser storage is blocked or full.");
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [workspace]);

  const activeProject = useMemo<Project>(() => {
    const found =
      workspace.projects.find((project) => project.id === workspace.activeProjectId) ??
      workspace.projects[0];
    return found as Project;
  }, [workspace]);

  const activeId = activeProject.id;

  const mutateProject = (projectId: string, mutate: (project: Project) => Project) => {
    setWorkspace((current) => ({
      ...current,
      projects: current.projects.map((project) =>
        project.id === projectId
          ? { ...mutate(project), updatedAt: new Date().toISOString() }
          : project,
      ),
    }));
  };

  const mutateActive = (mutate: (project: Project) => Project) => mutateProject(activeId, mutate);

  /* ---------------------------- Workspace --------------------------- */

  const selectProject = (projectId: string) => {
    setWorkspace((current) => ({ ...current, activeProjectId: projectId }));
  };

  const createProject = (input: NewProjectInput): string => {
    const project = createProjectFromInput(input);
    setWorkspace((current) => ({
      ...current,
      activeProjectId: project.id,
      projects: [project, ...current.projects],
    }));
    return project.id;
  };

  const importProjects = (incoming: Project[]): void => {
    if (incoming.length === 0) return;
    setWorkspace((current) => {
      const projects = mergeProjects(current.projects, incoming);
      const firstImported = projects[current.projects.length];
      return {
        ...current,
        projects,
        activeProjectId: firstImported?.id ?? current.activeProjectId,
      };
    });
  };

  const deleteProject = (projectId: string): void => {
    setWorkspace((current) => {
      if (current.projects.length <= 1) return current;
      const projects = current.projects.filter((project) => project.id !== projectId);
      const activeProjectId =
        current.activeProjectId === projectId ? projects[0].id : current.activeProjectId;
      return { ...current, projects, activeProjectId };
    });
  };

  const resetDemo = (): void => {
    setWorkspace(createSeedWorkspace());
  };

  const updateProjectMeta = (projectId: string, patch: ProjectMetaPatch): void => {
    mutateProject(projectId, (project) => {
      const next: Project = {
        ...project,
        title: patch.title.trim() || project.title,
        premise: patch.premise.trim(),
        weekStart: patch.weekStart,
        callTime: patch.callTime,
        targetRuntimeSec: Math.max(5, Math.round(patch.targetRuntimeSec)),
      };
      return patch.reels ? setProjectReelsInProject(next, patch.reels) : next;
    });
  };

  /* ----------------------------- Reels ------------------------------ */

  const addReel = (): void => {
    mutateActive((project) =>
      addReelToProject(project, { id: uid("r"), title: newReelTitle(project.reels) }),
    );
  };

  /* ----------------------------- Scenes ----------------------------- */

  const addScene = (draft: SceneDraft): void => {
    mutateActive((project) => addSceneToProject(project, draft));
  };

  const updateScene = (sceneId: string, patch: ScenePatch): void => {
    mutateActive((project) => updateSceneInProject(project, sceneId, patch));
  };

  const deleteScene = (sceneId: string): void => {
    mutateActive((project) => deleteSceneFromProject(project, sceneId));
  };

  const duplicateScene = (sceneId: string): void => {
    mutateActive((project) => duplicateSceneInProject(project, sceneId));
  };

  const moveSceneStatus = (sceneId: string, status: SceneStatus): void => {
    mutateActive((project) => setSceneStatusInProject(project, sceneId, status));
  };

  const reorderScene = (
    sceneId: string,
    targetReelId: string,
    beforeSceneId: string | null,
  ): void => {
    mutateActive((project) => reorderSceneInProject(project, sceneId, targetReelId, beforeSceneId));
  };

  const scheduleScene = (
    sceneId: string,
    day: number | null,
    beforeSceneId: string | null,
  ): void => {
    mutateActive((project) => scheduleSceneInProject(project, sceneId, day, beforeSceneId));
  };

  /** Returns the number of setup minutes recovered by the batch. */
  const autoBatch = (): number => {
    // Compute from the current render so the caller gets the saving now;
    // the state update below is applied asynchronously by React.
    const preview = autoBatchProject(activeProject);
    if (preview.project === activeProject) return 0;
    mutateActive((project) => autoBatchProject(project).project);
    return preview.savedMinutes;
  };

  /* --------------------------- Checklist ---------------------------- */

  const toggleChecklistItem = (itemId: string): void => {
    mutateActive((project) => ({
      ...project,
      checklist: project.checklist.map((item) =>
        item.id === itemId ? { ...item, done: !item.done } : item,
      ),
    }));
  };

  const addChecklistItem = (label: string): void => {
    const trimmed = label.trim();
    if (!trimmed) return;
    mutateActive((project) => ({
      ...project,
      checklist: [
        ...project.checklist,
        { id: uid("chk"), label: trimmed.slice(0, 160), done: false },
      ],
    }));
  };

  const removeChecklistItem = (itemId: string): void => {
    mutateActive((project) => ({
      ...project,
      checklist: project.checklist.filter((item) => item.id !== itemId),
    }));
  };

  return {
    workspace,
    activeProject,
    savedAt,
    saveError,
    actions: {
      selectProject,
      createProject,
      importProjects,
      deleteProject,
      resetDemo,
      updateProjectMeta,
      addReel,
      addScene,
      updateScene,
      deleteScene,
      duplicateScene,
      moveSceneStatus,
      reorderScene,
      scheduleScene,
      autoBatch,
      toggleChecklistItem,
      addChecklistItem,
      removeChecklistItem,
    },
  };
}
