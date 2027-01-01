# Maths Suite

A browser-based worksheet generator for NSW maths teachers. It produces
randomised, differentiated question sets for **Stage 1** to **Stage 5** (Years 1–10,
including Stage 5 Path) and **Mathematics Standard** and **Advanced** in Years 11 and 12, and **Extension 1** in Year 11 (the other Stage 6
courses are mapped but have no questions yet, and are greyed out), with answer keys mapped to **NESA** focus
areas and, for Years 7–10, **ACARA v9.0** codes, and exports them as a single vector PDF.

Questions are generated locally from a seeded PRNG — no API or account required.

## Quick Start

```bash
npm ci          # install dependencies (needed for the build, tests and lint)
npm start       # offline build into dist/, served on port 8082
# then open http://localhost:8082/puzzle-suite.html
```

Serve `dist/`, not the repository root. The root `puzzle-suite.html` loads a
`bundle.js` that only exists after a build, so it will not run on its own.

## Build

```bash
bash build.sh
# Writes the deployable site to dist/ (gitignored): bundle.js (esbuild,
# minified), a stamped copy of puzzle-suite.html (SRI hashes + fresh
# bundle.js?v=<hash>), CSS, index.html. Tracked source files are never
# modified, so a local build leaves the working tree clean.

# Offline? Skip the SRI step (dev only — never deploy an unstamped build):
SKIP_SRI=1 bash build.sh
```

`dist/` is a build output and is not committed. `npm start` runs an offline
(`SKIP_SRI=1`) build and serves `dist/`; `npm run serve` serves an existing
`dist/` without rebuilding.

> CI does **not** require a local build before pushing — GitHub Actions runs
> `bash build.sh` automatically on every push to `main` and deploys only the
> `dist/` (HTML, CSS, bundle) to Pages.

## Pages

Each export is one PDF. By default the pages run in this order, and you can
reorder them in the sidebar:

| Page | Description |
|------|-------------|
| **Easy** | Easy-band questions, graded E–D on the NESA scale. |
| **Medium** | Medium-band questions, graded C–B. |
| **Hard** | Hard-band questions: multi-step work moving towards grade A. |
| **Blank** | Optional padding page for double-sided printing. |
| **Answer Key** | Key for all visible questions; optional worked solutions. |

An optional **Formula Sheet** can be placed at the front of the PDF.

Each difficulty band fills its pages. **Compact** (the default) fits as many
questions as each page holds; **Standard** allows at most six per page, leaving
more room to work.

## Curriculum

- **Stage 4** (Years 7–8) and **Stage 5** (Years 9–10).
- **Stage 1** (Years 1–2), **Stage 2** (Years 3–4) and **Stage 3** (Years 5–6)
  have their own topics, mapped to NESA outcomes (`MA1-*`, `MA2-*`, `MA3-*`).
  Notes for their generators are in
  [`docs/stages/`](docs/stages/README.md).
- **Stage 6** (Years 11–12): pick Year 11 or Year 12, then a course (Standard,
  Advanced, Extension 1 and 2, Numeracy, Life Skills). Standard and
  Advanced have questions for every focus area in both years, and Extension 1 in Year 11;
  those of every
  other course are listed greyed out until their questions are built
  ([notes](docs/stages/stage-6.md)).
- **Path** content (the NESA 2022 Stage 5 Path focus areas, for the Stage 6
  pathways) is switched on with *Include Path content*. Stage 4 content can be
  offered inside Stage 5 as review, ticked separately.
- **About 40 topics** with **nearly 300 sub-operations** in total. Each sub-operation is
  tied to a NESA focus area (`MA4-*` for Stage 4, `MA5-*` for Stage 5, including
  the `-P-` Path codes).
- **ACARA v9.0 codes** (`AC9…`) are shown alongside the NESA code. Both code
  systems come from the registry in `core/codeSystems.js`, which is built so
  other states' codes can be added later. Each system can be switched off
  separately for the worksheet or the sidebar.
- Time questions carry no outcome code, because time is Stage 3 content in the
  outcomes.

### Topics

Integers · Decimals · Rounding · Fractions · Percentages · Algebra · Geometry ·
Statistics · Financial maths · Trigonometry · Non-linear relationships ·
Probability · Ratios and rates · Indices · Algebraic indices · Equations ·
Linear relationships · Properties of shapes · Variation and rates of change ·
Length · Area · Volume · Time · Pythagoras' theorem · Data types and displays ·
Networks · Polynomials · Logarithms · Functions

Each topic offers its own selectable sub-operations. For example, Integers
offers order and compare, add, subtract, multiply, divide, BODMAS and directed
numbers in context. Stage 5 adds sub-operations such as expanding, factorising,
solving quadratics and index laws. Under *Path*, they include surds, simultaneous
equations and logarithm laws.

## Difficulty

The three bands map to the NESA Common Grade Scale:

- **Easy** covers grades E to D.
- **Medium** covers grades C to B.
- **Hard** is multi-step work that moves towards grade A. It is not an A-grade
  extension and does not guarantee an A.

Each question page carries a footer that shows the grades covered and a short
profile for each, taken from the NESA A–E general descriptors for the stage.

## Features

- **Stage selector** — Stage 1 to Stage 6, with the *Include Path content* switch for Stage 5 and a year and course picker for Stage 6.
- **Outcome filter** — restrict generation to selected NESA codes. Each
  question can show its outcome chips on the sheet.
- **Diagrams** — shapes, angles, graphs, and statistics and probability displays.
  Each diagram is drawn from one set of primitives, so the preview and the PDF
  match. *Show diagrams* hides them, except where a question needs one to be
  answered.
- **Seeded and reproducible** — the same seed regenerates the same set. Leave
  the seed blank for a fresh one. The export ID can be printed in the footer.
- **Concept and constraint cues** — questions can mark the concept tested and
  the constraint the answer must respect, written as `{{concept:…}}` and
  `{{constraint:…}}` tags. Cues fade with difficulty: Easy shows both, Medium
  shows the constraint only, and Hard shows neither. The answer key never shows
  cues. *Highlight Concepts & Constraints* turns them all off.
- **Formula hints** — hints for 11 formula groups (area and perimeter,
  Pythagoras, circles, simple and compound interest, mean and median, volume,
  surface area, trigonometry, probability and IQR), set per group and per
  difficulty. Off by default. Presets are *All on*, *All off* and *Progressive*
  (Easy and Medium on, Hard off).
- **Duplex printing** — *Blank Page for Duplex* adds a blank page after each set
  (every set, or odd sets only) so two sets never share a sheet. The padding
  page can be left fully empty.
- **Different worksheets** — export several different worksheets on the same topics in
  one PDF. The free tier allows up to 50 in one export (`FREE_LIMITS.BULK_EXPORT_MAX`).
- **Copies of each** (Pro) — print the same worksheet many times in one PDF. The student
  pages repeat and the answers print once, after them. Copies use less of the quota than
  different worksheets: `SAME_COPIES.PER_UNIT` in `payments/config.js`. With several
  worksheets, *Mix the worksheets in turn* prints 1, 2, 3, 1, 2, 3. The last class sizes
  printed stay as buttons beside the field.
- **Print overview** — *Export PDF* first shows the pages that print, how many of each, and
  what the print uses of the weekly and monthly quota. After the export, a message says
  what is left.
- **Answer keys in their own PDF** — for a batch, *Output → Answers → Answer keys →
  Separate PDF* prints the keys in a second file (`<name>-answer-keys.pdf`), one
  key per sheet. Each key is headed with its set number and worksheet ID, and the
  sheets print the same ID, so each key matches its sheet. Part of batch export,
  so it follows the bulk export plan (`FEATURE.BULK_EXPORT`).
- **PDF export** — a single vector PDF via jsPDF. Maths is rendered with KaTeX
  in the preview. Emoji use a canvas fallback.
- **Watermark** — upload a PNG or JPG logo and set its opacity.
- **Fonts** — Inter, Roboto, Lora and Comic Neue, loaded lazily on export.
- **Paper size** — A4 (210 × 297 mm) or US Letter (215.9 × 279.4 mm).
- **Typography controls** — global font scale, per-page scales, title scale and
  column count. Worked solutions can be shown on the answer key.

Settings persist to `localStorage` (key `puzzleSuiteV63`) and restore on reload.
Undo/redo (Ctrl+Z / Ctrl+Y) covers the last 50 changes.

## Testing

```bash
npm test                  # node --test: over 4,600 tests (generators, PDF, layout, curriculum)
npm run lint              # eslint (CI runs with --max-warnings 0)
npm run check:css         # CSS parses; shared design tokens match DESIGN.md
npm run check:contrast    # WCAG contrast in light and dark themes (needs Chromium)
npm run check:regression  # output sweep: 100 random exports (see below)
```

CI runs lint, the test suite and the CSS check before each deployment. The
regression sweep generates random exports across Stage 4, Stage 5, Path and
review modes and checks them for problems such as overlapping or cut-off text.
Known findings are listed in `test/regression/known-failures.json`, and the
sweep fails on any new one. Run it before a change to templates, rendering,
layout, curriculum or the sidebar is considered finished.

## Project Structure

See [`CLAUDE.md`](CLAUDE.md) for the full repository map and architecture notes.
Key entry points:

```
puzzle-suite.html   App shell & settings sidebar
puzzle-suite.css    All styles (CSS @layer: base › layout › components › pages › utils)
main.js             Entry point; wires events; exposes the window API
bundle.js           Minified esbuild output (generated by build.sh; do not edit)

core/               state, storage, history (undo/redo), NESA outcomes, ACARA codes,
                    code systems, cue markup, grade spectrum, density
generators/         mathsQuestionGen.js — seeded question generator; subOps.js;
                    exam/ (exam-style variants)
renderers/          HTML preview (problemSet, keys, diagramPrims, diagramSVG, KaTeX)
pdf/                PDF export pipeline (orchestrator, helpers, drawers)
ui/                 sidebar, dark mode, modal, toast, zoom, page order, access panel
test/               node --test suites, regression sweep
payments/           tier/feature gating + Stripe client
stripe-worker/      Cloudflare Worker (server-side Stripe proxy)
```

## Payments (optional)

Pro features are gated by a tier system (`payments/`). Until Stripe is
configured, the app runs on the free tier. The Stripe integration is served by a
Cloudflare Worker (`stripe-worker/`) so the browser never holds a secret key.
Both are inert until configured — see
[`STRIPE_INTEGRATION.md`](STRIPE_INTEGRATION.md).
