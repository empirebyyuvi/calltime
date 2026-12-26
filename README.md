# Calltime

**Plan a week of short-form reels like a film shoot.**

Calltime is a local-first storyboard and shoot-week planner for short-form video creators. It treats a week of reels as a production: scenes live on a storyboard, move into a seven-day shooting schedule, get batched by setup, and come out as a printable daily call sheet. The hook is simple — plan the shoot, not just the post.

No accounts. No backend. No API keys, paid services, or tracking. Everything lives in your browser, and the whole project is MIT licensed.

> The repository currently ships as a single-page app with three original seed productions:
> **Slow Mornings, Shot Properly** (this week), **Field Notes: Launch Week** (next week), and
> **Lisbon, Unhurried** (last week's finished shoot).

---

## Why creators and developers would star it

**For creators**

- It turns "I should post something" into a real call sheet: shots, durations, on-screen text, locations, props, status, and a shoot day.
- The **Hook Doctor** tells you why an opening scene is strong or weak using five visible rules instead of a mystery score.
- **Auto-batch** does the boring setup math and shows the minutes it recovers. One click groups identical runs without moving scenes between days.
- Copy-ready **title and caption ideas** come from your own hook, beats, and locations — no prompting, no credits, no cloud.
- Everything is keyboard-editable, exportable as JSON, and portable as a plain CSV call sheet. It works on a plane.

**For developers**

- Small, typed, dependency-light React app: React 19, TypeScript, Vite, Tailwind v4, lucide icons, bundled variable fonts.
- The interesting logic is pure and separated (`lib/metrics.ts`, `lib/sceneOps.ts`, `lib/ideas.ts`, `lib/io.ts`) and easy to unit test, remix, or port.
- No backend to stand up. Clone, `npm install`, `npm run dev`.
- The data model is a tiny JSON document with an explicit sanitiser on import, so a fork can add sync, templates, or a CLI without reverse-engineering a database.
- It is not a landing page or a mock-up: drag/reorder, scoring, batching, call sheets, exports, persistence, and import all work.

If Calltime saves you a shoot day (or gives you a tidy fork to build on), a star on the repository helps other creators find it.

---

## Screenshots

Captured from the production build.

| Storyboard + Hook Doctor | Status board |
| --- | --- |
| ![Storyboard with reel lanes and the Hook Doctor panel](docs/screenshots/01-storyboard.png) | ![Five-column status board](docs/screenshots/08-status-board.png) |

| Shoot week with batch potential | Scene editor drawer |
| --- | --- |
| ![Seven-day shoot board, waiting tray and auto-batch](docs/screenshots/02-shoot-week.png) | ![Scene editor with live storyboard frame](docs/screenshots/09-scene-editor.png) |

| Daily call sheet | Publish desk |
| --- | --- |
| ![Printable daily call sheet](docs/screenshots/03-call-sheet.png) | ![Title and caption ideas, readiness gates, checklist](docs/screenshots/04-publish.png) |

<p>
  <img src="docs/screenshots/05-mobile-storyboard.png" alt="Mobile storyboard view" width="260" />
  <img src="docs/screenshots/06-mobile-week.png" alt="Mobile shoot week with batch controls" width="260" />
  <img src="docs/screenshots/07-mobile-menu.png" alt="Mobile productions menu" width="260" />
</p>

---

## Features

- **Productions with reels and scenes.** Each production is one shoot week and can hold multiple story reels. Every scene has a title, shot type, duration, on-screen text, dialogue / voiceover, location, props, status, shoot day, director's notes, and story order.
- **Storyboard view.** Reels appear as film-strip lanes with a 9:16 CSS-drawn frame for every scene, live runtime, and the reel's current hook score. Drag a card before another card to rewrite story order, or drop on a lane to append. You can also move a scene to a different reel from the editor.
- **Status board (kanban).** Five production columns — Idea → Scripted → Filmed → Edited → Ready. Drag cards between columns; click any card to edit it. Every column shows count and runtime.
- **Shoot week (calendar board).** A waiting tray for unscheduled scenes and seven drop-target days. Drag a scene onto a day, drop before another card to set call-sheet order, or drag it back to the tray to unschedule it. Each card says whether it starts a **new setup** or continues the **same setup**, and each day shows runtime and setup estimate.
- **Auto-batch setups.** Reorders each day so identical setups sit together and reports the setup minutes recovered. It never moves a scene to a different day.
- **Runtime totals everywhere.** Weekly runtime against target, per-reel runtime, per-status runtime, per-day runtime, scheduled runtime, and a call-sheet block estimate.
- **Hook Doctor, transparent.** Scores the opening scene (lowest story order) of each reel out of 100 using five printed rules. The panel shows points earned and a specific note for each rule; it updates live when you edit the scene or reorder the storyboard.
- **Title & caption lab.** Six template-built title options, three caption drafts, and a hashtag starter per reel, generated only from that production's text. Shuffle rotates the templates.
- **Pre-publish checklist.** A per-production checklist (eight defaults) that you can tick, add to, and remove from, plus four live readiness gates calculated from the plan.
- **Search and filter.** Filter scenes by text, reel, status, and shot type. Results are counted and dragging/reordering pauses while filters are on, so hidden scenes can never be shuffled by accident.
- **Import / export.** Export the current production or the full workspace as JSON. Import a single project, an array, a project export, or a workspace export. Export a daily or whole-week call sheet as CSV.
- **Daily call sheet.** A printable, paper-like view for any day of the week: date, call time, wrap estimate, facts, scenes in call-sheet order, consolidated props-to-pull list, and locations in shooting order.
- **Local-first persistence.** Autosaves to `localStorage` after every change, with a saved/unsaved indicator in the top bar.
- **Original seed content.** Three productions written for this repo; none of the text is copied from existing scripts, posts, or lyrics.
- **Responsive shell.** Dark production sidebar on desktop, slide-over menu on mobile, swipeable/collapsible layout, reduced-motion support, and print styles for the call sheet.

---

## The interesting parts, made visible

### Hook score

The first scene of a reel (lowest story order) earns up to 100 points:

| Rule | Max | How points are earned |
| --- | --- | --- |
| Overlay is snackable | 25 | On-screen text of 1–8 words = 25; 9–14 words = 12; 15+ words = 4; none = 0 |
| Opening line is tight | 20 | Spoken/VO line of 1–12 words = 20; 13–20 words = 10; 21+ words = 3; none = 0 |
| Shot interrupts the scroll | 20 | POV, Before & after, or Text on screen = 20; Talking head or B-roll = 12; other shot types = 8 |
| Opening runs 2–6 seconds | 20 | 2–6s = 20; 7–10s = 12; 1s or 11–15s = 6; 16s+ = 0 |
| Opens a curiosity loop | 15 | A question mark, a digit, or a tension word in the overlay/line = 15; otherwise 0 |

Grades: **85–100 Scroll-stopper**, **70–84 Strong open**, **50–69 Needs a sharper bite**, **under 50 Slow start**.

The curiosity vocabulary is deliberately short and visible in the code: *why, how, stop, never, nobody, secret, truth, mistake, actually, wait, until, before, instead, finally, should, wrong, don't, what, hide, hate, regret, missed, without, no* (plus any digit or question mark). The rules are heuristics, not a promise of views.

### Setup math and auto-batch

Calltime treats a **setup** as a shot type at a location. Each shot type has a rig-time estimate:

| Shot type | Rig estimate when it starts a run |
| --- | --- |
| Talking head | 35 min |
| Tutorial demo | 30 min |
| Before & after | 25 min |
| POV | 18 min |
| B-roll | 15 min |
| Screen capture | 12 min |
| Voiceover montage | 10 min |
| Text on screen | 8 min |

- The first setup of a day costs its rig time.
- Changing to a different setup costs the new shot type's rig time; if the location also changes, **+20 min** is added for the move.
- Repeating the exact same setup directly after itself costs nothing extra.
- Returning to a setup later in the day pays its rig time again. That is the waste auto-batch removes.
- **Auto-batch** keeps the first-seen order of locations, then the first-seen order of shot types within each location, on each day independently. It reports `current setup minutes − batched setup minutes`.
- A day's **shoot block** adds `ceil(runtime × 8 / 60)` minutes to the setup estimate, a rough extra-takes allowance.
- A call sheet's **estimated wrap** is `call time + shoot block`.

The active seed shoot has a 35-minute batching win waiting on day one. These numbers are opinionated heuristics, not per-project settings yet (see Roadmap).

### Import and export formats

**JSON export shapes**

```jsonc
// current production
{ "app": "calltime", "kind": "project", "version": 1, "exportedAt": "…", "project": { /* Project */ } }

// whole workspace
{ "app": "calltime", "kind": "workspace", "version": 1, "exportedAt": "…", "activeProjectId": "…", "projects": [ /* Project[] */ ] }
```

**Import** accepts any of: a single project object, an array of projects, a project export, or a workspace export. Projects are sanitised (unknown shot types fall back to B-roll, unknown statuses to Idea, bad dates/call times to safe defaults, duplicate IDs get fresh IDs) and **merged**, never overwritten. Existing productions are kept; if an imported project's ID already exists it receives a new ID and becomes the active production. A readable error is shown for invalid input.

**CSV call sheet columns**

`Shoot day, Date, Call time, Call sheet #, Reel, Scene title, Shot type, Duration (sec), Location, Props, On-screen text, Dialogue / VO, Status, Notes`

The file is UTF-8 with a BOM for spreadsheet apps, uses CRLF, quotes cells containing commas/quotes/newlines, and includes only scheduled scenes (one day or the whole week).

---

## Tech stack

- **React 19** + **TypeScript 5.9** (`strict`, `noUnusedLocals`, `noUnusedParameters`)
- **Vite 7** with `vite-plugin-singlefile` (the production build is one portable `dist/index.html`)
- **Tailwind CSS v4** via `@tailwindcss/vite` (theme tokens in `src/index.css`)
- **lucide-react** for icons
- **Fontsource variable fonts**: Bricolage Grotesque (display), Inter (body), JetBrains Mono (labels). Latin subsets are bundled; no runtime font CDN.
- **localStorage** for persistence
- No router, state library, backend, analytics, API keys, or paid services.

---

## Setup

Requires Node 20 or newer and npm.

```bash
npm install
npm run dev       # start Vite with hot reload
npm run build     # type-compatible production build → dist/index.html (single file)
npm run preview   # serve the built app locally
npx tsc --noEmit  # strict type-check (the build script does not run tsc)
```

Open the URL Vite prints. The first visit seeds three original productions. Nothing else is needed: no `.env`, no API keys, no database.

The built `dist/index.html` inlines JavaScript, CSS, and fonts, so it can be served from any static host or opened from a simple file server. Resetting to demo data lives under **Data → Reset demo data**.

---

## Folder structure

```text
.
├── index.html                     # document shell, metadata, inline favicon
├── package.json
├── vite.config.ts                 # React + Tailwind v4 + single-file build
├── tsconfig.json
├── README.md
├── LICENSE                        # MIT
├── docs
│   └── screenshots                # captures used in this README
└── src
    ├── main.tsx                   # React entry; imports index.css
    ├── index.css                  # Tailwind v4 theme, fonts, motion, print styles
    ├── App.tsx                    # shell, overlays, view routing, cross-feature handlers
    ├── types.ts                   # data model, shot types, statuses, setup constants
    ├── state
    │   └── useWorkspace.ts        # localStorage hydration/autosave + project mutations
    ├── data
    │   └── seed.ts                # three original seed productions, relative to the current week
    ├── lib
    │   ├── dates.ts               # local-date math, formatting, call-time helpers
    │   ├── metrics.ts             # ordering, totals, setup math/batching, filters, hook score
    │   ├── sceneOps.ts            # pure scene CRUD, reorder, scheduling, auto-batch, reels
    │   ├── factories.ts           # uid, default checklist, blank project / starter scenes
    │   ├── ideas.ts               # title/caption/hashtag templates and shuffling
    │   └── io.ts                  # sanitising import parser, JSON bundles, CSV call sheet, download
    ├── utils
    │   └── cn.ts                  # clsx + tailwind-merge helper
    └── components
        ├── Sidebar.tsx            # production list + mobile slide-over
        ├── TopBar.tsx             # breadcrumb, saved indicator, data dialog trigger
        ├── ProjectHeader.tsx      # title, premise, weekly stats
        ├── ViewTabs.tsx           # Storyboard / Status board / Shoot week / Call sheet / Publish
        ├── SceneToolbar.tsx       # search + reel/status/shot filters
        ├── StoryboardView.tsx     # reel lanes, cards, drag reorder
        ├── HookPanel.tsx          # Hook Doctor ring + rule breakdown
        ├── KanbanView.tsx         # five status columns, cross-column drag
        ├── WeekView.tsx           # waiting tray, seven days, setup badges, auto-batch
        ├── CallSheetView.tsx      # day picker + printable call sheet + CSV triggers
        ├── PublishView.tsx        # copy lab, readiness gates, persisted checklist
        ├── SceneEditor.tsx        # add/edit drawer with live storyboard frame
        ├── ProjectDialog.tsx      # new production / project settings + reel manager
        ├── DataDialog.tsx         # export, import (file or paste), reset
        ├── SceneFrame.tsx         # CSS-only 9:16 storyboard frame
        ├── ShotIcon.tsx           # shot type → lucide icon
        └── ui.tsx                 # button, select, modal, drawer, confirm, toast, bars
```

---

## Data model

```ts
type ShotType =
  | "Talking head" | "POV" | "B-roll" | "Tutorial demo"
  | "Before & after" | "Voiceover montage" | "Text on screen" | "Screen capture";

type SceneStatus = "idea" | "scripted" | "filmed" | "edited" | "ready";

interface Scene {
  id: string;
  reelId: string;
  title: string;
  shotType: ShotType;
  durationSec: number;
  onScreenText: string;
  dialogue: string;          // spoken line or voiceover
  location: string;
  props: string[];
  status: SceneStatus;
  order: number;             // story order inside its reel (drives Hook Doctor)
  shootDay: number | null;   // 0 = Monday … 6 = Sunday, null = waiting tray
  shootOrder: number;        // call-sheet order inside its shoot day
  notes: string;
}

interface Reel { id: string; title: string }
interface ChecklistItem { id: string; label: string; done: boolean }

interface Project {
  id: string;
  title: string;
  premise: string;
  weekStart: string;          // ISO yyyy-mm-dd for the Monday of the shoot week
  callTime: string;           // 24h "HH:MM"
  targetRuntimeSec: number;   // weekly target across all reels
  reels: Reel[];
  scenes: Scene[];
  checklist: ChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

interface Workspace {
  version: 1;
  activeProjectId: string;
  projects: Project[];
}

interface Filters {
  query: string;
  status: SceneStatus | "all";
  shotType: ShotType | "all";
  reelId: string | "all";
}
```

**Ordering rules**

- Story order = projects.reels order, then each reel's scenes by `order` ascending. The Hook Doctor scores the first scene of each reel.
- Shoot order = scenes with `shootDay === day`, sorted by `shootOrder` ascending.
- Reordering a storyboard lane rewrites `order` from 0. Scheduling or reordering on the week board rewrites `shootOrder` from 0 for the affected day(s).
- Status changes never touch story or shoot order.
- Settings/import sanitising re-indexes both orders so a hand-edited JSON file cannot create ambiguous ordering.

---

## Local persistence and privacy

- Workspace key: `calltime.workspace.v1` in `localStorage`. Autosave is debounced by 150 ms; the top bar shows "Saving…", "Saved locally", or "Not saved" with the browser storage error.
- On load, the stored document is validated with the same sanitiser used for imports; unreadable data falls back to the seed workspace.
- UI-only state (active view, filters, open dialogs, unsaved editor form) is not persisted. A reload lands on the Storyboard tab.
- No network requests are made by the app (fonts and icons are bundled).
- Clipboard copies use `navigator.clipboard` with a hidden-textarea fallback; some browsers only allow it on HTTPS or after a user gesture.

---

## Using it

1. **Pick or create a production** in the dark sidebar. New productions can start blank or with a three-scene skeleton (opening hook, the turn, payoff + next step).
2. **Fill the storyboard.** Click a lane's `+ Scene` or the header's `Add scene`. The live frame preview updates as you type. Click any card to edit it; drag a card before another to change the opening beat and watch the Hook score react.
3. **Move the shoot forward** on the Status board: drag cards between Idea → Scripted → Filmed → Edited → Ready.
4. **Plan the week.** In Shoot week, drag tray scenes onto days and reorder the call sheet. Press **Auto-batch** to group identical setups. The Batch potential cell shows what is recoverable before you press it.
5. **Get the call sheet.** Open Call sheet, choose a day, then Print, Day CSV, or Week CSV. The print stylesheet hides the app chrome and lays the sheet out for A4 landscape.
6. **Publish.** Pick a reel in the copy lab, copy a title/caption, tick off the checklist, and check the four readiness gates.

Keyboard and pointer notes:

- `⌘K` / `Ctrl K` focuses the scene search when the scene toolbar is visible (Storyboard, Status board, and Shoot week).
- `Esc` closes the topmost overlay (confirmation dialogs first, then editor, settings, data dialog, or mobile menu).
- Scene cards and tray chips are focusable buttons: `Enter` or `Space` opens the editor. Drag-and-drop on the storyboard, week board, and status board uses pointer-driven HTML5 drag events; use the editor's reel, status, and shoot-day selects as keyboard/touch fallbacks. Story-level reordering itself is pointer-only today.

---

## Roadmap

Ideas that fit the current architecture, roughly in order:

- Per-project setup-minute overrides, call-time buffers, and a visible "setup sheet" panel.
- Undo/redo for workspace mutations (the pure `sceneOps` functions are a good fit for a command stack).
- Keyboard-accessible reorder controls in the scene editor and touch-friendly pointer dragging.
- Optional IndexedDB workspace store and multi-tab change notices.
- JSON Schema + `npm run validate` CLI for hand-edited project files.
- A small template library of reel structures (tutorial, before/after, listicle, day-in-the-life) that seeds scenes without forcing content.
- Calendar export (`.ics`) and a compact week agenda view for small screens.
- More CSV presets and an import-from-CSV path for call sheets edited on set.
- Optional sync adapter interface (bring your own backend) while keeping local-only as the default.
- Screenshot/storyboard thumbnail attachment on scenes.
- Bundled unit test runner for `lib/*` (the current pure modules are already isolated and were validated during development with type-checking, a production build, and an out-of-tree jsdom interaction smoke test).

---

## Limitations

- **Single scene = single shoot day.** There is no notion of a scene spanning multiple days or a setup shared across scenes independent of location + shot type. A production has one call time.
- **Heuristic numbers.** Setup minutes and the 8× extra-takes allowance are opinionated constants, not measured data. They are printed in the UI and isolated in `types.ts`/`metrics.ts` so a fork can tune them.
- **No real video or media.** Storyboard frames are CSS-drawn from shot type and on-screen text; there are no uploads, previews, or renders.
- **Copy ideas are templates.** The title/caption lab rotates fixed sentence structures around your own words. There is no language model and no network call; review drafts before posting.
- **Drag-and-drop depends on HTML5 drag events.** It works well with a mouse/trackpad, but native drag is not reliable on most touch screens and story reordering has no keyboard equivalent yet. Other moves can be done from the scene editor.
- **Filters pause dragging.** While any search/filter is active, storyboard/status/week dragging is disabled so hidden scenes cannot be accidentally reordered. The toolbar and each view say so.
- **One local workspace.** Data is per browser profile and origin. Clearing site data removes it. There is no account, cloud backup, or merge by ID; import always adds productions and re-assigns clashing project IDs (with a visible note in the Data dialog). Export before you reset or clear storage.
- **Filters do not affect Call sheet or Publish.** Those views always show the whole scheduled day/production. Search and filters apply to Storyboard, Status board, and Shoot week only.
- **Date handling is local.** Weeks are Monday-first; `weekStart` and CSV dates use the browser's local calendar date. There is no timezone selector. Changing a production's week start does not move scheduled scenes to different weekday indexes.
- **Printed output depends on the browser.** Use A4/Letter landscape and enable background graphics if you want the paper panels and filled badges. Long notes or very long scene titles can push rows across pages.
- **Clipboard and downloads vary by browser policy.** Both work without a backend, but clipboard access may require HTTPS or a direct user gesture; the app shows a toast when a copy succeeds or tells you to copy manually.
- **No bundled automated test suite yet.** The repo was validated during development with strict type-checking, a production build, and an out-of-tree jsdom interaction smoke test (render, drag/drop, auto-batch, import/export, persistence). Adding a committed test suite is on the roadmap.
- **Browser support.** Modern evergreen browsers with ES2020+, CSS `color-mix()` (Tailwind v4 output), and HTML5 drag events. Internet Explorer is not supported.

---

## Contributing

1. Fork and branch from `main`.
2. Keep pure logic in `src/lib` and UI concerns in components.
3. Run `npx tsc --noEmit` and `npm run build` before opening a pull request.
4. If you change import shapes or the CSV columns, update this README and the relevant `lib/io.ts` helpers.
5. Small, focused pull requests with a before/after note are easiest to review.

Bug reports are welcome — especially reproducible ones with the production JSON that caused them (remove anything private first; there is nothing sensitive in a Calltime workspace except your ideas).

---

## License

MIT © Calltime contributors. See [LICENSE](./LICENSE).

> Built with AI assistance via Arena, maintained by empirebyyuvi.
