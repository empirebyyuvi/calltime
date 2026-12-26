import { useEffect, useState } from "react";
import { CallSheetView } from "./components/CallSheetView";
import { DataDialog } from "./components/DataDialog";
import { KanbanView } from "./components/KanbanView";
import { ProjectDialog } from "./components/ProjectDialog";
import { ProjectHeader } from "./components/ProjectHeader";
import { PublishView } from "./components/PublishView";
import { SceneEditor, type SceneEditorDefaults } from "./components/SceneEditor";
import { SceneToolbar } from "./components/SceneToolbar";
import { Sidebar } from "./components/Sidebar";
import { StoryboardView } from "./components/StoryboardView";
import { TopBar } from "./components/TopBar";
import {
  ConfirmDialog,
  ToastBanner,
  type ToastTone,
} from "./components/ui";
import { ViewTabs } from "./components/ViewTabs";
import { WeekView } from "./components/WeekView";
import { formatMinutes, mondayISO, toISODate, todayDayIndex } from "./lib/dates";
import type { NewProjectInput } from "./lib/factories";
import {
  buildCallSheetCsv,
  callSheetCsvFilename,
  downloadFile,
  fileSlug,
  parseImport,
  projectExportBundle,
  workspaceExportBundle,
} from "./lib/io";
import { filterScenes, scheduledCount } from "./lib/metrics";
import { useWorkspace } from "./state/useWorkspace";
import {
  EMPTY_FILTERS,
  STATUS_LABEL,
  hasActiveFilters,
  type Filters,
  type Project,
  type ProjectMetaPatch,
  type Scene,
  type SceneDraft,
  type SceneStatus,
  type ViewId,
} from "./types";

interface EditorState {
  sceneId?: string;
  defaults?: SceneEditorDefaults;
}

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  onConfirm: () => void;
}

/** Which call-sheet day makes sense when a production is first opened. */
function defaultCallDay(project: Project): number {
  const today = todayDayIndex();
  const hasScenesOn = (day: number) => project.scenes.some((scene) => scene.shootDay === day);

  if (project.weekStart === mondayISO() && hasScenesOn(today)) return today;
  for (let day = 0; day < 7; day += 1) {
    if (hasScenesOn(day)) return day;
  }
  return project.weekStart === mondayISO() ? today : 0;
}

export default function App() {
  const { workspace, activeProject, savedAt, saveError, actions } = useWorkspace();

  const [view, setView] = useState<ViewId>("storyboard");
  const [filters, setFilters] = useState<Filters>({ ...EMPTY_FILTERS });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [projectDialog, setProjectDialog] = useState<
    { mode: "new" } | { mode: "edit"; projectId: string } | null
  >(null);
  const [dataOpen, setDataOpen] = useState(false);
  const [callDay, setCallDay] = useState<number>(() => defaultCallDay(activeProject));
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);

  const showToast = (message: string, tone: ToastTone = "ok") => {
    setToast({ message, tone });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // If an edit removes a reel, drop a filter that pointed at it.
  useEffect(() => {
    setFilters((current) => {
      if (
        current.reelId !== "all" &&
        !activeProject.reels.some((reel) => reel.id === current.reelId)
      ) {
        return { ...current, reelId: "all" };
      }
      return current;
    });
  }, [activeProject.id, activeProject.reels]);

  // One keyboard owner for stacked overlays.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (confirm) {
          setConfirm(null);
        } else if (editor) {
          setEditor(null);
        } else if (projectDialog) {
          setProjectDialog(null);
        } else if (dataOpen) {
          setDataOpen(false);
        } else if (sidebarOpen) {
          setSidebarOpen(false);
        }
        return;
      }

      const isSearchShortcut =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      if (isSearchShortcut) {
        const search = document.getElementById("scene-search");
        if (search instanceof HTMLInputElement) {
          event.preventDefault();
          search.focus();
          search.select();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirm, editor, projectDialog, dataOpen, sidebarOpen]);

  /* ------------------------------------------------------------------ */
  /* Projects                                                            */
  /* ------------------------------------------------------------------ */

  const handleSelectProject = (projectId: string) => {
    if (projectId === activeProject.id) {
      setSidebarOpen(false);
      return;
    }
    const next = workspace.projects.find((project) => project.id === projectId);
    actions.selectProject(projectId);
    setFilters({ ...EMPTY_FILTERS });
    setSidebarOpen(false);
    setEditor(null);
    if (next) setCallDay(defaultCallDay(next));
  };

  const handleNewProject = () => {
    setSidebarOpen(false);
    setProjectDialog({ mode: "new" });
  };

  const handleCreateProject = (input: NewProjectInput) => {
    actions.createProject(input);
    setProjectDialog(null);
    setSidebarOpen(false);
    setFilters({ ...EMPTY_FILTERS });
    setView("storyboard");
    setCallDay(0);
    showToast("Production created. The week is yours.");
  };

  const handleUpdateProject = (projectId: string, patch: ProjectMetaPatch) => {
    actions.updateProjectMeta(projectId, patch);
    setProjectDialog(null);
    showToast("Project settings saved.");
  };

  const handleRequestDeleteProject = (project: Project) => {
    if (workspace.projects.length <= 1) {
      showToast("Keep at least one production in the workspace.", "info");
      return;
    }

    const remaining = workspace.projects.filter((item) => item.id !== project.id);
    const count = project.scenes.length;
    const wasActive = project.id === activeProject.id;

    setConfirm({
      title: `Delete “${project.title}”?`,
      message: `This removes the production, its ${count} scene${count === 1 ? "" : "s"} and its checklist from this browser. Export a backup first if you might want it back.`,
      confirmLabel: "Delete production",
      tone: "danger",
      onConfirm: () => {
        actions.deleteProject(project.id);
        setConfirm(null);
        setProjectDialog(null);
        if (wasActive) {
          setEditor(null);
          setFilters({ ...EMPTY_FILTERS });
          setView("storyboard");
          if (remaining[0]) setCallDay(defaultCallDay(remaining[0]));
        }
        showToast("Production deleted.");
      },
    });
  };

  /* ------------------------------------------------------------------ */
  /* Scenes                                                              */
  /* ------------------------------------------------------------------ */

  const openNewScene = (defaults?: SceneEditorDefaults) => setEditor({ defaults });
  const openEditScene = (scene: Scene) => setEditor({ sceneId: scene.id });

  const handleSaveScene = (draft: SceneDraft, sceneId?: string) => {
    if (sceneId) {
      actions.updateScene(sceneId, draft);
      showToast("Scene updated.");
    } else {
      actions.addScene(draft);
      if (hasActiveFilters(filters)) setFilters({ ...EMPTY_FILTERS });
      showToast("Scene added.");
    }
    setEditor(null);
  };

  const handleRequestDeleteScene = (scene: Scene) => {
    setConfirm({
      title: `Delete “${scene.title}”?`,
      message:
        "This removes the scene from its reel and from any shoot day or call sheet, then renumbers the scenes after it. It can't be undone.",
      confirmLabel: "Delete scene",
      tone: "danger",
      onConfirm: () => {
        actions.deleteScene(scene.id);
        setConfirm(null);
        setEditor(null);
        showToast("Scene deleted.");
      },
    });
  };

  const handleDuplicateScene = (scene: Scene) => {
    actions.duplicateScene(scene.id);
    setEditor(null);
    if (hasActiveFilters(filters)) setFilters({ ...EMPTY_FILTERS });
    showToast("Scene duplicated — the copy is unscheduled and waiting in the tray.");
  };

  const handleMoveStatus = (sceneId: string, status: SceneStatus) => {
    const scene = activeProject.scenes.find((item) => item.id === sceneId);
    actions.moveSceneStatus(sceneId, status);
    if (scene && scene.status !== status) {
      showToast(`“${scene.title}” moved to ${STATUS_LABEL[status]}.`);
    }
  };

  const handleAddReel = () => {
    actions.addReel();
    showToast("New reel added. Rename it in Project settings.");
  };

  const handleAutoBatch = () => {
    const saved = actions.autoBatch();
    if (saved > 0) {
      showToast(
        `Auto-batched. Identical setups now sit together — about ${formatMinutes(saved)} of setup time recovered.`,
      );
    } else {
      showToast("Already well batched — no setup time to recover.", "info");
    }
  };

  const handleClearFilters = () => setFilters({ ...EMPTY_FILTERS });

  /* ------------------------------------------------------------------ */
  /* Call sheets, clipboard, data                                        */
  /* ------------------------------------------------------------------ */

  const handleExportDayCsv = () => {
    const scenes = activeProject.scenes.filter((scene) => scene.shootDay === callDay);
    if (scenes.length === 0) return;
    downloadFile(
      callSheetCsvFilename(activeProject, callDay),
      buildCallSheetCsv(activeProject, callDay),
      "text/csv",
    );
    showToast("Daily call sheet CSV downloaded.");
  };

  const handleExportWeekCsv = () => {
    if (scheduledCount(activeProject.scenes) === 0) {
      showToast("Schedule at least one scene before exporting the week call sheet.", "info");
      return;
    }
    downloadFile(
      callSheetCsvFilename(activeProject, null),
      buildCallSheetCsv(activeProject, null),
      "text/csv",
    );
    showToast("Week call sheet CSV downloaded.");
  };

  const handleCopy = async (text: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        showToast(`${label} copied.`);
        return;
      } catch {
        /* clipboard can be blocked by permissions or an insecure context */
      }
    }

    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "true");
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      textarea.remove();
      if (copied) {
        showToast(`${label} copied.`);
        return;
      }
    } catch {
      /* fall through to the message below */
    }

    showToast("Couldn't copy automatically. Select the text and copy it manually.", "error");
  };

  const handleExportProject = () => {
    downloadFile(
      `${fileSlug(activeProject.title)}-calltime.json`,
      projectExportBundle(activeProject),
      "application/json",
    );
    showToast("Project JSON downloaded.");
  };

  const handleExportWorkspace = () => {
    downloadFile(
      `calltime-workspace-${toISODate(new Date())}.json`,
      workspaceExportBundle(workspace),
      "application/json",
    );
    showToast("Workspace JSON downloaded.");
  };

  const handleImport = (text: string): string | null => {
    try {
      const imported = parseImport(text);
      actions.importProjects(imported);
      setDataOpen(false);
      setProjectDialog(null);
      setEditor(null);
      setFilters({ ...EMPTY_FILTERS });
      setView("storyboard");
      if (imported[0]) setCallDay(defaultCallDay(imported[0]));
      showToast(
        `Imported ${imported.length} production${imported.length === 1 ? "" : "s"}. It's active now.`,
      );
      return null;
    } catch (error) {
      return error instanceof Error
        ? error.message
        : "That import didn't work. Check the JSON and try again.";
    }
  };

  const handleRequestReset = () => {
    setConfirm({
      title: "Reset demo data?",
      message:
        "This replaces every local production with the three original seed shoots. If you have work you want to keep, export the workspace first.",
      confirmLabel: "Reset to demo",
      tone: "danger",
      onConfirm: () => {
        actions.resetDemo();
        setConfirm(null);
        setDataOpen(false);
        setProjectDialog(null);
        setEditor(null);
        setFilters({ ...EMPTY_FILTERS });
        setView("storyboard");
        setCallDay(0);
        setSidebarOpen(false);
        showToast("Demo data restored. Fresh week, fresh slate.");
      },
    });
  };

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  const editorScene = editor?.sceneId
    ? (activeProject.scenes.find((scene) => scene.id === editor.sceneId) ?? null)
    : null;
  const editorKey = editor
    ? `${activeProject.id}:${editor.sceneId ?? "new"}:${editor.defaults?.reelId ?? ""}:${editor.defaults?.shootDay ?? "x"}:${editor.defaults?.status ?? ""}`
    : "";
  const settingsProject =
    projectDialog?.mode === "edit"
      ? (workspace.projects.find((project) => project.id === projectDialog.projectId) ??
        activeProject)
      : undefined;

  const filteredCount = filterScenes(activeProject, filters).length;
  const showSceneTools = view === "storyboard" || view === "board" || view === "week";

  return (
    <div className="app-shell paper-grid min-h-screen bg-paper lg:flex">
      <Sidebar
        projects={workspace.projects}
        activeProjectId={activeProject.id}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSelect={handleSelectProject}
        onNewProject={handleNewProject}
        onOpenData={() => {
          setSidebarOpen(false);
          setDataOpen(true);
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeProject={activeProject}
          savedAt={savedAt}
          saveError={saveError}
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenData={() => setDataOpen(true)}
        />

        <div className="print-root mx-auto w-full max-w-[1640px] flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 xl:px-10">
          <div className="no-print">
            <ProjectHeader
              project={activeProject}
              onOpenSettings={() =>
                setProjectDialog({ mode: "edit", projectId: activeProject.id })
              }
              onAddScene={() => openNewScene()}
            />
          </div>

          <div className="no-print mt-6 space-y-3">
            <ViewTabs active={view} onChange={setView} />
            {showSceneTools ? (
              <SceneToolbar
                filters={filters}
                onChange={setFilters}
                onClear={handleClearFilters}
                reels={activeProject.reels}
                visibleCount={filteredCount}
                totalCount={activeProject.scenes.length}
              />
            ) : null}
          </div>

          <main id="planner-panel" role="tabpanel" aria-label="Planner view" className="mt-6 min-w-0">
            {view === "storyboard" ? (
              <StoryboardView
                project={activeProject}
                filters={filters}
                onEditScene={openEditScene}
                onAddScene={(reelId) => openNewScene(reelId ? { reelId } : undefined)}
                onAddReel={handleAddReel}
                onReorder={actions.reorderScene}
                onClearFilters={handleClearFilters}
              />
            ) : null}

            {view === "board" ? (
              <KanbanView
                project={activeProject}
                filters={filters}
                onEditScene={openEditScene}
                onMoveStatus={handleMoveStatus}
                onAddScene={(status) => openNewScene({ status })}
              />
            ) : null}

            {view === "week" ? (
              <WeekView
                project={activeProject}
                filters={filters}
                onEditScene={openEditScene}
                onAddScene={(day) => openNewScene({ shootDay: day })}
                onSchedule={actions.scheduleScene}
                onAutoBatch={handleAutoBatch}
                onOpenCallSheet={(day) => {
                  setCallDay(day);
                  setView("callsheet");
                  window.scrollTo({ top: 0 });
                }}
              />
            ) : null}

            {view === "callsheet" ? (
              <CallSheetView
                project={activeProject}
                day={callDay}
                onDayChange={setCallDay}
                onPrint={() => window.print()}
                onExportDay={handleExportDayCsv}
                onExportWeek={handleExportWeekCsv}
              />
            ) : null}

            {view === "publish" ? (
              <PublishView
                project={activeProject}
                onToggleChecklist={actions.toggleChecklistItem}
                onAddChecklistItem={actions.addChecklistItem}
                onRemoveChecklistItem={actions.removeChecklistItem}
                onCopy={handleCopy}
              />
            ) : null}
          </main>
        </div>
      </div>

      {editor ? (
        <SceneEditor
          key={editorKey}
          project={activeProject}
          scene={editorScene}
          defaults={editor.defaults}
          onClose={() => setEditor(null)}
          onSave={handleSaveScene}
          onRequestDelete={handleRequestDeleteScene}
          onDuplicate={handleDuplicateScene}
        />
      ) : null}

      {projectDialog ? (
        <ProjectDialog
          mode={projectDialog.mode}
          project={settingsProject}
          canDelete={workspace.projects.length > 1}
          onClose={() => setProjectDialog(null)}
          onCreate={handleCreateProject}
          onUpdate={handleUpdateProject}
          onRequestDelete={handleRequestDeleteProject}
        />
      ) : null}

      {dataOpen ? (
        <DataDialog
          workspace={workspace}
          activeProject={activeProject}
          onClose={() => setDataOpen(false)}
          onExportProject={handleExportProject}
          onExportAll={handleExportWorkspace}
          onImport={handleImport}
          onRequestReset={handleRequestReset}
        />
      ) : null}

      {confirm ? (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          cancelLabel={confirm.cancelLabel}
          tone={confirm.tone}
          onConfirm={confirm.onConfirm}
          onCancel={() => setConfirm(null)}
        />
      ) : null}

      {toast ? (
        <ToastBanner message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />
      ) : null}
    </div>
  );
}
