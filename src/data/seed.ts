import { addDays, getMonday, toISODate } from "../lib/dates";
import { makeChecklist, nowISO } from "../lib/factories";
import type { Project, Reel, Scene, SceneStatus, ShotType, Workspace } from "../types";

interface SeedScene {
  title: string;
  shot: ShotType;
  sec: number;
  text?: string;
  say?: string;
  loc: string;
  props?: string[];
  status: SceneStatus;
  /** 0 = Monday … 6 = Sunday. Omit for unscheduled. */
  day?: number | null;
  notes?: string;
}

interface SeedReel {
  title: string;
  scenes: SeedScene[];
}

interface SeedProjectInput {
  id: string;
  title: string;
  premise: string;
  /** Week offset from the current week's Monday. */
  weekOffset: number;
  callTime: string;
  targetRuntimeSec: number;
  checked: number[] | "all";
  reels: SeedReel[];
}

function buildSeedProject(input: SeedProjectInput, now: string): Project {
  const dayCounters = [0, 0, 0, 0, 0, 0, 0];
  const reels: Reel[] = [];
  const scenes: Scene[] = [];

  input.reels.forEach((reelSeed, reelIndex) => {
    const reelId = `${input.id}-r${reelIndex + 1}`;
    reels.push({ id: reelId, title: reelSeed.title });

    reelSeed.scenes.forEach((seed, sceneIndex) => {
      const day = seed.day ?? null;
      const shootOrder = day !== null ? dayCounters[day]++ : 0;

      scenes.push({
        id: `${input.id}-s${scenes.length + 1}`,
        reelId,
        title: seed.title,
        shotType: seed.shot,
        durationSec: seed.sec,
        onScreenText: seed.text ?? "",
        dialogue: seed.say ?? "",
        location: seed.loc,
        props: seed.props ?? [],
        status: seed.status,
        order: sceneIndex,
        shootDay: day,
        shootOrder,
        notes: seed.notes ?? "",
      });
    });
  });

  return {
    id: input.id,
    title: input.title,
    premise: input.premise,
    weekStart: toISODate(addDays(getMonday(), input.weekOffset * 7)),
    callTime: input.callTime,
    targetRuntimeSec: input.targetRuntimeSec,
    reels,
    scenes,
    checklist: makeChecklist(input.checked),
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Three original productions:
 *  - "Slow Mornings, Shot Properly" — this week, mid-production, has a batching win.
 *  - "Field Notes: Launch Week"    — next week, early production, mostly ideas.
 *  - "Lisbon, Unhurried"           — last week's finished shoot, every gate green.
 */
export function createSeedWorkspace(): Workspace {
  const now = nowISO();

  const slowMornings = buildSeedProject(
    {
      id: "p-slow",
      title: "Slow Mornings, Shot Properly",
      premise:
        "Three short reels about building a calmer morning without turning it into another performance. Shot at home, mostly before the kettle boils.",
      weekOffset: 0,
      callTime: "08:30",
      targetRuntimeSec: 55,
      checked: [0, 1, 2],
      reels: [
        {
          title: "The 5:40 wake-up",
          scenes: [
            {
              title: "No-alarm wake-up",
              shot: "Talking head",
              sec: 4,
              text: "DAY 3 WITHOUT AN ALARM",
              say: "Day three of no alarm. This is when my body decided to wake up.",
              loc: "Bedroom",
              props: ["Blackout curtain", "Glass of water"],
              status: "ready",
              day: 0,
              notes: "Face the window; let the curtain do the opening reveal.",
            },
            {
              title: "The 5:40 wide",
              shot: "B-roll",
              sec: 6,
              text: "5:40 AM",
              say: "",
              loc: "Bedroom",
              props: ["Bedside lamp"],
              status: "edited",
              day: 0,
              notes: "Locked-off wide from the doorway. No music, just room tone.",
            },
            {
              title: "What actually worked",
              shot: "Talking head",
              sec: 9,
              text: "It was not discipline.",
              say: "It wasn't discipline. I moved my phone out of reach and let morning light do the rest.",
              loc: "Bedroom",
              props: ["Phone"],
              status: "filmed",
              day: 0,
              notes: "Start mid-sentence for the cut. Keep the framing looser than take one.",
            },
          ],
        },
        {
          title: "The six-minute desk reset",
          scenes: [
            {
              title: "Clear the desk",
              shot: "POV",
              sec: 5,
              text: "THE 6-MINUTE RESET",
              say: "",
              loc: "Studio desk",
              props: ["Wool coaster", "Desk lamp", "Notebook"],
              status: "edited",
              day: 1,
              notes: "Handheld, no voice. Move at the speed of the edit.",
            },
            {
              title: "Five things only",
              shot: "Text on screen",
              sec: 4,
              text: "5 things. Then stop.",
              say: "",
              loc: "Studio desk",
              props: ["Notebook", "Pen"],
              status: "scripted",
              day: 1,
              notes: "Overhead desk plate. The five words go on in the edit.",
            },
            {
              title: "Before → after",
              shot: "Before & after",
              sec: 7,
              text: "before → after",
              say: "Six minutes, five things, no fancy trays.",
              loc: "Studio desk",
              props: ["Notebook", "Pen", "Wool coaster", "Desk lamp"],
              status: "idea",
              day: 1,
              notes: "Match frame size and lighting exactly between the two halves.",
            },
          ],
        },
        {
          title: "Phone sleeps in the kitchen",
          scenes: [
            {
              title: "A different bed",
              shot: "Voiceover montage",
              sec: 6,
              text: "My phone sleeps in the kitchen now.",
              say: "My phone sleeps in the kitchen now. It took three nights to stop reaching for it.",
              loc: "Kitchen",
              props: ["Phone", "Charger"],
              status: "scripted",
              day: null,
              notes: "Needs a home. Could be shot with the charging-drawer beat or on its own.",
            },
            {
              title: "Charging drawer",
              shot: "B-roll",
              sec: 5,
              text: "new charging spot",
              say: "",
              loc: "Kitchen",
              props: ["Phone", "Charger", "Drawer label"],
              status: "idea",
              day: 2,
              notes: "Pull back slowly so the drawer label lands on the last beat.",
            },
            {
              title: "The quiet alarm",
              shot: "Text on screen",
              sec: 4,
              text: "Silent, not useless.",
              say: "The screen goes on silent. The alarm still works, just so you know.",
              loc: "Kitchen",
              props: ["Phone"],
              status: "idea",
              day: 2,
              notes: "End on the phone face down. Let the text carry the wink.",
            },
          ],
        },
      ],
    },
    now,
  );

  const fieldNotes = buildSeedProject(
    {
      id: "p-launch",
      title: "Field Notes: Launch Week",
      premise:
        "Three reels for the first week of a small-batch dot-grid notebook: the unboxing, three ways into a spread, and an honest 'is this for you' pitch.",
      weekOffset: 1,
      callTime: "10:00",
      targetRuntimeSec: 60,
      checked: [3],
      reels: [
        {
          title: "The unboxing",
          scenes: [
            {
              title: "Box on the table",
              shot: "B-roll",
              sec: 5,
              text: "3 reels. 1 notebook.",
              say: "",
              loc: "Kitchen table",
              props: ["Kraft mailer", "Twine"],
              status: "filmed",
              day: 0,
              notes: "Open on the mailer before the knife goes in.",
            },
            {
              title: "First look",
              shot: "Talking head",
              sec: 5,
              text: "I made the notebook I couldn't find.",
              say: "I made the notebook I couldn't find. This is the first one out of the box.",
              loc: "Kitchen table",
              props: ["Notebook", "Kraft mailer"],
              status: "filmed",
              day: 0,
              notes: "Soft window light camera-left. Keep the laugh in.",
            },
            {
              title: "Paper flip",
              shot: "Tutorial demo",
              sec: 8,
              text: "160 pages, lies flat.",
              say: "160 pages, lies flat, and the ruling is a soft dot grid.",
              loc: "Porch",
              props: ["Notebook", "Pencil", "Clothes peg"],
              status: "scripted",
              day: 1,
              notes: "Porch, morning shade. Low table; peg the pages for the wind.",
            },
          ],
        },
        {
          title: "First spread, three ways",
          scenes: [
            {
              title: "Ink test",
              shot: "Tutorial demo",
              sec: 9,
              text: "Pen test: 3 pens, wet ink.",
              say: "Fountain pen, gel pen, pencil. No bleed, no ghosting.",
              loc: "Kitchen table",
              props: ["Notebook", "Fountain pen", "Gel pen", "Pencil"],
              status: "idea",
              day: 1,
              notes: "Need a fresh spread and a blotting sheet.",
            },
            {
              title: "Three spreads in five seconds",
              shot: "POV",
              sec: 4,
              text: "3 spreads, 5 seconds",
              say: "",
              loc: "Window nook",
              props: ["Notebook", "Washi tape", "Stickers"],
              status: "idea",
              day: 2,
              notes: "Overhead at 50fps; pick the best three passes in the edit.",
            },
            {
              title: "Plan vs. what happened",
              shot: "Before & after",
              sec: 6,
              text: "Before → after",
              say: "Left page: the plan. Right page: what actually happened.",
              loc: "Studio desk",
              props: ["Notebook", "Stickers"],
              status: "scripted",
              day: 2,
              notes: "Recreate the same desk angle for both halves.",
            },
          ],
        },
        {
          title: "Who it's for (and who it isn't)",
          scenes: [
            {
              title: "Probably not for you if…",
              shot: "Talking head",
              sec: 4,
              text: "Is this notebook for you?",
              say: "Is this notebook for you? Probably not, if you already love your planner.",
              loc: "Porch",
              props: ["Notebook", "Mug"],
              status: "scripted",
              day: 2,
              notes: "Porch, same shade as the paper flip. Keep the mug in frame.",
            },
            {
              title: "Three signs",
              shot: "Text on screen",
              sec: 5,
              text: "3 signs you'll use it",
              say: "",
              loc: "Studio desk",
              props: ["Notebook"],
              status: "idea",
              day: 3,
              notes: "Overhead shot of three spreads; text lands on each tap.",
            },
            {
              title: "Last call",
              shot: "Talking head",
              sec: 7,
              text: "First batch closes Sunday.",
              say: "First batch closes Sunday. No waitlist, no countdown timer.",
              loc: "Porch",
              props: ["Notebook", "Porch chair"],
              status: "idea",
              day: null,
              notes: "Save for Sunday morning; add the link quietly in the caption.",
            },
          ],
        },
      ],
    },
    now,
  );

  const lisbon = buildSeedProject(
    {
      id: "p-lisbon",
      title: "Lisbon, Unhurried",
      premise:
        "A two-reel field diary from a week we deliberately over-planned nothing. Most of it was shot from a window seat or a pastry counter.",
      weekOffset: -1,
      callTime: "09:15",
      targetRuntimeSec: 40,
      checked: "all",
      reels: [
        {
          title: "Tram 28, no map",
          scenes: [
            {
              title: "Tram window, first ride",
              shot: "POV",
              sec: 4,
              text: "28, no map, missed the first tram.",
              say: "",
              loc: "Tram 28",
              props: ["Yellow tram ticket", "Window seat"],
              status: "ready",
              day: 0,
              notes: "Handheld from the window; let the rails do the rhythm.",
            },
            {
              title: "Uphill, slowly",
              shot: "B-roll",
              sec: 6,
              text: "uphill, slowly",
              say: "",
              loc: "Alfama steps",
              props: ["Good shoes"],
              status: "ready",
              day: 0,
              notes: "Film the feet, not the view. Keep the breathing in the audio.",
            },
            {
              title: "The view is not the point",
              shot: "Talking head",
              sec: 7,
              text: "The view is not the point.",
              say: "The view is not the point. The walk up is where the reel actually happens.",
              loc: "Miradouro",
              props: ["Sunglasses", "Water bottle"],
              status: "ready",
              day: 1,
              notes: "Sit on the low wall, loose framing. Re-record audio if the wind wins.",
            },
          ],
        },
        {
          title: "The custard tart test",
          scenes: [
            {
              title: "Order in three words",
              shot: "Text on screen",
              sec: 4,
              text: "3 words: um, dois, please.",
              say: "",
              loc: "Pastelaria",
              props: ["Counter ticket"],
              status: "ready",
              day: 1,
              notes: "Overhead on the ticket; text lands on each beat.",
            },
            {
              title: "Is it worth the queue?",
              shot: "Talking head",
              sec: 5,
              text: "Is it worth the queue?",
              say: "Nine people in line. Is it worth it? Yes, but order two.",
              loc: "Pastelaria",
              props: ["Paper bag", "Espresso cup"],
              status: "ready",
              day: 1,
              notes: "Ask before filming the counter. Keep strangers out of frame.",
            },
            {
              title: "POV: you plan nothing",
              shot: "Voiceover montage",
              sec: 8,
              text: "POV: you plan nothing",
              say: "We planned nothing. We still found the good corner table.",
              loc: "Pastelaria",
              props: ["Paper bag", "Napkin"],
              status: "ready",
              day: 2,
              notes: "Slow pan across the table; cut on the word 'still'.",
            },
            {
              title: "One take, keep the crumbs",
              shot: "Voiceover montage",
              sec: 5,
              text: "One take. Keep the crumbs.",
              say: "One take. Keep the crumbs. That's the whole recipe.",
              loc: "Pastelaria",
              props: ["Paper bag"],
              status: "ready",
              day: 2,
              notes: "One take only. The imperfection is the point.",
            },
          ],
        },
      ],
    },
    now,
  );

  return {
    version: 1,
    activeProjectId: slowMornings.id,
    projects: [slowMornings, fieldNotes, lisbon],
  };
}
