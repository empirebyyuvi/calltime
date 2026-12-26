import type { Project, Reel } from "../types";
import { formatClock } from "./dates";
import { orderedReelScenes, totalRuntime } from "./metrics";

export interface CopyIdea {
  angle: string;
  text: string;
}

export interface IdeaSet {
  titles: CopyIdea[];
  captions: CopyIdea[];
  hashtags: string[];
}

function rotate<T>(items: T[], amount: number): T[] {
  if (items.length === 0) return [];
  const shift = ((amount % items.length) + items.length) % items.length;
  return [...items.slice(shift), ...items.slice(0, shift)];
}

function cleanLine(value: string): string {
  return value.replace(/\s+/g, " ").trim().replace(/[.!?…]+$/g, "");
}

function lowerFirst(value: string): string {
  return value ? value.charAt(0).toLowerCase() + value.slice(1) : value;
}

/** Lowercases a normal sentence opener but leaves SHOUTY overlays alone. */
function lowerFirstSmart(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  const letters = trimmed.replace(/[^A-Za-z]/g, "");
  const isShouty = letters.length > 0 && letters === letters.toUpperCase();
  return isShouty ? trimmed : lowerFirst(trimmed);
}

function truncateWords(value: string, maxWords: number, maxChars: number): string {
  const words = value.split(/\s+/).filter(Boolean);
  let result = words.slice(0, maxWords).join(" ");
  if (result.length > maxChars) {
    result = `${result.slice(0, Math.max(0, maxChars - 1)).replace(/[\s,;:.-]+$/g, "")}…`;
  }
  return result;
}

function uniqueClean(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const cleaned = cleanLine(value);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}

function tagSlug(value: string, maxWords = 3): string {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .slice(0, maxWords)
    .join("")
    .slice(0, 28);
}

/**
 * Template-built copy ideas from the project's own words. No model, no
 * network: rotate with `variant` to get a different cut of the suggestions.
 */
export function generateIdeas(project: Project, reel: Reel, variant = 0): IdeaSet {
  const scenes = orderedReelScenes(project.scenes, reel.id);
  const runtimeSec = Math.max(0, totalRuntime(scenes));
  const runtimeLabel = formatClock(runtimeSec);
  const sceneCount = scenes.length;

  const reelTitleClean = cleanLine(reel.title) || "Untitled reel";
  const first = scenes[0];
  const sourceLine = cleanLine(first?.onScreenText || "") || cleanLine(first?.dialogue || "") || reelTitleClean;
  const hookShort = truncateWords(sourceLine, 10, 58) || reelTitleClean;
  const hookLower = lowerFirstSmart(hookShort);
  const titleLower = lowerFirstSmart(reelTitleClean);

  const location =
    cleanLine(first?.location || "") ||
    cleanLine(scenes.find((scene) => scene.location.trim())?.location || "");
  const locationLower = lowerFirstSmart(location);

  const premise = project.premise.replace(/\s+/g, " ").trim();
  const beats = uniqueClean(
    scenes.slice(0, 4).map((scene) => lowerFirstSmart(truncateWords(cleanLine(scene.title), 6, 38))),
  );
  const beatLine = beats.length > 0 ? beats.join(" → ") : "It starts with the first shot.";
  const shotWord = sceneCount === 1 ? "shot" : "shots";

  const titlePool: CopyIdea[] = [
    { angle: "Straight hook", text: hookShort },
    { angle: "Format-led", text: `${reelTitleClean} — the ${runtimeLabel} cut` },
    {
      angle: "POV",
      text: /^pov[\s:]/i.test(hookShort)
        ? `POV: a ${runtimeLabel} cut of ${titleLower}`
        : `POV: ${hookLower}`,
    },
    {
      angle: "Search-friendly",
      text: location
        ? `${reelTitleClean}: a ${runtimeLabel} field guide from ${location}`
        : `${reelTitleClean}: a ${runtimeLabel} breakdown`,
    },
    {
      angle: "Listicle",
      text: sceneCount > 0
        ? `The ${sceneCount} ${shotWord} behind ${titleLower}`
        : `The ${shotWord}s behind ${titleLower}`,
    },
    { angle: "Save-worthy", text: `Save this ${runtimeLabel} reminder: ${hookLower}` },
    { angle: "Question", text: `What changed when I tried ${titleLower}?` },
    {
      angle: "Process note",
      text: sceneCount > 0
        ? `${sceneCount} ${shotWord}. One idea: ${titleLower}.`
        : `One idea, ${runtimeLabel}: ${titleLower}.`,
    },
  ];

  const captionPool: CopyIdea[] = [
    {
      angle: "Story recap",
      text: [
        premise,
        `${hookShort}.`,
        sceneCount > 0 ? `${beatLine}` : "The first shot is still on the storyboard.",
        "Which part should I break down next?",
      ]
        .filter(Boolean)
        .join("\n\n"),
    },
    {
      angle: "Save-worthy",
      text: [
        locationLower
          ? `Save this for your next ${locationLower} day.`
          : "Save this for your next shoot day.",
        `${hookShort}.`,
        `That's the whole idea behind ${reelTitleClean}: small choices, shot on purpose.`,
      ].join("\n\n"),
    },
    {
      angle: "Process note",
      text: [
        sceneCount > 0
          ? `A reel is ${sceneCount} small decisions.`
          : "A reel is a handful of small decisions.",
        premise,
        `Here's the cut we're making for ${titleLower}.`,
      ]
        .filter(Boolean)
        .join("\n\n"),
    },
    {
      angle: "Question CTA",
      text: `Quick one: ${hookLower} — would you keep this shot or cut it?\n\nTell me below, then I'll post the final cut.`,
    },
    {
      angle: "Minimal",
      text: `${hookShort}.\n\nMore on ${titleLower} soon.`,
    },
  ];

  const titles = rotate(titlePool, variant)
    .filter((idea, index, array) => array.findIndex((other) => other.text === idea.text) === index)
    .slice(0, 6);
  const captions = rotate(captionPool, variant)
    .filter((idea, index, array) => array.findIndex((other) => other.text === idea.text) === index)
    .slice(0, 3);

  const tags: string[] = [];
  const addTag = (raw: string) => {
    const tag = `#${raw}`;
    if (raw && !tags.includes(tag) && tags.length < 4) tags.push(tag);
  };
  addTag(tagSlug(reelTitleClean, 3));
  addTag(tagSlug(location, 2));
  addTag("reels");
  addTag("shortformvideo");

  return { titles, captions, hashtags: tags };
}
