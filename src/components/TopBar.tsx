import { Check, CircleAlert, Database, Menu } from "lucide-react";
import type { Project } from "../types";
import { Button } from "./ui";

export interface TopBarProps {
  activeProject: Project;
  savedAt: Date | null;
  saveError: string | null;
  onOpenSidebar: () => void;
  onOpenData: () => void;
}

export function TopBar({
  activeProject,
  savedAt,
  saveError,
  onOpenSidebar,
  onOpenData,
}: TopBarProps) {
  const savedLabel = saveError ? "Not saved" : savedAt ? "Saved locally" : "Saving…";
  const savedTitle = saveError
    ? saveError
    : savedAt
      ? `Last saved in this browser at ${savedAt.toLocaleTimeString()}`
      : "Saving to this browser";

  return (
    <header className="no-print sticky top-0 z-30 border-b border-ink/10 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1640px] items-center gap-3 px-4 sm:px-6 lg:px-8 xl:px-10">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open productions menu"
          className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/65 transition hover:bg-ink/[0.06] hover:text-ink lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.18em] text-ink/40">
          <span className="hidden text-ink/70 sm:inline">Calltime</span>
          <span className="hidden sm:inline" aria-hidden="true">
            /
          </span>
          <span>Workspace</span>
          <span className="hidden truncate text-ink/35 lg:inline">· {activeProject.reels.length} reel{activeProject.reels.length === 1 ? "" : "s"} · {activeProject.scenes.length} scene{activeProject.scenes.length === 1 ? "" : "s"}</span>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <span
            aria-live="polite"
            title={savedTitle}
            className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-cream/70 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-ink/50"
          >
            {saveError ? (
              <CircleAlert className="h-3.5 w-3.5 text-flame" aria-hidden="true" />
            ) : (
              <Check className="h-3.5 w-3.5 text-lime-600" strokeWidth={2.6} aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{savedLabel}</span>
            <span className="sr-only sm:hidden">{savedLabel}</span>
          </span>

          <Button variant="outline" size="sm" onClick={onOpenData} className="h-9" aria-label="Import or export data">
            <Database aria-hidden="true" />
            Data
          </Button>
        </div>
      </div>
    </header>
  );
}
