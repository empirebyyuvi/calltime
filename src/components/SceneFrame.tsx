import { SHOT_META, type ShotType } from "../types";
import { cn } from "../utils/cn";
import { ShotIcon } from "./ShotIcon";

export interface SceneFrameData {
  shotType: ShotType;
  title: string;
  durationSec: number;
  onScreenText: string;
}

interface SceneFrameProps {
  scene: SceneFrameData;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * A 9:16 storyboard frame drawn entirely with CSS: gradient per shot type,
 * rule-of-thirds guides, shot icon, duration, and the on-screen text.
 */
export function SceneFrame({ scene, size = "sm", className }: SceneFrameProps) {
  const meta = SHOT_META[scene.shotType];
  const overlay = scene.onScreenText.trim();
  const text = overlay || scene.title.trim() || "Untitled scene";

  const textClass =
    size === "sm"
      ? "text-[7px] leading-[1.22]"
      : size === "md"
        ? "text-[9px] leading-[1.25]"
        : "text-[11px] leading-snug";

  const topClass =
    size === "sm" ? "inset-x-1 top-1 text-[6px]" : size === "md" ? "inset-x-1.5 top-1.5 text-[8px]" : "inset-x-2 top-2 text-[9px]";

  const iconClass = size === "sm" ? "h-2.5 w-2.5" : size === "md" ? "h-3 w-3" : "h-3.5 w-3.5";

  return (
    <div
      className={cn(
        "relative aspect-[9/16] w-full shrink-0 overflow-hidden rounded-[5px] border border-ink/25 text-cream",
        className,
      )}
      style={{ backgroundImage: meta.tint }}
      aria-hidden="true"
    >
      {/* Rule-of-thirds guides */}
      <span className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-white/15" />
      <span className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-white/15" />
      <span className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-white/15" />
      <span className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-white/15" />
      {/* Soft vignette so the overlay text stays readable */}
      <span
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to top, rgba(8,8,6,0.72) 0%, rgba(8,8,6,0.12) 46%, rgba(255,255,255,0.06) 100%)",
        }}
      />
      <div className={cn("absolute flex items-center justify-between gap-1 font-mono", topClass)}>
        <ShotIcon type={scene.shotType} className={cn(iconClass, "shrink-0 drop-shadow")} />
        <span className="rounded-[2px] bg-black/35 px-1 py-px leading-none tracking-tight backdrop-blur-[1px]">
          {scene.durationSec}s
        </span>
      </div>
      <p
        className={cn(
          "absolute inset-x-1.5 bottom-1.5 line-clamp-3 break-words font-semibold uppercase tracking-[0.01em] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]",
          textClass,
          size !== "sm" && "inset-x-2 bottom-2",
          !overlay && "normal-case italic opacity-70",
        )}
      >
        {text}
      </p>
    </div>
  );
}
