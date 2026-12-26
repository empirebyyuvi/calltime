import {
  CalendarDays,
  ClipboardList,
  Columns3,
  LayoutGrid,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { ViewId } from "../types";
import { cn } from "../utils/cn";

const TABS: { id: ViewId; label: string; icon: LucideIcon }[] = [
  { id: "storyboard", label: "Storyboard", icon: LayoutGrid },
  { id: "board", label: "Status board", icon: Columns3 },
  { id: "week", label: "Shoot week", icon: CalendarDays },
  { id: "callsheet", label: "Call sheet", icon: ClipboardList },
  { id: "publish", label: "Publish", icon: Sparkles },
];

export function ViewTabs({
  active,
  onChange,
}: {
  active: ViewId;
  onChange: (view: ViewId) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Planner views"
      className="nice-scroll flex items-center gap-1.5 overflow-x-auto pb-0.5"
    >
      {TABS.map((tab, index) => {
        const isActive = tab.id === active;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls="planner-panel"
            onClick={() => onChange(tab.id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition duration-150",
              isActive
                ? "bg-ink text-cream shadow-[3px_3px_0_0_#ff5a2a]"
                : "text-ink/55 hover:bg-ink/[0.055] hover:text-ink",
            )}
          >
            <span
              className={cn(
                "font-mono text-[9px] tracking-[0.08em]",
                isActive ? "text-acid" : "text-ink/30",
              )}
              aria-hidden="true"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <Icon className="h-4 w-4" aria-hidden="true" />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export { TABS };
