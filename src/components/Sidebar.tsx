import { ArrowRight, Clapperboard, Database, Plus, X } from "lucide-react";
import { formatClock, formatWeekRange, relativeWeekLabel } from "../lib/dates";
import { statusCounts, totalRuntime } from "../lib/metrics";
import type { Project } from "../types";
import { cn } from "../utils/cn";
import { useBodyLock } from "./ui";

interface SidebarContentProps {
  projects: Project[];
  activeProjectId: string;
  onSelect: (projectId: string) => void;
  onNewProject: () => void;
  onOpenData: () => void;
  onNavigate?: () => void;
  onClose?: () => void;
}

function SidebarContent({
  projects,
  activeProjectId,
  onSelect,
  onNewProject,
  onOpenData,
  onNavigate,
  onClose,
}: SidebarContentProps) {
  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden bg-ink text-cream">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(120% 55% at 0% 0%, rgba(255,90,42,0.2), transparent 62%)",
        }}
      />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-flame text-white shadow-[2px_2px_0_0_rgba(251,248,240,0.2)]">
              <Clapperboard className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-[25px] font-semibold leading-none tracking-[-0.025em] text-cream">
                Calltime
              </p>
              <p className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.22em] text-cream/40">
                Shoot the week
              </p>
            </div>
          </div>
          {onClose ? (
            <button
              type="button"
              aria-label="Close productions menu"
              onClick={onClose}
              className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-cream/50 transition hover:bg-white/10 hover:text-cream"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onNewProject}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-cream/20 bg-cream/[0.04] px-3 py-2.5 text-[12.5px] font-semibold text-cream/85 transition hover:border-acid/50 hover:bg-cream/[0.08] hover:text-acid"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New production
        </button>

        <div className="mb-2 mt-5 flex items-center justify-between px-1">
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-cream/35">
            Productions
          </span>
          <span className="font-mono text-[9px] tabular-nums text-cream/30">{projects.length}</span>
        </div>

        <nav
          aria-label="Productions"
          className="nice-scroll -mr-1 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1"
        >
          {projects.map((project) => {
            const isActive = project.id === activeProjectId;
            const runtime = totalRuntime(project.scenes);
            const counts = statusCounts(project.scenes);
            const sceneCount = project.scenes.length;
            const readyPct = sceneCount > 0 ? (counts.ready / sceneCount) * 100 : 0;

            return (
              <button
                key={project.id}
                type="button"
                aria-current={isActive ? "true" : undefined}
                onClick={() => {
                  onSelect(project.id);
                  onNavigate?.();
                }}
                className={cn(
                  "block w-full rounded-xl border px-3.5 py-3 text-left transition duration-150",
                  isActive
                    ? "border-cream bg-cream text-ink shadow-[3px_3px_0_0_#ff5a2a]"
                    : "border-transparent text-cream/75 hover:border-cream/10 hover:bg-white/[0.05] hover:text-cream",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "truncate font-mono text-[8.5px] uppercase tracking-[0.16em]",
                      isActive ? "text-flame" : "text-cream/40",
                    )}
                  >
                    {relativeWeekLabel(project.weekStart)} · {formatWeekRange(project.weekStart)}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 font-mono text-[9px] tabular-nums",
                      isActive ? "text-ink/45" : "text-cream/35",
                    )}
                  >
                    {formatClock(runtime)}
                  </span>
                </div>
                <p className="mt-1.5 font-display text-[17px] font-semibold leading-[1.1] tracking-[-0.015em]">
                  {project.title}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <div
                    className={cn(
                      "h-1 flex-1 overflow-hidden rounded-full",
                      isActive ? "bg-ink/10" : "bg-cream/10",
                    )}
                  >
                    <div
                      className={cn("h-full rounded-full", isActive ? "bg-flame" : "bg-cream/35")}
                      style={{ width: `${readyPct}%` }}
                    />
                  </div>
                  <span className="shrink-0 font-mono text-[8.5px] uppercase tracking-[0.08em] opacity-55">
                    {sceneCount === 0 ? "No scenes yet" : `${counts.ready}/${sceneCount} ready`}
                  </span>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="mt-4 border-t border-cream/10 pt-4">
          <button
            type="button"
            onClick={onOpenData}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-cream/15 px-3 py-2.5 text-left text-xs font-semibold text-cream/80 transition hover:border-cream/35 hover:bg-white/[0.05]"
          >
            <span className="flex items-center gap-2">
              <Database className="h-4 w-4 text-acid/80" aria-hidden="true" />
              Import / export data
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-cream/30" aria-hidden="true" />
          </button>
          <p className="mt-3 font-mono text-[8.5px] uppercase leading-relaxed tracking-[0.14em] text-cream/30">
            Local-first · no account · no cloud
            <br />
            Open source · MIT
          </p>
        </div>
      </div>
    </div>
  );
}

function MobileSidebar(props: SidebarContentProps & { onClose: () => void }) {
  useBodyLock();
  return (
    <div className="fixed inset-0 z-[60] lg:hidden">
      <div
        className="anim-fade absolute inset-0 bg-ink/60 backdrop-blur-sm"
        aria-hidden="true"
        onClick={props.onClose}
      />
      <div className="anim-slide-left relative h-full w-[86%] max-w-[320px] shadow-[8px_0_0_0_rgba(22,22,15,0.2)]">
        <SidebarContent {...props} />
      </div>
    </div>
  );
}

export interface SidebarProps {
  projects: Project[];
  activeProjectId: string;
  open: boolean;
  onClose: () => void;
  onSelect: (projectId: string) => void;
  onNewProject: () => void;
  onOpenData: () => void;
}

export function Sidebar({
  projects,
  activeProjectId,
  open,
  onClose,
  onSelect,
  onNewProject,
  onOpenData,
}: SidebarProps) {
  return (
    <>
      <aside className="no-print sticky top-0 hidden h-screen w-[272px] shrink-0 lg:block xl:w-[280px]">
        <SidebarContent
          projects={projects}
          activeProjectId={activeProjectId}
          onSelect={onSelect}
          onNewProject={onNewProject}
          onOpenData={onOpenData}
        />
      </aside>

      {open ? (
        <MobileSidebar
          projects={projects}
          activeProjectId={activeProjectId}
          onSelect={onSelect}
          onNewProject={onNewProject}
          onOpenData={onOpenData}
          onNavigate={onClose}
          onClose={onClose}
        />
      ) : null}
    </>
  );
}
