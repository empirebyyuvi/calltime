import {
  AudioLines,
  Columns2,
  Eye,
  Film,
  Mic,
  MonitorPlay,
  Presentation,
  Type,
  type LucideIcon,
} from "lucide-react";
import type { ShotType } from "../types";

const ICONS: Record<ShotType, LucideIcon> = {
  "Talking head": Mic,
  POV: Eye,
  "B-roll": Film,
  "Tutorial demo": Presentation,
  "Before & after": Columns2,
  "Voiceover montage": AudioLines,
  "Text on screen": Type,
  "Screen capture": MonitorPlay,
};

export function ShotIcon({ type, className }: { type: ShotType; className?: string }) {
  const Icon = ICONS[type] ?? Film;
  return <Icon className={className} aria-hidden="true" strokeWidth={1.8} />;
}
