import { useState, type ChangeEvent } from "react";
import { CircleAlert, Download, RotateCcw, Upload } from "lucide-react";
import type { Project, Workspace } from "../types";
import { cn } from "../utils/cn";
import { Button, Modal, textareaCls } from "./ui";

interface DataDialogProps {
  workspace: Workspace;
  activeProject: Project;
  onClose: () => void;
  onExportProject: () => void;
  onExportAll: () => void;
  /** Returns an error message for display, or null when the import succeeded. */
  onImport: (text: string) => string | null;
  onRequestReset: () => void;
}

/**
 * Import/export hub. Exports current production JSON or the full workspace;
 * imports merge projects (never overwrite) and the dialog shows readable
 * validation errors from the import parser.
 */
export function DataDialog({
  workspace,
  activeProject,
  onClose,
  onExportProject,
  onExportAll,
  onImport,
  onRequestReset,
}: DataDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [busy, setBusy] = useState(false);

  const importFromText = (raw: string) => {
    setError(null);
    const message = onImport(raw);
    if (message) setError(message);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setError(null);
    setBusy(true);
    try {
      const raw = await file.text();
      importFromText(raw);
    } catch {
      setError("Couldn't read that file. Try saving it as JSON and importing again.");
    } finally {
      setBusy(false);
      input.value = "";
    }
  };

  const totalScenes = workspace.projects.reduce(
    (sum, project) => sum + project.scenes.length,
    0,
  );

  return (
    <Modal
      title="Your data, portable"
      eyebrow="Import / export"
      description="Everything lives in this browser. Back up a production, move it to another machine, or paste a JSON export from a collaborator."
      onClose={onClose}
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] leading-relaxed text-ink/40">
            No network calls. No account. No tracking.
          </p>
          <Button variant="outline" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <section aria-label="Export">
          <h3 className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-ink/45">
            Export a backup
          </h3>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col rounded-xl border border-ink/10 bg-white/70 p-4">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-flame">
                Current production
              </p>
              <p className="mt-1.5 line-clamp-2 font-display text-[20px] font-semibold leading-[1.08] tracking-[-0.015em] text-ink">
                {activeProject.title}
              </p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink/45">
                {activeProject.scenes.length} scene{activeProject.scenes.length === 1 ? "" : "s"} ·{" "}
                {activeProject.reels.length} reel{activeProject.reels.length === 1 ? "" : "s"} · one
                project JSON file, checklist included.
              </p>
              <div className="mt-3.5">
                <Button variant="primary" size="sm" onClick={onExportProject}>
                  <Download aria-hidden="true" />
                  Export project JSON
                </Button>
              </div>
            </div>

            <div className="flex min-w-0 flex-col rounded-xl border border-ink/10 bg-white/70 p-4">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-flame">
                Whole workspace
              </p>
              <p className="mt-1.5 font-display text-[20px] font-semibold leading-[1.08] tracking-[-0.015em] text-ink">
                {workspace.projects.length} production{workspace.projects.length === 1 ? "" : "s"}
              </p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink/45">
                {totalScenes} scene{totalScenes === 1 ? "" : "s"} across every week and archive. The
                active production stays selected when you import this file.
              </p>
              <div className="mt-3.5">
                <Button variant="outline" size="sm" onClick={onExportAll}>
                  <Download aria-hidden="true" />
                  Export workspace JSON
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Import">
          <h3 className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-ink/45">
            Import projects
          </h3>
          <div className="mt-2 rounded-xl border border-ink/10 bg-white/70 p-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <div>
                <label htmlFor="ct-import-file" className="sr-only">
                  Choose a JSON file to import
                </label>
                <input
                  id="ct-import-file"
                  type="file"
                  accept=".json,application/json"
                  className="peer sr-only"
                  onChange={handleFileChange}
                  disabled={busy}
                />
                <label
                  htmlFor="ct-import-file"
                  aria-disabled={busy}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-ink/15 bg-cream px-3.5 text-xs font-semibold text-ink transition hover:border-ink/40 hover:bg-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-flame"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {busy ? "Reading file…" : "Choose JSON file"}
                </label>
              </div>
              <p className="min-w-[220px] flex-1 text-[11.5px] leading-relaxed text-ink/45">
                Accepts a single project, an array of projects, a project export, or a full
                workspace export. Imported projects are added; nothing existing is overwritten.
                ID clashes get fresh IDs.
              </p>
            </div>

            <details className="group mt-3 border-t border-ink/10 pt-3">
              <summary className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink/45 transition hover:text-ink">
                Or paste JSON instead
              </summary>
              <div className="mt-2.5">
                <label htmlFor="ct-paste-json" className="sr-only">
                  Paste project or workspace JSON
                </label>
                <textarea
                  id="ct-paste-json"
                  rows={4}
                  value={pasteText}
                  onChange={(event) => {
                    setPasteText(event.target.value);
                    if (error) setError(null);
                  }}
                  spellCheck={false}
                  placeholder="Paste a Calltime export here…"
                  className={cn(textareaCls, "min-h-[104px] font-mono text-[11px] leading-relaxed")}
                />
                <div className="mt-2 flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!pasteText.trim()}
                    onClick={() => importFromText(pasteText)}
                  >
                    <Upload aria-hidden="true" />
                    Import pasted JSON
                  </Button>
                </div>
              </div>
            </details>

            {error ? (
              <p
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-800"
              >
                <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            ) : null}
          </div>
        </section>

        <section
          aria-label="Reset demo data"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200/70 bg-red-50/40 p-4"
        >
          <div className="min-w-0">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-red-800/70">
              Fresh start
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-ink/60">
              Reset replaces every local production with the three original seed shoots. Export
              first if you want to keep your work.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-9 px-3 text-red-700 hover:bg-red-100"
            onClick={onRequestReset}
          >
            <RotateCcw aria-hidden="true" />
            Reset demo data
          </Button>
        </section>
      </div>
    </Modal>
  );
}
