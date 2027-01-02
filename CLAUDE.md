# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Run
```bash
bash build.sh                  # esbuild bundle + SRI stamp + cache-bust stamp → dist/
SKIP_SRI=1 bash build.sh       # offline build (skips SRI stamping — dev only)
npm run start                  # SKIP_SRI build, then serve dist/ on :8082
npm run serve                  # serve an existing dist/ without rebuilding
# open http://localhost:8082/puzzle-suite.html
npm test                       # node --test — generator correctness harness (test/*.mjs)
npm run lint                   # eslint (CI runs with --max-warnings 0)
npm run check:css              # esbuild parses puzzle-suite.css + shared tokens match DESIGN.md
npm run check:contrast         # SKIP_SRI build, then light+dark WCAG check in Chromium
npm run check:ui               # SKIP_SRI build, then sidebar behaviour in Chromium (phone, tablet, desktop); runs in CI
npm run check:regression       # PDF/HTML output sweep (99 random exports); known failures in test/regression/known-failures.json
npm run snapshot:update        # re-record test/fixtures/generator-snapshot.json after an intended output change
node tools/ui-shots.mjs        # after a SKIP_SRI build: PNGs of the sidebar and Plan and usage dialog (desktop, tablet) in ui-shots/; CI uploads them as the "ui-screenshots" artifact
```
After any JS change just rerun `bash build.sh`. It writes the whole deployable
site to **`dist/`** (gitignored): `bundle.js`, a *copy* of `puzzle-suite.html`
with SRI hashes (`tools/stamp-sri.mjs`, needs network) and a fresh
`<script src="bundle.js?v=…">` content-hash stamped in, plus the CSS,
`index.html` and `.nojekyll`. The tracked source `puzzle-suite.html` is never
modified, so a local build leaves the working tree clean (nothing stamped to
commit by accident). `dist/` and `bundle.js` are **not committed** — build after
cloning and serve `dist/` (not the repo root: the root HTML carries a stale `?v=`
and no SRI).

> CI does **not** require a local build before pushing — GitHub Actions runs `bash build.sh` automatically on every push to `main`.

## Tech Stack
- **No framework** — vanilla JS ES modules, bundled by esbuild
- **jsPDF** — PDF generation
- **KaTeX** — Math rendering (HTML preview + PDF)
- **Font Awesome** — Icons
- **Google Fonts** — Inter, Roboto, Lora, Comic Neue (loaded lazily on PDF export)
- **localStorage key**: `puzzleSuiteV63` (migration chain V63→V62→V61 in `core/storage.js`)

## Repository Structure

```
maths-suite/
├── main.js                    # Entry point, orchestration, window API (~1470 lines)
├── puzzle-suite.html          # App shell, UI markup
├── puzzle-suite.css           # All styles, cascade layer architecture (~3950 lines / ~90 KB)
├── index.html                 # Redirect from / → puzzle-suite.html (GitHub Pages root)
├── bundle.js                  # esbuild output (gitignored — run build.sh to create)
├── build.sh                   # build: esbuild → SRI stamp → cache-bust stamp
├── package.json               # version 1.0.0, devDeps: esbuild, eslint, globals
│
├── tools/
│   └── stamp-sri.mjs          # Build step: stamps SRI hashes into HTML + bundle
│
├── core/
│   ├── state.js               # Single source of truth for all app state (~366 lines)
│   ├── storage.js             # localStorage persistence (debounced saveState)
│   ├── history.js             # Undo/redo DOM wiring (max 50 snapshots, Ctrl+Z/Y)
│   ├── historyCore.js         # DOM-free snapshot/restore/stack logic (unit-tested)
│   ├── ink.js                 # ink(): print-safe text shade of an accent (>= 4.5:1 on white)
│   ├── functions.js           # Functions as data: values, gradients, zeroes, asymptotes, areas (Stage 6 graphs and keys)
│   ├── distributions.js       # Discrete, binomial, normal and density distributions; least-squares line
│   ├── networks.js            # Networks as data: shortest path, spanning tree, flows and cuts, critical path, tables
│   ├── surveys.js             # Radial and offset surveys, places on the Earth, towers sighted from the ground
│   ├── vectors.js             # Vectors ('a + 2b'), lines in space, complex numbers and conditions on z
│   ├── figures.js             # Corners of triangles, prisms, pyramids and round solids from their measurements
│   ├── choices.js             # fourChoices(): a right drawing and three slips, shuffled under A to D
│   ├── worked.js              # Worked-answers copy: worked steps → rows for the working lines
│   ├── stages.js              # The stage table: Stage 1–6 ids, years, Path, review stage and courses (every stage check reads it)
│   ├── senior.js              # Stage 6 courses: year, subject family, areas of study (the sidebar headings)
│   ├── outcomes.js            # NESA outcome codes & mappings per stage (Stage 4 & 5 here; Stages 1–3 in outcomesPrimary.js, 6 in outcomesSenior.js)
│   ├── outcomesPrimary.js     # NESA Stage 1, 2 & 3 outcomes (spread into STAGE_OUTCOMES)
│   ├── outcomesSenior.js      # NESA Stage 6 outcomes, all courses
│   ├── focusAreas.js          # Stage 1–3 focus areas: built ones name their topic, the rest show greyed out
│   ├── focusAreasSenior.js    # Stage 6 focus areas, each naming its courses (notes: docs/stages/stage-6.md)
│   ├── presets.js             # Curriculum presets: focus-area codes → sub-op selections (Pro, see "Curriculum presets")
│   ├── selection.js           # What the selection puts on a sheet: topics, skills, stage (preview, title and PDF)
│   ├── savedSetups.js         # A teacher's named setups in localStorage (validated; not gated)
│   └── watermark.js           # The watermark picture: redrawn for the PDF, and its size on the page
│
├── renderers/                 # HTML preview generators (write directly to DOM)
│   ├── problemSet.js          # Maths question grid (difficulty bands, outcome chips)
│   ├── katexRender.js         # KaTeX math rendering on .katex-target elements
│   ├── htmlUtils.js           # esc() HTML escaping utility
│   ├── questionLayout.js      # Pure: MCQ 2×2 grid detection, answer comma-list split, long-answer test
│   ├── diagramPrims.js        # Every diagram type as shared drawing primitives (BUILDERS table)
│   ├── diagramKit.js          # What the builders share: polygons, right-angle marks, label placement
│   ├── diagramGrid.js         # Axis steps, clipping, grid lines cut by labels
│   ├── diagramMarks.js        # Arrows, hatching, putLabel()
│   ├── diagramPlane.js        # Stage 6 graphs of functions and slope fields
│   ├── diagramStats.js        # Normal curve, densities, probability columns, trees of 3+ stages
│   ├── diagramNetwork.js      # Weighted networks, activity networks, Gantt charts
│   ├── diagramSurvey.js       # Surveys, floor plans, globe, tower from two points
│   ├── diagramMechanics.js    # Forces, solids of revolution
│   ├── diagramVectors.js      # Vectors, 3D axes, complex plane, unit circle
│   ├── diagramGeometry.js     # Any flat figure from measured points: arcs, shaded regions, bearings, dimension lines
│   ├── diagramSolids.js       # Solids with lettered corners; cylinders, cones and hemispheres joined end to end
│   ├── diagramChoices.js      # Four drawings lettered A to D, for a question whose answers are pictures
│   ├── diagramCheck.js        # diagramProblems(): a diagram that contradicts itself
│   ├── diagramNets.js         # Nets of solids (type 'net')
│   ├── diagramCompound.js     # Compound shapes for perimeter and area (type 'compound')
│   ├── diagramSections.js     # Solids drawn from a cross-section: prisms, pipes, steps, bored boxes, tanks (type 'solid')
│   ├── diagramCubes.js        # Stacks of cubes and their front, side and top views (type 'cubes')
│   ├── diagramCharts.js       # Sector graphs, divided bars, column and line graphs
│   ├── diagramAlgebra.js      # Area models, balances, function machines and addition pyramids
│   ├── diagramPattern.js      # Growing patterns: matchsticks, tiles, tables and seats (type 'pattern')
│   ├── diagramFactors.js      # Factor trees, Venn diagrams of numbers and rows of equal blocks
│   ├── diagramAngles.js       # Angles side by side that make a right angle, a line or a full turn (type 'angle-parts')
│   ├── diagramSVG.js          # renderDiagramSVG(): primitives → inline SVG for the preview
│   └── keys.js                # Answer key page renderer
│
├── pdf/                       # PDF export pipeline
│   ├── pdfExport.js           # Orchestrator: creates doc, loops sets/pages (~1657 lines)
│   ├── pdfHelpers.js          # Shared drawing utilities, emoji canvas fallback (~413 lines)
│   ├── pdfFonts.js            # Lazy font loader from CDN (~94 lines)
│   ├── pdfDrawFormulas.js     # Formula sheet page drawing (~270 lines)
│   ├── pdfIcons.js            # Seedling / bolt / fire difficulty icons as vector paths
│   └── pdfPrims.js            # Draws the shared diagram primitives (renderers/diagramPrims.js) in jsPDF
│
├── ui/
│   ├── sidebar.js             # Resizable sidebar (300–650 px), tab switching
│   ├── darkMode.js            # Sets data-theme="dark" on body
│   ├── modal.js               # Generic modal overlay
│   ├── toast.js               # showToast(msg, type) — transient notifications
│   ├── zoom.js                # Preview zoom 0.5x–2x
│   ├── pageOrder.js           # Sortable page ordering via drag handles
│   ├── accessPanel.js         # Admin feature-flag override panel (modal)
│   ├── printOverview.js       # Print overview <dialog>: the pages that print, how many, and what they use of the quota
│   ├── overviewPages.js       # Its little pages: copies of the preview pages, the worked answers and the formula sheet
│   ├── classSizes.js          # The class sizes printed before, as buttons beside Copies of each (core/classSizes.js)
│   ├── planDashboard.js       # Plan pill (brand band), usage meter (above Export PDF), Plan and usage <dialog>
│   ├── presetsPanel.js        # Curriculum presets card in the Editor tab (picker, detail line, saved setups)
│   └── dropZone.js            # Drag-and-drop .json config import
│
├── generators/
│   ├── mathsQuestionGen.js    # generateMathsQuestions() dispatcher (~230 lines); topic code lives in topics/
│   ├── genUtils.js            # Shared helpers: Mulberry32 PRNG, ri/rc/rcFresh, gcd/fracStr, verb pools, mcq()
│   ├── subOps.js              # SUB_OPS table (keys, labels, groups, stage gating, outcomes)
│   ├── repeatKey.js           # mathsKey()/answerIdentity(): no repeated maths on a page
│   ├── engine/
│   │   ├── postprocess.js     # finishQuestion(): rounding note, formula hint, tidyMath, endPunct, articles, constraint tags, dp, answer units
│   │   └── variety.js         # questionFamily(), clueShape(), createVarietyGuard(): no repeated template on a page or set
│   ├── shared/                # helpers used by more than one topic (imported by topics/)
│   │   ├── opPicker.js        # _filterTypes/_pickType: the older sub-op → internal type pick
│   │   ├── retry.js           # RETRY + retry(attempt, limit): the one way a generator redraws
│   │   ├── number.js          # scaledDecimal, _nearTie, _unitFor, scenesFor (everyday scenes that suit a size)
│   │   ├── answers.js         # number, word, percent, degrees, fraction, mixed, ratio: { answer, answerDisplay }
│   │   ├── graphs.js          # A survey or column data, and its sector, divided bar or column graph
│   │   ├── surds.js           # _surd, _surdStr
│   │   ├── algebra.js         # ALGEBRA_VARS, SUBST_PAIRS, _solveVerbsFor, _linEqStr, _algTerm, _algExpr
│   │   ├── measurement.js     # _geoUnit, EASY_TRIPLES
│   │   └── compoundShapes.js  # Builders for 'compound' diagrams: L, T, U, gable, semicircle ends, rings, cut-outs
│   ├── topics/                # one file per topic; exports only its genXxx()
│   │   ├── index.js           # TOPICS registry: name → { category, generate }, in ALL_SUBTOPICS order
│   │   ├── number/            # integers, decimals, rounding, fractions, percentages, ratiosRates
│   │   ├── algebra/           # algebra, indices, algebraicIndices, equations, linear, nonLinear (+ quadratics.js, pairs.js and inequalities.js, used by algebra and equations; patterns.js and models.js, used by linear; factors.js, and powers.js, used by indices)
│   │   ├── statistics/        # statistics (+ averages.js, spread.js, bivariate.js and scatter.js, used only by it), dataViz, probability
│   │   ├── finance/           # financial (Financial Maths, Stage 4 and Stage 5)
│   │   ├── path/              # variation, networks, polynomials, logarithms, functions (Stage 5 Path only)
│   │   └── measurement/       # geometryEngine (genGeometry: Geometry, Area, Properties), length, area, volume, capacity (used only by volume), time, pythagoras, trigonometry, properties
│   └── exam/                  # Exam-style variants modelled on the school's Year 7/8 papers
│       ├── index.js           # Merges EXAM_OPS; EXAM_SHARE (0.4) for extra variants
│       └── number.js / algebra.js / measurement.js / … (one module per area,
│           e.g. nonlinear.js, geometry.js, surface.js, nets.js, compound.js, views.js, displays.js, journeys.js, ratioPictures.js, fractionPictures.js, percentPictures.js, chancePictures.js, averagePictures.js, spreadPictures.js, trendPictures.js, algebraPictures.js, productPictures.js, equationPictures.js, quadraticPictures.js, pairPictures.js, inequalityPictures.js, patternPictures.js, linePictures.js, factorPictures.js, inquiry.js, thin.js, stage5extra.js)
│
├── import-export/
│   └── exportConfig.js        # downloadConfig() — saves state as .json
│
├── payments/
│   ├── access.js              # hasFeature(), tier API, feature override management
│   ├── config.js              # TIER, FEATURE flags, TIER_FEATURES, GROUPS, FREE_LIMITS, STRIPE_CONFIG
│   ├── session.js             # Session/auth stub (get/set/clearSession)
│   ├── signin.js              # Sign in by email link, Google or Microsoft: requestEmailLink, providerSignInUrl, handleSignInReturn, signOut
│   ├── stripe.js              # Client-side Stripe flow: initiateCheckout, handleCheckoutReturn, refreshSession
│   └── usage.js               # Pure: usageView() for the meter and dialog, Sydney week/month windows, in-browser tally
│
├── stripe-worker/             # Cloudflare Worker — server-side Stripe proxy (deployed via wrangler)
│   ├── index.js               # Routes: /api/checkout, /api/verify, /api/me, /api/portal, /api/webhooks
│   ├── wrangler.toml          # Worker name, APP_URL var, KV namespace bindings
│   ├── SETUP.md               # Click-by-click setup: Cloudflare, Stripe, sign-in providers, Resend
│   ├── README.md              # Worker reference (endpoints, KV, webhooks, sign-in)
│   └── package.json
│
├── test/                      # node --test correctness harness (200+ tests; incl. history-core, stripe-worker, answer-recompute)
│   ├── regression/            # output sweep: checks.mjs, rules.mjs (shared rules), sweep.mjs, known-failures.json
│   ├── _helpers.mjs           # Shared utilities (gen, evaluator, structural checks)
│   ├── generator.test.mjs     # Core Number topics + cross-topic invariants
│   ├── pdf-latex.test.mjs     # latexToText PDF text conversion
│   ├── state-import.test.mjs  # topicSlug + sanitizeImportedState (config imports)
│   └── topics/*.test.mjs      # Per-topic verifiers (algebra, statistics, geometry, focus areas, etc.)
│
└── .github/workflows/deploy.yml  # GitHub Actions: lint+test → build → deploy dist/ to Pages
```

## Architecture

### State management (`core/state.js`)
- `state` is the single source of truth
- `syncSettingsFromDOM()` — reads all DOM control values → `state.settings` (call before using state if debounce hasn't fired)
- `applyStateToDOM()` — restores saved state to DOM controls (called once at init)
- `saveState()` — debounced 500 ms → `saveStateNow()` → `syncSettingsFromDOM()` → localStorage
- **Pattern**: when an `oninput` handler needs the current value immediately, call `syncSettingsFromDOM()` first
- `topicSlug(t)` / `subOpDomId(t, key)` — the ONLY way to derive DOM ids from
  topic names (`topic-…`, `subop-…`, `subs-…`, `outcomes-for-…`). Never inline
  the regex; a divergent copy once broke undo for "Ratios & Rates".
- `sanitizeImportedState(parsed)` — key-allowlist + watermark-MIME validation
  for imported `.json` configs. Both import paths (file input + drop zone) MUST
  pass parsed JSON through it before `applyStateToDOM()`. Unit-tested in
  `test/state-import.test.mjs`.
- `FORMULA_GROUPS` — the Formulas & Hints group ids (used by both sync functions). Eleven groups: area-perimeter, pythagoras, circles, simple-interest, compound-interest and mean-median (hints the generator returns per shape) plus volume, surface-area, trigonometry, probability and iqr (hints from the table in `generators/formulaHints.js`). Both kinds are applied by `withFormulaHint()`.

**Top-level state keys** (outside `settings`): `selectedTopics`, `selectedSubOps`,
`stage` (one of `STAGE_IDS`, `core/stages.js`: `'Stage 1'` to `'Stage 6'`), `course` (the Stage 6 course id, `core/senior.js`; set by `setCourse()`, not synced from the DOM), `includePath` (Path content, 2022 syllabus), `selectedOutcomes`
(outcome filter), `questionsPerSet` (pages per band, 1 or 2), `generatedSets`,
`activePage`, `currentZoom`, `watermarkSrc`.

**`state.settings` keys**: `theme`, `title`, `sub`, `font`, `globalFontScale`,
`scales` (`{easy,medium,hard,key}`), `titleScale`, `paperSize`, `cols`,
`showAnswerKey`, `showExportId`, `showTopic`, `showDiagrams`,
`psShowOutcomesHeader`, `psShowOutcomeChips`, `keyShowWorked`, `showFormulaSheet`,
`showFormulas` (per-group `{easy,medium,hard}` map), `opts`
(`{easy,medium,hard,key,blank,worked}` page enable), `pageOrder`, `wmOpacity`, `sidebarWidth`,
`exportCount`, `previewSeed`, `questionDensity` (`'compact'` = as many as fit, the default;
`'standard'` = at most 6 per page, `core/density.js`, shared by the preview and the PDF),
`showCues` (Formulas & Hints "Bold key words"; off makes every `{{concept}}`/`{{constraint}}` cue plain text, via `setCuesShown()` in `core/semanticMarkup.js`).
When adding one, update both `syncSettingsFromDOM()`
and `applyStateToDOM()` (see "Adding a New Setting").

### Shared app shell (`DESIGN.md`)
The sidebar, brand band, nav tabs, preview toolbar, zoom group and sidebar
toggle follow `DESIGN.md`, which is **identical in maths-suite, puzzle-suite
and sudoku-print-studio**. The `SHARED SHELL TOKENS v4` block at the top of the
CSS must stay byte-identical across the three repos (`DESIGN.md` §0 sets the
direction: flat ink-teal accent, no gradients, sentence case, italic wordmark). Change the shell in one
repo only together with the other two, and update `DESIGN.md` in all three.
**Contrast**: white text or icons sit on `var(--primary-fill)`, never on
`var(--primary)` (dark-mode `--primary` is the light teal `#5fc4bb`: white on it is
2.1:1). Product colours used as small text need ≥ 4.5:1 in both themes — keep
bright hues for icons, dots and borders and give text a darker light-mode shade.
Inputs, selects and textareas take `var(--border-control)` and switch / slider
tracks `var(--track-bg)` (3:1 against the panel, WCAG 1.4.11); `var(--border)`
(~1.5:1) is for decorative rules and card outlines only. `tools/contrast-check.mjs`,
`tools/css-check.mjs` and `tools/tokens-check.mjs` are identical in all three repos
and run in CI on every PR (`check:css` runs the last two: the token block must match
`DESIGN.md` byte for byte). Repo-specific scenarios (modals to open, and `"paper": true`
scans of each preview page) live in `tools/contrast-check.config.json`.
**Print colour** (`DESIGN.md` §4): every piece of text on the sheet, preview or PDF,
reaches 4.5:1, because schools print in greyscale. Bright accents stay on bars,
rules and fills; text in that hue uses the 700 shade. Paper text uses literal
colours, never shell tokens such as `--text-muted`, which turn pale in dark mode.

### DOM ↔ State sync
| Direction | Function | When |
|-----------|----------|------|
| DOM → state | `syncSettingsFromDOM()` | Before reading state in any immediate handler |
| State → DOM | `applyStateToDOM(saved)` | Once at init (restores saved session) |

### Window API (`main.js`)
All public functions are added to the `window._puzzleApp` object (~line 1404); a single `Object.assign(window, window._puzzleApp)` (~line 1471) right after it copies every entry onto `window.fnName` too, so HTML `onclick`/`oninput` handlers and programmatic access both work from one export point. When adding a new function, add it only to the `window._puzzleApp` object.

**Key exported functions:**
- `generateAll()` — Main generation trigger
- `toggleTopic()`, `toggleSubOp()` — Selection management
- `exportPDF()` — PDF download
- `showPage(n)`, `focusPage(n)` — Page navigation
- `undo()`, `redo()` — History management. Snapshots cover topics, sub-ops,
  `questionsPerSet`, `stage`, `includePath` and `selectedOutcomes`
  (`core/historyCore.js`). **Call `pushHistory()` AFTER a mutation** (it records the
  state as it is now; the first record is the init state). On restore,
  `core/history.js` resets the stage radio / Path toggle / pages control and
  `_afterHistoryRestore()` (main.js) rebuilds the topic list, sub-ops and outcome
  chips, then regenerates. The subtitle auto-updated on a stage switch is not undone.
  Each history step also notes its locked questions (`noteLocks()`), so Undo or Redo brings back a
  lock that a stage, Path, topic or skill change cleared, unless it was unlocked since
  (`carryLocks()`, `core/locks.js`).
- `toggleDarkMode()`, `adjustZoom(d)`, `switchTab(t)` — UI controls

### Initialization sequence (`main.js`, on `window.load`)
1. Handle Stripe checkout return (`handleCheckoutReturn()`) — consumes `?stripe_session=` before any state restore
2. Refresh session tier from worker (`refreshSession()`) — silently updates stored JWT
3. Load saved state from localStorage (`loadRawState()`)
4. Restore watermark images
5. Build sub-operation panels dynamically
6. Generate initial question sets (`generateAll()`)
7. Setup sidebar resize, drag-drop, keyboard shortcuts
8. Fade out loading overlay

### CSS Layer Architecture
Layers in order (higher = wins): `base` → `layout` → `components` → `pages` → `utils`

**Critical**: Dark mode overrides must be in `@layer components` or higher, NOT `@layer base`, or they lose to component rules.

CSS custom properties used throughout:
- `--global-font-scale` — set by `updateGlobalFontScale()`
- `--page-scale` — per-page var, resolved from `--scale-easy/medium/hard/key` (set by `updatePageScales()`)
- `--title-scale` — set by `updateTitleScale()`
- `--page-width` / `--page-height` — set by `updatePaperSize()`, drives `.page` dimensions
- `--user-font` — the selected font family string
- `--wm-opacity` — watermark opacity
- `--scale-easy/medium/hard/key` — per-page difficulty scales

### PDF Export (`pdf/pdfExport.js`)
1. Calls `syncSettingsFromDOM()` to capture any unsaved changes
2. Creates jsPDF doc with paper size from `cfg.paperSize`; every edge has a
   `PDF_MARGIN` (10 mm) margin, matched by the preview's `.page` padding
3. Loads custom font (Inter/Roboto/Lora/Comic) via `pdfFonts.js` (lazy, CDN).
   These are fontsource *latin* subsets: no π, θ, ≈, ∠, □, arrows or Greek.
   `setLatexAsciiFallback(fontGlyphTest(doc, font))` makes `latexToText()` /
   `pdfSafeText()` write each glyph the font lacks as ASCII ("pi", "[ ]");
   `drawSup()` draws superscripts and √ itself. With helvetica every listed
   symbol is mapped. `test/pdf-latex.test.mjs` fails on a symbol with no fallback.
4. Builds a `ctx` context object via `buildCtx()` — carries doc, dimensions, scale, pdfFont, drawWatermark
5. Loops over sets (bulk export, clamped by `getBulkExportLimit()`), then page types in `cfg.pageOrder`. With `env.each` above 1
   (Copies of each) `_printCopies()` repeats the student pages already drawn, and the answers follow once (`splitForCopies()`).
   With `cfg.copiesInTurn` and several worksheets it runs after the last set instead (`printCopiesInTurn()`): 1, 2, 3, 1, 2, 3, then the answers
6. Each page: `drawPageHead(ctx, { title, sub, band, hero, setIndicator, pScale, cont })` (`pdf/pdfHelpers.js`) → returns Y where content starts.
   The **first band page of each set** gets the HERO head (title in the Band 6
   display voice — bold capitals sheared 12° by `drawDisplayLine()` — subtitle,
   Name/Class/Date, 1.5 pt black rule); every other page (later bands, overflow
   pages, answer key) gets a one-line RUNNING head. Heads are monochrome in the
   sudoku-print-studio style: `PRINT_INK` #111 / `PRINT_MUTED` #555, an outlined
   difficulty pill (seedling / bolt / fire icon from `pdf/pdfIcons.js`, drawn in ink) with 1/2/3 filled dots (`drawBandPill()`), no tinted bars or
   emoji. `drawSetFooter()` adds the title + "Page n of N" to every page of a set.
   The HTML preview mirrors this with `.page--lead` / `.page--running`
   (`_applyPageHeads()` in main.js).
   The **worked-answers copy** (page type `'worked'`, free on every plan)
   goes where `settings.workedPlacement` says (Output → Answers → Worked
   Answers): `'each'` inside every set at its page-order place, `'end'` after all
   the sets, `'file'` a second PDF (`<name>-worked-answers.pdf`) or `'end-file'`
   both (`workedPlan()`, `drawWorkedSet()`); each worksheet reserved with it is counted on
   the account (`reserveCopies(different, { each, worked })`, `WORKED_ALLOWANCE`). It
   repeats each printed band page with `drawQuestionPage(…, { worked: true })`: the
   same questions per page, numbering and layout, a "WORKED ANSWERS" stamp in place of
   Name/Class/Date, each question's `worked` steps written in blue ink
   (`WORKED_INK`) on its working lines and the answer on its answer track.
   `core/worked.js` splits the working into steps (`workedSegments`): sentences, ", so"
   clauses and each "=" of a chain get their own line, so working runs down the page
   (`verticalSteps`; a short left side such as "5p" is written again, arithmetic gets a
   leading "="), and fits them to
   the lines (`packWorkedRows`); `_workedLayout()` in pdfExport.js closes rows up
   (8.5 → 7.5 → 6.5 pt) before an area gains rules, and gives a long answer a longer
   track before wrapping it. With no band page ticked it prints the whole worksheet
   alone; `test/worked.test.mjs` covers it. The preview shows the same copy through
   the toolbar's **Worked** quick toggle (`toggleQuickWorked()`, session only):
   `renderProblemSet(…, { previewWorked: true })` writes the steps on the working
   lines (`workedRowsForLines()`) and the answer on the answer line.
7. Passes layout `{ x, y, w, h }` to each `drawXxx()` function

### Watermark picture (`core/watermark.js`)
`printableWatermark(src)` redraws whatever the teacher uploads as a PNG or JPEG of at most 1400 px, because
jsPDF can't place an SVG or AVIF and a big photo would fill localStorage. The upload runs it, and so does the
export (for a picture saved earlier or loaded from a config). `WATERMARK_BOX_MM` (150 × 200, centred on the
paper) is the size in the PDF and in `.watermark-img`; `_updateWatermarkUI()` fills every preview page.
`test/watermark.test.mjs` compares the two, and `npm run check:ui` uploads a real SVG and a broken file.

### Emoji in PDF
PDF fonts (helvetica + custom loaded fonts) don't support emoji. The canvas fallback in `pdf/pdfHelpers.js`:
- `hasEmoji(str)` — detects emoji via Unicode property escapes
- `textToImgPDF(text, opts)` — renders to HTML canvas (system emoji font), returns PNG dataURL + mm dimensions
- `drawText()` — unified draw helper that checks `hasEmoji()`; routes to canvas or `doc.text()` accordingly
- Page heads strip emoji from the title/subtitle (they print as grey blobs on a greyscale laser)

### Renderers (HTML preview)
The live renderers are `renderProblemSet` (`renderers/problemSet.js`) and
`renderKeys` (`renderers/keys.js`). `renderActivePage()` (main.js ~line 229)
calls `syncSettingsFromDOM()`, then renders all three difficulty bands
(`p1-area`/`p2-area`/`p3-area`) plus the answer key (`key-container`) in one pass
— it does **not** branch on `state.activePage`. Which questions each band shows,
and their numbers, come from `previewPageFit()` (`ui/previewPlan.js`), which runs
the PDF's own layout (`planPreviewPages()` in `pdf/pdfExport.js`) on a scratch
document. `renderProblemSet()` renders exactly the questions it is given, and the
key is sliced to the printed questions (see "Answer key cap" pitfall). The preview
therefore never measures the page itself: change the fit in the PDF layout.

### Question layout (`renderers/questionLayout.js`)
Pure helpers (no DOM, no jsPDF; unit-tested in `test/mcq-layout.test.mjs`) so the
preview and the PDF make the same layout decisions:
- **Multiple choice 2×2 grid**: `parseMcqOptions(clue)` reads the clue's last
  four "(A) …" to "(D) …" lines (null otherwise); `isMcqGrid()` is true when every
  option is ≤ `MCQ_GRID_MAX_CHARS` (18) plain characters (`plainLength()` drops
  `$`, LaTeX commands and braces). Preview: `formatClue(clue, { mcqGrid })`
  (`renderers/htmlUtils.js`) emits `.clue-options--grid`; the answer key passes
  `mcqGrid: false` and keeps one option per line. PDF: `_mcqGridLayout()`
  (`pdf/pdfExport.js`) also requires each option to fit half the clue column,
  else it falls back to one per line. `_measureQuestion()` reserves the grid's
  height (1 line per row, 3 for a row with a stacked fraction) and disables the
  whole-clue `isFraction` path, so measured and drawn heights agree.
- **Long key answers**: `splitAnswerList()` splits a single `$a, b, c$` answer
  into one maths span per top-level item (commas inside braces or brackets and
  the `\,` thousands space are not separators), so
  KaTeX can wrap between items. `isLongKeyAnswer()` (plain length >
  `KEY_LONG_ANSWER_CHARS`, 14) puts the answer on its own full-width line under
  the clue (`.key-answer--long` / `.key-item-row--long` in the preview;
  `drawKeyPage()` in the PDF, which also does this when the answer is wider than
  the marking rail) instead of squeezing the clue beside a narrow rail.
- Generators never format for layout: change a threshold here, not in a
  question's clue or answer string.

### Diagrams (`renderers/diagramPrims.js`)
Every diagram is built once as drawing primitives: `buildPrims(diagram)` looks
up `diagram.type` in the `BUILDERS` table at the bottom of
`renderers/diagramPrims.js`. The preview turns them into SVG
(`renderDiagramSVG()` in `renderers/diagramSVG.js` → `primsToSVG()`), and the
PDF draws the same primitives (`pdf/pdfPrims.js`), so the two cannot drift.
`test/diagram-parity.test.mjs` requires every type in `BUILDERS` to have a
sample in `tools/diagram-samples.mjs`; add one there, and add the type to
`VALID_DIAGRAMS` in `test/_helpers.mjs`, when you add a builder.

Types cover shapes and solids (`rectangle`, `right-triangle`, `general-triangle`,
`circle`, `sector`, `solid`, `composite-prism`, …), angle figures
(`parallel-transversal`, `triangle-angles`, `circle-theorem`, …), graphs
(`number-plane`, `parabola`, `hyperbola`, `line-graph`, `distance-time`, …) and
statistics and probability (`scatter`, `box-plot`, `dot-plot`, `stem-leaf`,
`venn`, `tree`, `table`, …); read `BUILDERS` for the full list. Graphs
auto-frame their data. `circle-theorem` places each label clear of every
segment and of the other labels.

`printScale()` sets the millimetres per pixel: 0.24 (0.30 for graphs and essential diagrams), up to
0.34 for a small drawing, so an 11 px label never prints larger than the question's text. The PDF draws
at that scale and the SVG carries the same width (`--print-w`), so the preview shows the printed size;
both grow with the text-size settings.

**Geometry figures** (`renderers/diagramFigure.js`, data in `generators/shared/geometryFigures.js`): type `figure` is points,
edges, names, side and angle labels, ticks and parallel arrows (triangles to classify, exterior angles, proofs); type
`similar-pair` is two similar shapes or boxes drawn at a fixed size ratio. A proof marks only what is given, and an angle written
in x is never drawn to its size. `test/topics/geometry-pictures.test.mjs`.

**Nets** (`renderers/diagramNets.js`, questions in `generators/exam/nets.js`, Area → "Nets of solids", Stage 5
Core): a net is drawn to scale from the solid's measurements, with a solid outline and dashed folds. `show`
says which measurements are labelled; `'x'` or `'?'` marks the unknown. `foldCube()` rolls a cube over an
arrangement of squares: it checks the eleven cube nets and finds opposite faces. Pyramids and cones appear
only to be recognised, because their surface area is Path. `test/topics/exam-nets.test.mjs` adds up the drawn faces and
compares them with the solid's surface area. Helpers a new builder needs come from `renderers/diagramKit.js`.

**Compound shapes** (`renderers/diagramCompound.js`): any outline of straight sides, semicircles and quarter circles
(`pts` in the shape's own units plus `arcs`), with `holes`, dashed `splits`, side labels, dimension lines (`dims`) and
labelled segments (`lines`). Right angles are marked for you, and each label goes to the first clear spot outside its
side. `equal` puts matching marks on sides. Make one with a builder in `generators/shared/compoundShapes.js` and turn it over with `mirrored()`;
`polygonShape()` closes a polygon from its side lengths (check `closesUp()` first) and `described()` drops `essential` when the clue already says everything. Questions:
`generators/exam/compound.js`, Length → "Perimeter of compound shapes" (Stage 4) and Area → "Area of compound shapes"
(Stages 4 and 5). `test/topics/exam-compound.test.mjs` measures every answer again from the diagram's corners and arcs.

**Solids from a cross-section** (`renderers/diagramSections.js`, reached through type `solid`): trapezium and right-angled
prisms, half cylinders, pipes, two joined boxes (`steps`), grooves, prisms known by the area of their end, boxes with a hole
right through and tanks of water. The end is drawn to scale, `extrude()` finds which edges are out of sight and dashes them, and
the unknown (`find`) is marked "?". Pass `hint: false` where the drawing must not print the formula (Hard). A cylinder also takes
`d`, `A` (the area of its base) or `open: true`; a cone and a sphere take `d`. `test/diagram-sections.test.mjs`.
**Capacity** (`generators/topics/measurement/capacity.js`) mixes volume with rates, fractions, percentages and money at Hard. Its
unit conversions are exact, so they carry `exact: true` and `finishQuestion()` adds no rounding note.
`test/topics/volume-capacity.test.mjs` works each one out again from the clue.

**Stacks of cubes** (`renderers/diagramCubes.js`, questions in `generators/exam/views.js`, Volume → "Views of
solids", Stage 4): `heights[r][c]` is a height map, rows from front to back and columns from left to right. The
isometric drawing keeps the nearest face in each triangle of the lattice, so nothing hidden is drawn. `views` adds flat
front, side and top views, with numbers in the squares for a plan. A stack a student must read from the drawing has to
pass `readsClearly()`: every column shows its whole top, and no cube could stand unseen on an empty square.
`test/topics/exam-views.test.mjs` works every answer out again cube by cube.

**Data displays** (`renderers/diagramCharts.js`, questions in `generators/exam/displays.js`, Data Classification and
Visualisation → "Column and line graphs" and "Sector and divided bar graphs", Stage 4): types `sector-graph`,
`divided-bar` and `data-graph` (columns or a line over time). Parts carry a `share` of any size and the drawing works out
the angles and lengths, so a label (`s`) is only text: `test/topics/exam-displays.test.mjs` checks each one against its
share. Values sit on a gridline or halfway between two (`minor`). Use `fitsBar()` before naming a small piece of a bar.

**Distance–time graphs** (type `distance-time`, questions in `generators/exam/journeys.js`, Ratios & Rates → "Distance–time graphs",
Stage 4): a journey as straight sections, or any amount against time or mass with `xTitle` and `yTitle`. `start` writes clock times,
`parts` letters the sections, and `other` adds a second, dashed line. Every corner sits on a gridline of both axes.
**Ratios from a picture** (`generators/exam/ratioPictures.js`) join ratios to angles, areas, volumes, plans and tank graphs. A
sharing question carries a bar model (type `divided-bar` with `cells: true`) at Easy and Medium, never at Hard. Speeds, rooms and
distances have everyday sizes. `test/topics/journeys.test.mjs`, `test/topics/ratio-pictures.test.mjs`.

**Fractions and percentages from a picture** (`generators/exam/fractionPictures.js`, `generators/exam/percentPictures.js`, Stage 4):
one table per skill with a function for each kind of question. The kind is drawn first and then gets up to 400 tries, so a kind whose
numbers rarely work out keeps its share. They join both topics to angles, areas, perimeters, tanks, speeds, graphs, prices and test
marks. Type `fraction` also has kinds `strips` (bars of one length, one above the other) and `area` (a square shaded both ways, for a
product). Mixed numbers are typeset with `mixed()`, and a list to put in order is never printed in its answer's order.
A test file that reads the older wordings of one module calls `keepVariantsOf(topic, module)` (`test/_helpers.mjs`).
`test/topics/fraction-pictures.test.mjs`, `test/topics/percent-pictures.test.mjs`.

**Probability from a picture** (`generators/exam/chancePictures.js`; theoretical, complementary and experimental in Stage 4, two
events and replacement in Stage 5): the same table layout. A `spinner` sector takes a `share` of any size and a second line `s`
(its angle, or '?'), and `ends: true` stops a `number-line` at both ends, for a probability scale. Questions join chance to angles,
areas, dot plots, column and sector graphs, percentages and the mean. Results of an experiment are in a table, with a round number
of trials. `test/topics/chance-pictures.test.mjs`.

**Averages from a picture** (`generators/exam/averagePictures.js`; `mode-range` and `mean-median`, Stage 4): the same table layout. The
data is on a dot plot, frequency table, column, line or sector graph, a row of cube stacks (a mean is what the stacks level out to), a
number line, or the sides and angles of a shape, with algebra at Hard. Lists of numbers come from
`generators/topics/statistics/averages.js`. A list is about something only when its numbers suit it (`contextFor()` in
`generators/shared/contexts.js`: `lo`, `hi`, `spread`), and then its answer has the unit. A stem-and-leaf plot prints every stem from the first
to the last, even one with no leaves. `test/topics/average-pictures.test.mjs`.

**Quartiles and spread from a picture** (`generators/exam/spreadPictures.js`; `iqr`, `five-number-summary`, `box-plot`, `std-dev`, Stage 5):
the same table layout, read from box plots, dot plots, stem-and-leaf plots, tables and graphs, with percentages, chance, algebra and the
mean mixed in. The matching list questions are in `generators/topics/statistics/spread.js`; both use `generators/shared/summary.js`
(quartiles leave the middle value out of both halves; the standard deviation is the population one). `test/topics/spread-pictures.test.mjs`.
**Trends from a picture** (`generators/exam/trendPictures.js`; `bivariate` and `line-of-best-fit`, Stage 5): `gridTrend()`
(`generators/shared/trends.js`) makes a scatter plot whose line of best fit crosses corners of the grid, so every value a question needs
can be read exactly (`scatter` takes `xStep` and `yStep`), and whose numbers suit the context. `test/topics/trend-pictures.test.mjs`.

**Algebra from a picture** (`generators/exam/algebraPictures.js`; the Stage 4 skills from `word-expression` to `factorise-hcf`): the same
table layout. `renderers/diagramAlgebra.js` draws the types `area-model`, `balance`, `machine` and `number-pyramid`; the rest are shapes,
bars, angles, tables and boxes whose sides are expressions. An expression is an object of coefficients (`{ x: 2, '': 5 }`), `tex()` writes
it for a clue and `say()` for a drawing. Every shape is drawn to scale for some value of its letters (`worth()`), and carries `given: true`
so that a letter is not drawn as the unknown. `triangle-angles`, `straight-line-angles` and a prism take their labels from `labels` or
`names`. `test/topics/algebra-pictures.test.mjs` finds that value from the drawing and measures the answer.
**Expanding and factorising from a picture** (`generators/exam/productPictures.js`; `expand`, `special-products`, the four factorising skills and
`alg-fractions-core`, Stage 5): the same table layout. `generators/shared/expressions.js` holds the expressions and
`generators/shared/algebraShapes.js` the drawings, for both modules. The label of a height never crosses the outline: with no room
beside it, `compoundPrims()` measures it outside the shape. `test/topics/product-pictures.test.mjs`; the measuring helpers are in `test/_drawings.mjs`.

**Equations from a picture** (`generators/exam/equationPictures.js`; Equations `one-step` to `word-problems` and `quadratic-square`, and
Algebra `solve`): the same table layout, with `Hard4` and `Hard5` where the stages differ (Stage 4 takes at most two steps, with the letter
on one side). The equation comes from a balance, a bar, a machine run backwards, angles, or a perimeter, area or volume. Type `angle-parts`
(`renderers/diagramAngles.js`) draws angles side by side that make a right angle, a line or a full turn; `vertically-opposite`,
`quad-angles` and `parallel-transversal` take expressions in `labels`. `asked()` adds the wordings that ask for the equation too, so the
answer gives both. `quadratic-square` stays with ax² = c, the form in MA4-EQU-C-01. `test/topics/equation-pictures.test.mjs` finds each
letter's value from the drawing alone.

**Quadratics, pairs of equations and inequalities** (Stage 5 Path; Algebra `quadratic-solve` and `simultaneous`, Equations `simultaneous` and
`inequalities`): the written questions are in `generators/topics/algebra/quadratics.js`, `pairs.js` and `inequalities.js`, one table per
skill, and the picture questions in `generators/exam/quadraticPictures.js`, `pairPictures.js` and `inequalityPictures.js`. The method sets the
level. A pair of equations multiplies nothing at Easy, one equation at Medium, and both (or a story, or a rearrangement) at Hard. A quadratic
gives its factors or needs a square root at Easy, factorises at Medium, and is tidied first at Hard. An inequality's sign turns around from
Medium. `generators/shared/simultaneous.js` writes elimination and substitution, and `generators/shared/inequalities.js` the inequality signs
and steps. A `balance` tips with `heavier: 'left'` or `'right'`, and a `number-line` draws sets of values from `ranges`
(`open: [from, to]` marks an end that is not included). `test/topics/path-equations.test.mjs` and
`test/topics/path-equation-pictures.test.mjs` work every answer out again.

**Growing patterns** (type `pattern`, `renderers/diagramPattern.js`; Linear Relationships `pattern-rule`, Stage 4): figures made of
matchsticks, tiles, or tables with seats, side by side at one scale. The families are in `generators/shared/growingPatterns.js`: `of(n)`
gives Shape n, which has a × n + b parts. Written questions are in `generators/topics/algebra/patterns.js` and picture questions in
`generators/exam/patternPictures.js`. Easy continues a pattern or uses a rule, Medium writes the rule, and Hard works backwards from it.
**Lines from a graph or a table** (`intercepts`, `linear-models`): `generators/topics/algebra/models.js` (written) and
`generators/exam/linePictures.js`. Everyday amounts, with usual prices and sizes, are in `generators/shared/linearModels.js`; a context
with a `grid` can be graphed, and every whole unit across is on a gridline. Kinds in a `Medium5` or `Hard5` list are Stage 5 only
(`forStage()`). `test/topics/linear-written.test.mjs` and `test/topics/linear-pictures.test.mjs` work every answer out again.

**Factors and multiples** (Indices `divisibility`, `primes`, `hcf-lcm`, Stage 4): `generators/topics/algebra/factors.js` (written) and
`generators/exam/factorPictures.js`. Both take their factorisations, divisibility reasons (`why()`) and working from
`generators/shared/factors.js`. `renderers/diagramFactors.js` draws the types `factor-tree` (`[72, [8, 2, [4, 2, 2]], [9, 3, 3]]`, where '?' or a
capital letter is a number to find), `number-venn` (repeated primes are written once each; `letters: true` names the four parts) and
`block-rows`. A yes or no question uses `maybeMultiple()`, so that a guess is right half of the time. Two missing numbers in a tree are never
side by side, because they could be swapped. `test/topics/factors-written.test.mjs` has one rule for each kind of clue and fails on a
clue that no rule reads: add the rule with the wording. `test/topics/factor-pictures.test.mjs` does the same from the drawing.

**Powers, roots and the zero index** (Indices `indices-evaluate`, `roots`, Stage 4; `indices-zero`, Stages 4 and 5):
`generators/topics/algebra/powers.js` (written) and `generators/exam/powerPictures.js`, with their notation and working from
`generators/shared/powers.js`. Kinds in `Medium5` and `Hard5` use pronumerals or negative indices (Stage 5 only). The
`negative-index` formula card is separate from `index-laws`, so Stage 4 sheets do not show it. `test/topics/powers-written.test.mjs`
and `test/topics/power-pictures.test.mjs` work every answer out again.

**Types of data, tally charts, frequency tables and choosing a display** (`generators/topics/statistics/dataViz.js`): one table per
skill, with a function for Easy, Medium and Hard. Easy reads, Medium calculates once, Hard finds a total first and then a share,
an angle, a ratio or a mean. An item of data is a noun phrase that fits "A survey records …". A display that does not suit its data
is drawn for students to improve (`UNSUITED`). `test/topics/data-viz.test.mjs`.

A diagram is hidden when "Show diagrams" is off, unless it carries
`essential: true`. Set that when the question can't be answered without the
diagram, e.g. reading a line's equation from a graph.

A figure is drawn to the numbers it carries: triangles, quadrilaterals, right-angled triangles,
sketches and similar triangles take their shape from their labels (`solveAngles()`, `trianglePts()`,
`quadPts()`, `drawnAngle()`), and say "Not to scale" when an angle had to be widened to hold its
label. `general-triangle` letters its vertices; mark the angle a question asks for with `'?'` in
`angles`, and pass `obtuse: 'B'` when it wants the obtuse solution. Place an angle's label with
`angleSpot()` (inside the angle, clear of every stroke and label), never at a fixed offset.
`test/diagram-shapes.test.mjs` measures the drawn angles; the sweep's `label-on-line` and
`label-on-label` checks cover every diagram it exports.

Shape outlines use `#047857` (emerald 700, `GC`); missing values use `#b91c1c`
(red 700, `MC`), both dark enough to print legibly in greyscale. The PDF passes
every label colour through `ink()`. Tints (`tint`, `gtint`, `gshade`, `mtint`) are see-through in both the
preview and the PDF, so a hidden edge or an axis drawn first shows through the shading. Labels use `currentColor`, so they adapt to
light and dark mode.

**Length and Area** keep to their own focus area: Length never asks for an area, and Area asks for an area, or gives
one and asks for a side. `genGeometry()` serves Area through `areaOnly`. A reverse question's drawing carries the given
total (`area`, `perimeter`, `C`, `A`) and marks the unknown with "?" (`missing: 'l'`, `'height'`, `'d2'`, `'r'` …). Everyday
objects have everyday sizes. `test/question-focus.test.mjs` and `test/topics/measurement-contexts.test.mjs` check these.

A dev-only gallery (`node tools/diagram-gallery.mjs` → gitignored
`tools/diagram-gallery.html`) renders every diagram type across light/dark
themes for visual QA.

**Stage 6 diagrams** (map of focus areas to diagrams: `docs/stages/stage-6-diagrams.md`; what HSC papers print and a recipe for each
kind: `docs/stages/stage-6-hsc-diagrams.md`; no live topic uses them yet). A function
is written once as data (`core/functions.js`) and both the graph and the answer key read it, so a question never types the height
of a point, a gradient or an area. A network works the same way (`core/networks.js`): the highlighted
path, cut or critical path is solved from the data, never passed in; so do
distributions (`core/distributions.js`), vectors and complex numbers (`core/vectors.js`), and
surveys and places (`core/surveys.js`). `renderers/diagramPlane.js` draws functions (types `curves` and `slope-field`), `diagramMarks.js` has
arrows, hatching (for regions that must read in greyscale) and `putLabel()`, and `diagramGrid.js` the shared grid rules.
A flat figure (`geometry`) or a lettered solid (`solid-figure`) is a set of measured points from `core/figures.js`; its labels are
`'len'` and `'deg'`, so the drawing prints what it measures. `putBeside()` keeps a length next to its own line. `isRoomy()` turns down a cramped figure.
Four pictures to choose from are one diagram of type `choices` (`fourChoices()`). A question answered by drawing carries `diagram` for the sheet and `answerDiagram`, the finished drawing, which the key and the worked copy print (`keyDrawingMM()` sizes it); `questionProblems()` checks the pair.
`diagramProblems()` (`renderers/diagramCheck.js`) lists anything in a diagram that contradicts itself; every new type needs a check
there, a sample in `tools/diagram-samples-senior.mjs` and a test that reads the drawing back. `node tools/diagram-sheet.mjs` prints the samples as a PDF.

### Question Generation (`generators/mathsQuestionGen.js` + `generators/topics/`)
- **Seeded PRNG**: Mulberry32 — deterministic and reproducible
- **Retries**: a generator that drew numbers it can't use returns `RETRY` from its `…Once()` attempt; `retry(attempt, limit)` (`generators/shared/retry.js`) runs it again with the same arguments and returns `null` after `limit` tries, so the dispatcher picks another question. Never call a generator from inside itself (`test/shared-retry.test.mjs` fails on it).
- **Module layout** (refactor in progress; the plan is in PR #231): topic modules import only from `shared/` and `genUtils.js`, never from each other or from `engine/` (the exceptions are files in one topic's folder, such as `statistics/scatter.js`, and the shared geometry engine). A helper used by one topic stays with that topic; one used by two or more goes in `shared/`. `test/generator-dead-exports.test.mjs` fails on an export nothing uses, and lint no longer ignores unused `_names`.
- **Output snapshot**: `test/generator-snapshot.test.mjs` hashes a fixed sample of every sub-op (Easy/Medium/Hard × 2 seeds × each stage mode it runs in) plus two mixed worksheets, against `test/fixtures/generator-snapshot.json`. A failure names the changed sub-ops. Refactors must keep it passing unchanged; when a change to output is intended, run `npm run snapshot:update` and commit the new fixture with it.
- **29 topics** (the keys of `SUB_OPS`): the original Stage 4 strands (Integers,
  Decimals, Fractions, Algebra, Geometry, Statistics, Probability…) plus the
  Stage 5 focus-area topics (Indices, Equations, Linear and Non-linear
  Relationships, Properties of Geometrical Figures, Variation & Rates of
  Change, Networks, Polynomials, Logarithms, Functions…)
- **2–8 sub-operations per topic** defined in the exported `SUB_OPS` table (`generators/subOps.js`). Each op has `key` (persisted, never rename), `label`, optional `group`, optional `stages` (omitted = Stage 4 and Stage 5, `DEFAULT_OP_STAGES`, never a later stage; `['Stage 5']` = Stage 5 only; `['Stage 4']` = Stage 4 only, shown in Stage 5 as "Stage 4 review"), `outcome` (the NESA focus-area code it teaches, `MA4-…` or `MA5-…`, tested against `core/outcomes.js`), and for Path ops `pathway: 'path'` (iff the outcome contains `-P-`) plus `pathTags` (`Stn`/`Adv`/`Ext`)
- **Path** = the NESA 2022 Stage 5 Path focus areas (Stage 6 Standard / Advanced / Extension pathways), hidden behind the "Include Path content" switch. **Stage 4 review** = Stage 4 content offered in Stage 5 under its own sidebar group, unticked by default; it generates only when ticked explicitly (`isSubOpAllowed(op, stage, includePath, explicit)`). A review-only topic (e.g. Integers in Stage 5) ticks its review ops by default
- Outcome chips use the op's own `outcome` (`getQuestionOutcomeCodes(item, stage)`); `test/stage5-syllabus.test.mjs` pins the alignment rules
- Each question: `{id, topic, difficulty, clue, answer, answerDisplay, notes, diagram?, answerDiagram?}`
- A Year 12 long question (`generators/shared/long.js`) carries `partMarks` and `guide`; the level of each Year 12 kind is set in `senior/year12.js` (docs/stages/stage-6.md).
- Difficulty controls working lines: Easy=1, Medium=2, Hard=3. A Stage 6 question carries `marks` (`core/marks.js`: worked out from its
  working by `marksFor()`, or returned by the kind), which set its lines (`workingLines()`), print at the end of the "Working" line and in the
  key, and add up in every total (`totalMarks()`). Other stages count 1 each. The worked answers
  tick the line that earns each mark (`markedSegments()`); a long question can add a `guide`, one line of words per mark
- NESA-aligned language using `CALC_VERBS`/`MULT_VERBS`/`DIV_VERBS`/`BODMAS_VERBS`/`SOLVE_VERBS` constants
- Geometry questions may include a `diagram` object consumed by `renderDiagramSVG()`
- `ALL_SUBTOPICS` and `SUB_OPS` are re-exported through `core/state.js` so the
  topic list can never drift between the generator and state
- **One op per question**: `generateMathsQuestions()` first picks one allowed
  sub-op key uniformly (in `SUB_OPS` order, so tick order never changes a
  seed's output), then calls that op's entry in the topic registry,
  `TOPICS[topic].ops[key](rng, diff, ctx)` (`generators/topics/index.js`;
  `ctx` is `{ stage, includePath, showFormulas }`, the shape the exam variants
  take too). Every ticked option gets a fair share of the page, whatever the
  generator's internal type weighting. Inside a topic, pick among sub-ops or
  question types with `pickOp()` (`generators/shared/opPicker.js`), which draws
  no random number when there is only one to choose from.
- **Exam-style variants** (`generators/exam/`): each module exports
  `EXAM_OPS = { topic: { subOpKey: { fn(rng, diff, {stage}), exclusive } } }`.
  An `exclusive` key (one only the exam module implements, e.g. Integers
  `order-compare`) always routes to its `fn`, which must succeed at every
  difficulty; a non-exclusive entry is an extra variant of an existing op,
  used `EXAM_SHARE` of the time, and a `null` falls back to the topic's own
  generator. If the topic's own generator then has nothing at that
  difficulty, the exam variant gets a second try. Small helpers the exam
  modules share (`firstOf(limit)` retry, `randomSign`, `nonZero`, `groupThin`,
  `polyTex`, `powTex`, `RAD`, …) live in `generators/shared/`: import them, with
  an alias if the module calls them by an older name, rather than redefining. Tests:
  `test/topics/exam-*.test.mjs` recompute every answer from the clue text.
- **A-grade extension variants** (`generators/exam/extension.js`): Hard-only
  non-exclusive entries (a `null` below Hard) that ask for an unknown parameter,
  a reverse step or a two-idea synthesis (factorise, midpoint, log difference,
  remainder/factor theorem, conditional dice, mean with a missing score). Their
  Hard clues are read by `difficulty-progression.test.mjs` and
  `progression-polynomials.test.mjs`, so keep the wording those tests parse
  (e.g. polynomial clues start `Let $P(x) = …$`, and the factor form puts `k` as
  the constant). Polynomial answers are plain numbers; probability answers use `\frac`.
- **Formula hints** (`generators/formulaHints.js`): one table keyed by `Topic|sub-op`, for ops with one formula. An op that covers several shapes (area of a parallelogram, a trapezium …) returns its own `formulaHint: { group, text }` instead. Generators never read `showFormulas`. `withFormulaHint()` runs in `finishQuestion()` before the rounding note, ends the stem with a full stop, puts the hint before any MCQ options, adds it only when that group's switch is on for the difficulty, and always removes `formulaHint` from the question. Off by default, so question output is unchanged. `finishQuestion()` finishes the clue both ways and keeps the other one in `q.hintSwap`, so `applyFormulaHints()` (called by `renderActivePage()`) switches hints on the questions already made (`test/formula-hints-live.test.mjs`). `test/formula-hints.test.mjs` checks the table, the switch, and that no generator reads `showFormulas`.
- **Every question carries a `worked` line** (one line, shown in the key when
  "Show worked" is on; the PDF prints at most 2 wrapped lines).
  `test/topics/worked-*.test.mjs` check every sub-op × difficulty.
- **Easy and Hard differ in kind**, not just number size (see
  `test/topics/difficulty-progression.test.mjs` and `progression-*.test.mjs`).
  **Medium and Hard differ in kind too**: at most 30% of an option's Hard clue
  shapes may also appear at Medium (`test/topics/medium-hard-distinct.test.mjs`).
  Give Hard a multi-step, worded-context, reverse (missing-number) or
  error-spotting form.
- **No repeated maths on a page**: the dispatcher skips a candidate whose maths
  key and answer match a question already on the page
  (`generators/repeatKey.js`: the key is every `$…$` span, or the diagram's
  data when the clue has no maths, and for multiple choice the answer is the
  correct option's text). So every option needs ≥ 12 distinct questions per
  difficulty; `test/topics/page-repeats.test.mjs` checks every option ×
  difficulty in both stages.
- Each worksheet allows at most 3 questions per clue *shape* (digits
  wildcarded), so an option needs ≥ 4 distinct wordings per difficulty to fill
  a 12-question page. `test/topics/clue-variety.test.mjs` asks for ≥ 6 distinct
  shapes per option × difficulty over 240 questions, so a worksheet doesn't repeat
  one sentence with new numbers. When adding a wording, widen any test regex that
  parses the clue rather than skipping it.
- **Every option must fill a page at Easy, Medium and Hard** (≥ 10 of 12).
  `test/topics/difficulty-coverage.test.mjs` generates each sub-op at each
  difficulty separately (generating at "All" hides a difficulty that yields
  nothing) and pins a few per-difficulty features (e.g. Easy trig uses tan).
- Multiple choice: `mcq(rng, stem, [correct, ...wrong])` (genUtils) puts
  "(A) …" to "(D) …" one per line under the stem (so an option never wraps into
  the next); `endPunct()` leaves an option line alone. Degrees are written `$40$°` (outside the maths span) and area
  units as `cm²` (`latexToText` maps `^\circ` too, but keep to the convention).
  The clue string always keeps one option per line; layout is decided at render
  time (see "Question layout" below), so tests that parse clues never change.
- Punctuation straight after maths stays on its line: the preview wraps short
  KaTeX + "," / "?" in `.katex-nowrap` (`renderers/katexRender.js`); the PDF
  folds it into the maths atom (`_convertMathAtomic`).

### Grade guide (`core/spectrum.js`)
A row along the foot of each question page, written for students and parents: a row of
arrows filled up to this page's level (`guideArrows()`, in mm, drawn by both renderers), then one sentence ("**Simple, familiar questions.** Get these
right consistently and you're ready to step up to C, the expected standard."). Stages 3 to 5
have five arrows, one per grade; only C, B and A are lettered, so the Easy page does not read as
an E and a D. Stages 1 and 2 have three arrows and no grades. Stage 6 takes its guide from `guideOf(state)` (`core/selection.js`): Year 11,
and a Year 12 sheet made only of Year 11 review topics, stay on A to E; each Year 12 course has arrows for Bands 2 to 6 or E2 to E4 and its own
words (`YEAR_12`), with `guideNote()` on the answer key. NESA keeps Band 1 and E1 for work below the minimum standard, so neither is shown. A sentence never says one
worksheet earns a grade. Sources for the wording are in the file's header. Each page stands
alone, so mixed, reordered or single-difficulty sheets need nothing extra.
All the words live in `core/spectrum.js`: the preview (`renderers/spectrum.js`, `.p-spectrum`),
the PDF (`pdf/pdfSpectrum.js`), the Editor's `#difficulty-key` and each open topic's
`.grade-band` line (`difficultyLine(stage)`) read them from there. `pageBottom` stops above the
guide. Tests: `test/spectrum.test.mjs`, `test/spectrum-footer.test.mjs`.

### Auto title and subtitle (`core/autoTitle.js`)
- **Title** = friendly topic names from the topic menu (`TOPIC_NAMES`), first one
  capitalised, comma-separated; more than 3 topics reads "Mixed practice".
  **Subtitle** = stage (plus " Path" when the Path switch is on) and the ticked
  sub-op names (`SUB_OP_NAMES` overrides, then a generic cleanup that drops
  symbols and turns " / " and " & " into "and"); more than 3 reads "Mixed skills".
- `refreshAutoTitles()` (main.js) runs on every selection change (topic and sub-op
  ticks, Tick all, outcome filter, stage, Path) and at the start of `generateAll()`
  (startup, undo). It rewrites a field only while the field is still automatic: blank,
  a legacy default, or equal to `state.settings.titleAutoValue` / `subAutoValue`.
  Typing a value keeps it; clearing the field hands the automatic text back.
- **Source label**: every page of a set says where it came from ("Stage 4 · Integers, fractions,
  ratios and rates") in small print in the top margin and in the footer above the export ID, whatever
  the title says. `sourceLabel()` shortens a long list ("+ 6 more"); `drawSourceLabel()`
  (pdf/pdfHelpers.js) prints it and `_renderSourceLabels()` (main.js) mirrors it. It sits in the
  margins, so it never moves a question. What is on the sheet comes from `sheetContents()`
  (`core/selection.js`), shared with the automatic title; `tickedTopicsOf()` there applies the outcome
  filter for the preview and every set of an export. `test/source-label.test.mjs`.
- A new topic or sub-op needs a friendly name. `test/auto-title.test.mjs` fails on
  a missing topic name or a symbol left in a sub-op name.

### Stages (`core/stages.js`, `core/focusAreas.js`, `docs/stages/`)
- `STAGES` lists Stage 1 to 6 in order: id, label, years, code prefix, `hasCourses` (Stage 6), `hasPath` (Stage 5: the
  Include Path switch) and `reviewStage` (Stage 5 offers Stage 4 content as "Stage 4 review"). Code asks
  `stageHasPath()`, `reviewStageOf()`, `stageRank()` or `isKnownStage()`, never `stage === 'Stage 5'`.
  The selector in `puzzle-suite.html` has one radio per row, in order; `test/stages.test.mjs` checks them.
  Saved state, imported configs and saved setups take only a known stage.
- A stage makes worksheets once `STAGE_TOPICS[stage]` lists a topic, and a Stage 6 course once one of its
  focus areas has a `topic` (`core/openCourse.js`). Anything without questions is greyed out, disabled and
  labelled "No questions": a course in the picker, a focus area (`_plannedFocusAreaHtml()`) and a sub-topic with
  no `ops`. Each opens by itself when its questions are registered. `_courseToShow()` in main.js sends a saved,
  imported or year-switched choice of a closed course to the nearest open one, and the note under the picker
  says so. Ticked topics of every other stage and course, the Path switch and the outcome filter
  are kept for the trip back, reloads included (`setStage()`, `state.leftStage`), and never printed
  (`activeTopicsOf()`).
- Stage 6 is split into courses (`core/senior.js`): a year, then a course (`state.course`, `setCourse()`,
  `_syncCoursePicker()`). Its strand headings are the course's areas of study and its rows come from
  `core/focusAreasSenior.js` through `plannedFocusAreas(stage, course)`. `STAGE_TOPICS['Stage 6']` is read from
  those rows; `getTopicsForStage(stage, course)` keeps to one course. Senior topics are tables of question
  kinds in `generators/topics/senior/`, made by `seniorTopic()` (`generators/shared/senior.js`). Rules for
  writing one: `docs/stages/stage-6.md`.
- `docs/stages/README.md` is how to add a stage and how to build a planned focus area into a topic;
  `docs/stages/stage-1.md`, `stage-2.md` and `stage-3.md` hold the notes on what each focus area's questions should
  cover (Easy/Medium/Hard kinds, diagrams, which existing op to start from). Set a focus area's `topic`
  when its generator lands and the greyed row gives way to the live topic.
- Primary topics (`generators/topics/primary/`) are written once for Stages 1 to 3: each op lists all the
  stages it serves, and sizes its numbers from `PRIMARY_LEVELS[stage]` (`generators/shared/primary.js`:
  digits, fact ranges, the school year for wording). Give a stage-specific outcome with `outcomeByStage`.
  A built focus area tags each sub-topic with the `ops` that make it; untagged sub-topics show as greyed
  "Coming soon" rows in the topic's question-type panel (`unbuiltSubtopics()`). The sidebar names the
  topic by the stage's focus area. Primary diagrams (`number-line`, `base-ten`, `array`, `ten-frame`)
  are in `renderers/diagramPrimary.js`. The quality tests check each primary stage separately.
- Built so far: Whole Numbers (place value, ordering, partitioning, and from `numberMore.js` rounding, decimals,
  factors, negative numbers and percentages; the `decimal-grid` builder draws tenths and hundredths), from s1-rwn, s2-rn and s3-rn; Shapes and
  Area (`shapesArea.js`: shapes and their features, symmetry in Stage 2, area, and Stage 3 parallelograms and
  triangles), from s1-2ds, s2-2ds and s3-2ds; Length and Perimeter (`lengthPerimeter.js`: measuring, comparing
  and converting lengths, and perimeter from Stage 2), from s1-gm, s2-gm and s3-gm, with position (Stages 1 to 3) and
  angles (Stages 2 and 3) from `positionAngles.js`, which also gives Shapes and Area its Stage 2 `transform` op; the
  `grid-map`, `angles` and `protractor` builders draw them. A topic file builds its
  generator with `primaryGenerator(KINDS)`. Addition and Subtraction (`addSubtract.js`: bonds and mental
  strategies, written methods from Stage 2, missing numbers, word problems with money and estimating, Stage 3
  decimals), from s1-csq, s2-ar and s3-ar; the `bar-model` diagram draws part-part-whole bars. Multiplication and Division (`multiplyDivide.js`: groups and arrays, facts,
  sharing and remainders, written multiplication, Stage 3 decimals and order of operations), from s1-fg, s2-mr and s3-mr. Primary Fractions
  (`fractionsPrimary.js`, shown as Fractions; a separate key from the Stage 4 `Fractions` topic): parts, number lines, equivalence,
  fractions greater than one and fractions of a collection in Stage 2 (s2-pf, answers as drawn); compare, mixed numerals,
  related-denominator adding and fractions of measures in Stage 3 (s3-rqf, simplest form). Stage 1 halves, quarters and eighths
  of a length are the Length and Perimeter op `fraction-length`, written in the same file. `number-line` takes `denom`
  (ticks every 1/denom, `fracLabels` to label them) and `array` takes `shade` (filled counters, the rest rings). Primary Data (`dataPrimary.js`, shown as Data), from s1-data, s2-data and s3-data:
  sort-tally, picture-graph (the `picture-graph` builder: rows of symbols, a key, half symbols), column-graph (`data-graph` takes
  `legend` and `v2` for side-by-side columns), dot-plot, line-graph (timelines are a `number-line`) and interpret; every kind
  builds its data set first and reads its answers from it. Primary Chance (`chancePrimary.js`, shown as Chance), from s1-chan,
  s2-chan and s3-chan: chance-words (a chance is a number from 0 to 1, worded by `say(p, lvl)`: Stage 1's will, might or will not
  happen, or the five chance words), outcomes, experiments and probability (Stage 3); the `bag` builder draws bags of counters.
  Primary Time and Mass (`timeMass.js`, shown as Time and Mass), from s1-nsm, s2-nsm and s3-nsm: mass (balances, then `scale-dial` kitchen
  scales, then tonnes), clock-time and time-units (Stages 1 and 2, with the `calendar` builder), time-24 and duration (Stage 3, with
  bus timetables as a `table`). Each op keeps a separate list of kinds per stage (`byRank`).
  Primary 3D Shapes (`shapes3d.js`, shown as 3D Shapes), from s1-3ds, s2-3ds and s3-3ds: objects (the `objects` builder draws plain solids
  with hidden edges dashed), nets (Stages 2 and 3, with views from `cubes`), capacity (the `jugs` builder draws containers and
  measuring jugs) and volume (cube models, then l × w × h).
  Shapes made of grid squares (no holes) and their perimeters come
  from `generators/shared/primaryGrid.js`. The `ruler` diagram draws a centimetre ruler (millimetres too) with
  an object on it, or the object over a row of paper clips.
- Named shapes live in `renderers/shapeGeometry.js` (`SHAPE_KINDS`): the `shapes` diagram draws their points
  and the questions read sides, right angles and lines of symmetry from the same points, so a question never
  disagrees with its drawing. `grid-shape` draws squares (whole or half) on a grid, with an outline, labelled
  groups, a mirror line or a frame. Labelled rectangles, L-shapes, parallelograms and triangles use `compound`.

### NESA Outcomes (`core/outcomes.js`)
- Stage-keyed structure (`DEFAULT_STAGE = 'Stage 4'`, from `core/stages.js`); holds Stage 1 (16 MA1-*
  codes), Stage 2 (20 MA2-*) and Stage 3 (21 MA3-*) from `core/outcomesPrimary.js`, Stage 4 (the 16 MA4-* focus-area codes)
  and Stage 5 (MA5-*). Stage 1 to 3 codes have no Core/Path letter and map to `[]` in `NESA_TO_AC`
  until the Year 1–6 AC descriptors are added. There is no Stage 4 time or trigonometry outcome:
  Time ops carry `outcome: null` (Stage 3 content, no chip) and Trigonometry is a
  Stage 5 topic. A Stage 4 skill that Stage 5 also offers is tagged `stages: ['Stage 4']`
  with its MA4 code, so it shows in Stage 5 as Stage 4 review rather than under an MA5 code
- **ACARA v9.0 codes** (`core/acara.js`): `AC_DESCRIPTORS` (101 codes, Years 7–10)
  and `NESA_TO_AC` (focus area → AC codes, `[]` when uncoded). `test/acara.test.mjs`
  pins the mapping and its corrections. Add a NESA code to `NESA_TO_AC` when you add an outcome.
- **Code systems** (`core/codeSystems.js`): the registry of curriculum code systems
  (`CODE_SYSTEMS`: NESA, Australian Curriculum) and the two visibility scopes
  (`CODE_SCOPES`: `worksheet`, `sidebar`). Each system supplies `codesFor(nesaCode)`,
  `label(codes)`, `title(codes, nesaTitle)` and a `chipClass`. `codeVisible(settings, systemId, scope)`
  reads `state.settings.codeVisibility[systemId][scope]`, defaulting to on. An older
  `nesaMode: false` still turns NESA off until a choice is saved. `codeChipsFor()` returns
  the chips for one focus area, so the preview, key, PDF strip and sidebar share one path.
  To add another state's codes, add an entry to `CODE_SYSTEMS` and a mapping that takes a
  NESA code to its codes. The "Curriculum & Outcomes" card in the Settings tab builds one row per
  system from the registry, so no HTML change is needed. `test/code-systems.test.mjs` covers
  the registry, legacy migration and a fake third system.
- **Sidebar AC picker** (`core/acFilter.js`, `test/ac-filter.test.mjs`): topic rows show the
  NESA chips plus one compact `AC N` count pill (its title lists the codes), never the long AC
  strings. Each expanded topic has a "Filter by AC code" disclosure (`details.ac-filter`) with one
  checkbox per code. Ticked codes hide the sub-op rows that teach none of them (`_applyAcFilter`
  reads each row's `data-ac`). The selection is kept in memory only, not saved. The row chips come
  from `codeChipsFor(…, { systems })`, so another code system needs its own picker. The outcome
  accordion (`renderOutcomes`) still lists AC codes as text lines.
- **Difficulty line on question types** (`difficultyLine(stage)` in `core/spectrum.js`): each open topic
  has one `.grade-band` line above its question types, e.g. "Easy builds up to C, Medium is C or above,
  Hard works towards A", and its `title` gives the footer's full sentences.
- `getOutcomesForTopics()`, `getTopicsForOutcomeCodes()`, `getTopicsForStage()` — lookups
- **Curriculum presets** (`core/presets.js`, `ui/presetsPanel.js`): each preset lists focus-area codes (`codes`), and its
  question types are every sub-op that teaches one of those codes at the preset's stage, under the sidebar's stage and
  Path rules (`presetOps()`). `presetSelection()` gives the snapshot shape `restoreInto()` takes, so applying a preset
  goes through `restoreSnapshot()` (core/history.js) and Undo returns the previous selection. Pages per difficulty are
  kept. Ready-made presets are Pro (`FEATURE.CURRICULUM_PRESETS`); a teacher's saved setups (`core/savedSetups.js`,
  localStorage key `mathsSuiteSetupsV1`) are free and survive Reset. `test/presets.test.mjs` pins the stage rules and
  that every preset generates questions. Add a preset by adding a row to `CURRICULUM_PRESETS` only.
- **Topic list** (`.topic-browser` in the Editor tab): each strand is a card, and `.topic-bar` (ticked count, Undo, Redo,
  filter, All, None, fold) sticks to the top of the panel while the list scrolls. The filter matches names, the question
  types on show and NESA / AC codes (`_topicSearchText()`), and All / None act on the topics it shows. One panel is open at a
  time (`_openTopicPanel(id)`), and a redraw keeps it open. A visit to Stage 6 keeps the ticks, Path
  switch and outcome filter for the trip back (`state.leftStage` in `setStage()`). Both config imports go through `_applyConfig()`.
- `STRANDS` / `TOPIC_STRAND_MAP` group topics by syllabus strand
- The outcome filter in the sidebar reduces which topics/questions are generated;
  `state.includePath` toggles the NESA 2022 Stage 5 *Path* focus areas (labelled "Path" in the UI)
- Stage 5 outcomes are the 41 `MA5-*` focus-area codes with their verbatim statements, plus the shared `MAO-WM-01`. `TOPIC_OUTCOME_MAP` derives each topic's Stage 5 outcomes from its ops; Stage 4 stays a manual map. `getOutcomesForTopics(topics, stage, includePath)` adds Stage 4 review outcomes (flagged `review: true`) when Stage 5 is selected

### Feature Flag System (`payments/config.js` + `payments/access.js`)
Features are gated by tier (`free`, `pro`, `admin`) and can be overridden per-session by an admin.

```js
// Check a feature anywhere in the app:
if (!hasFeature(FEATURE.BULK_EXPORT)) { showToast('Pro only', 'warning'); return; }
```

Key constants in `payments/config.js`:
- `TIER` — `{ FREE, PRO, ADMIN }`
- `FEATURE` — enum of all feature keys (e.g. `BULK_EXPORT`, `AI_GENERATION`, `TWO_PAGE_MODE`)
- `FEATURE_MIN_TIER` — **the one place that decides what is paid**: each feature → the lowest tier that unlocks it. Moving a feature between Free and Pro is a one-line edit here. Every feature needs an entry, plus a `FEATURE_META` label (`test/entitlements.test.mjs` fails otherwise).
- `TIER_FEATURES` — derived from `FEATURE_MIN_TIER` by `buildTierFeatures()`; do not edit by hand
- **Paid controls in the markup**: mark a control `data-feature="<key>"` and `applyEntitlements()` (`ui/entitlementsUI.js`, run from `renderTierUI()`) greys it, disables an `<option>`, and a click on it opens Plan and usage at that feature's row (`setLockedHandler()`; the lock message toast is the fallback). Mark an upsell row `data-teaser` and a PRO pill `data-pro-badge` to show them only while locked. Never hard-code a tier in the UI. `test/entitlements-ui.test.mjs` checks every key against `FEATURE`.
- `FREE_LIMITS` — `{ BULK_EXPORT_MAX: 50, WITHOUT_BULK: 1 }`: the most copies one export may hold with the bulk export feature, and without it (`getBulkExportLimit()`). Bulk export is on Free while testing; moving `FEATURE.BULK_EXPORT` to `TIER.PRO` in `FEATURE_MIN_TIER` greys the copies box with a PRO pill, limits Free to one copy per export and lists it under Pro in Plan and usage
- `SAME_COPIES` and `quotaUnits(different, each)` — copies of the same worksheet (`FEATURE.SAME_COPIES`, Pro). A different worksheet uses 1 of the quota; every `PER_UNIT` (10) extra copies in the export use 1 more. The app, the overview and the worker all price an export with `quotaUnits()`. `MAX_SHEETS` caps one PDF. `test/same-copies.test.mjs`.
- `COPY_ALLOWANCE` — per-tier `{ week, month }` worksheets (quota units) a tier may export in a calendar week and month (Sydney time); `null` = uncapped. Enforced server-side by the worker, which imports this table. `copyAllowanceFor(tier)` reads it. `test/copy-allowance.test.mjs` checks it.
- `GROUPS` — named feature bundles for the access panel (free, teacher_trial, school, pro, admin)

Key functions in `payments/access.js`:
- `hasFeature(key)` — checks overrides first, then tier defaults
- `getCurrentTier()` — returns current session tier string
- `setFeatureOverrides(map)` / `clearFeatureOverrides()` — admin override management
- `getEffectiveFeatureMap()` — full map with source (`'tier'` or `'override'`) per feature
- `getBulkExportLimit()` — returns the active bulk export ceiling for the current session

### Admin Access Panel (`ui/accessPanel.js`)
`openAccessPanel(onApply)` opens a modal letting an admin switch between group presets or toggle individual features. Changes are applied via `setFeatureOverrides()` and persist across reloads in the session. Functions exported to `window`:
- `openAccessPanel`, `closeAccessPanel`
- `applyGroupPreset(groupId)` — populates checkboxes from a named group
- `acpFeatureChange()` — syncs group-preset button highlights after a checkbox change
- `applyAccessOverrides()`, `resetAccessOverrides()`

**Entering admin mode:** `promptAdminKey()` (bound to **Ctrl/Cmd+Shift+A**, also on
`window`) prompts for `ADMIN_KEY` (`payments/config.js`) and, if correct, calls
`enableAdminMode()` to unlock every option for testing. A `?admin=<key>` URL
parameter does the same silently at load (`_checkAdminKeyParam()`). This is a
convenience gate for local testing, **not** a security boundary — all tier logic
is client-side. `setAdminMode(true/false)` from the console still works too.

### Stripe Payments (`payments/stripe.js` + `stripe-worker/`)
Architecture: Browser → Cloudflare Worker (`stripe-worker/`) → Stripe API. The browser never holds a Stripe secret key.

Key client functions in `payments/stripe.js`:
- `ensureIdentity()` — POSTs `/api/identity` once; stores the server-signed anonymous user token (never overwrites an admin session's tier)
- `initiateCheckout(tier, interval)` — POSTs to `/api/checkout` with the Bearer identity token (server takes the user id from it; a mismatching `userId` is 403), redirects to Stripe-hosted Checkout
- `reserveCopies(copies)` — POSTs `/api/copies/reserve` before each export. Only an explicit 429 refuses (the toast uses `copyLimitMessage()` from `payments/copies.js`); unconfigured, offline, admin or a broken reply exports unchecked. `releaseCopies(token, used)` refunds an export that did not finish. `exportPDF()` resolves `true` only when the PDF is saved.
- `handleCheckoutReturn()` — detects `?stripe_session=`, POSTs to `/api/verify`, stores JWT; call **before** restoring app state
- Sign-in (`payments/signin.js`): `requestEmailLink()` and `providerSignInUrl('google'|'microsoft')` call the worker; `handleSignInReturn()` reads `?signin=` (the one-time token, posted to `/api/auth/complete`) or `?signin_error=`, stores the account session and keeps the admin tier; `signOut()` clears it and takes a fresh anonymous id. The account card (`#account-panel`) is filled by `renderAccountPanel()` in main.js.
- `refreshSession()` — GETs `/api/me` to re-validate stored JWT; no-op if unconfigured
- **Print overview** (`ui/printOverview.js`): Export PDF calls `startExport()`, which opens it first (a teacher can turn that off,
  `OVERVIEW_PREF_KEY`; more than one worksheet always opens it). It draws `_printJob`, which `renderExportPreview()` builds for the
  Output tab, so the two agree. The little pages (`ui/overviewPages.js`) are clones of the preview pages with
  their ids removed; the worked answers and the formula sheet are drawn for it. After an export the message says what it used and what is
  left (`afterExportText()`). Copies of each goes back to 1 on a new visit; the last three class sizes stay as buttons (`core/classSizes.js`).
- **Plan and usage** (`ui/planDashboard.js`, `payments/usage.js`): the plan pill in the brand band and the
  "Plan and usage" link under the sidebar meter open a `<dialog id="plan-dialog">` with this month's and
  this week's copies, the Free / Pro table (allowances from `COPY_ALLOWANCE`, prices from `PRICING`, rows
  from `featureComparison()`), the upgrade or Manage billing button and the account card (`#account-panel`).
  The meter (`#usage-dock`, between the scroll area and the footer) starts folded, as one line: the plan, a small meter, what is left and
  See Pro. A teacher who opens it keeps it open (`readDockCollapsed()`). Open, it shows this month and this week, each as a row of little
  sheets (`drawQuotaRow()`, `meterSheets()`: one sheet per worksheet, or 20 equal shares of a bigger allowance), used solid and
  what the next export will use hatched. In the words a teacher reads, the quota counts "worksheets"; "copies" means copies of the same one. `usageView()` reads the worker's
  `GET /api/copies` (`getCopyStatus()`) when it answers; otherwise main.js keeps a tally in this browser
  (`mathsSuiteUsageV1`, counted after an export the worker did not check), which is shown, never enforced.
  The Stripe actions are passed in with `setPlanHandlers({ upgrade, manageBilling })`; the dialog never
  calls Stripe itself. On the Free plan the meter adds what Pro gives (`proOfferText()`, from `COPY_ALLOWANCE` and the paid features) and a See Pro / Get more button; an export the worker refuses opens the dialog with the refusal as a notice. `test/usage.test.mjs` checks the browser's Sydney windows match the worker's.
- `openCustomerPortal()` — POSTs to `/api/portal`, redirects to Stripe billing portal
- `isStripeConfigured()` — returns `true` only when `STRIPE_CONFIG.workerUrl` and a price ID are set

`STRIPE_CONFIG` in `payments/config.js` holds `publishableKey`, `workerUrl`, and `prices.{proMonthly,proYearly}` — all empty by default. Fill before going live (see `STRIPE_INTEGRATION.md`).

Worker handlers are unit-tested (mocked KV, stubbed `fetch`) in `test/stripe-worker.test.mjs`; the worker exports `signJwt`/`verifyJwt`/`verifyWebhookSignature` for that purpose.

To deploy the worker, use the Deployment section below (CI). A manual deploy is `cd stripe-worker && npm install && wrangler deploy`, with secrets set by `wrangler secret put`.

### AI question drafting (Pro, switched off)
- `core/aiQuestions.js` (pure, shared by the app and the worker): `parseAiRequest()` checks a
  request against `SUB_OPS` for its stage and Path setting; `buildAiPrompt()` builds the prompt
  from the table only; `checkDraft()` / `validateAiBatch()` keep a draft only if its maths, cue
  tags, units and working pass; `toWorksheetQuestion()` gives the generator's question shape
  (`source: 'ai'`).
- `stripe-worker/ai.js` serves `POST /api/ai/questions`. The Anthropic key stays on the worker
  (`ANTHROPIC_API_KEY` secret). The tier comes from `FEATURE_MIN_TIER`, the per-user caps from
  `AI_CONFIG` (`payments/config.js`), the monthly budget from `AI_MONTHLY_BUDGET_USD`, and nothing
  is called unless `AI_ENABLED` is `"1"`, the key is set and the budget is above zero. Question
  text is never stored or logged.
- The client sends skill keys and a level, never free text, so the model cannot be steered by
  the caller. The app-side switch is `AI_CONFIG.enabled`, false until David turns it on.
- Client: `core/aiDrafts.js` (pure: the ticked skills, `placeDrafts()` puts kept drafts into the
  unlocked slots of a level and locks them with `_lockScope`, so Generate keeps them; `aiErrorMessage()`),
  `payments/aiClient.js` (the POST, returns every reply with its status), `ui/aiDialog.js` (the
  "Generate with AI" dialog: levels, count, keep boxes, add to the worksheet). The entry button
  `#btn-ai-generate` is `hidden` unless the switch is on, and carries `data-feature="ai_generation"`,
  so a Free press opens Plan and usage. `test/ai-client.test.mjs` checks the dialog's ids exist in the page.
- Drafts are not labelled on the page yet: they are locked questions, shown with the lock. Marking
  them in the preview and the PDF is a follow-up.
- The checks cannot prove the mathematics. A teacher reviews drafts before they print.

### CDN dependencies & SRI
All CDN resources (KaTeX, Font Awesome in `puzzle-suite.html`; jsPDF lazily in
`pdf/pdfFonts.js`) are version-pinned and carry Subresource Integrity hashes
stamped by `tools/stamp-sri.mjs` during `bash build.sh`. When bumping a CDN
version, just change the URL — the next build recomputes the hash. Google Fonts
CSS is UA-dependent and intentionally has no SRI. PDF TTFs from fontsource use
`@latest` deliberately (per-font versions break when pinned stale); a TTF
signature check in `pdfFonts.js` guards what gets registered.

## Common Pitfalls
- **Bundle caching**: `http.server` caches aggressively. `build.sh` stamps a fresh content-hash into `<script src="bundle.js?v=…">` automatically — no manual bump needed.
- **CSS layer priority**: Adding dark-mode overrides to `@layer base` won't work if same selector is in `@layer components`. Put overrides in `@layer components`.
- **`innerText` vs `textContent`**: `innerText` returns `""` for elements inside collapsed `<details>`. Use `textContent` or call `syncSettingsFromDOM()` which uses `.value` / `.checked` (not innerText).
- **`updatePageScales()` calls `renderActivePage()`**: it only re-renders the active page. After navigation, `showPage(n)` calls `renderActivePage()` automatically.
- **`saveState()` is debounced 500 ms**: for sliders that need to immediately read state (e.g., `updatePageScales()`), always call `syncSettingsFromDOM()` first.
- **Stale state on toggle changes**: `renderActivePage()` calls `syncSettingsFromDOM()` at the start so toggle/checkbox changes take effect immediately without waiting for the 500ms debounce.
- **Window export**: any new public function in `main.js` must be added to the `window._puzzleApp` object (~line 1404) — `Object.assign(window, window._puzzleApp)` right after it (~line 1471) propagates it to `window.fnName` automatically. No separate block to update.
- **Answer key cap**: answer key trims to only the questions the sheet prints (the planned visible counts). Do not pass the full question list to the key renderer.
- **Numbering follows print order**: printed bands count on from one another in Page Order (`bandStartNumbers()`, pdf/pdfExport.js), in both the preview and the PDF. A key or worked copy placed before the question pages it reads is drawn after them (it needs their counts), then moved into Page Order with jsPDF's `movePage` (`_orderSetPages()`). The harness moves its page records with it (`test/_pdfHarness.mjs`). `test/preview-plan.test.mjs` and `tools/regression-sweep.mjs` (which varies band and key order) check the preview against the PDF.
- **Tall questions**: when the next question is too tall for the room left in a column, the first later one that fits moves up in front of it (`_pullFittingQuestion()`, pdf/pdfExport.js), so the printed order is the array's order after layout. `test/pdf-column-fill.test.mjs`.
- **Page counts** in the Output summary, the line above Export PDF, the Blank tab and the preview's footers come from `planExport()` (`core/exportPlan.js`), fed by the page `runs` that `planPreviewPages()` reads off the PDF's own layout. Never count pages by hand: `test/export-plan.test.mjs` compares the plan with real exports.
- **Preview footer**: `_renderPageFeet()` (main.js) prints the title, "Page 2 of 6" and the worksheet ID on screen as `drawSetFooter()` and `drawExportIdFooter()` do in the PDF. Change both together (`exportIdText()` is shared).
- **Moving or ticking a page** goes through `onPageOrderChange()` (main.js), which redraws the preview's tabs, numbering and key. `setupSortableList(onChange)` calls it after a drag, an arrow button or Alt+Up/Down.
- **Outside-click handlers**: use `e.composedPath()`, not `e.target.closest()`. A button that redraws its own label has left the page by the time `document` hears the click (`isTapOutsideDrawer()`, ui/sidebar.js).
- **Page tabs follow Page Order**: `pageTabOrder()` (`core/pageTabs.js`) gives the tab order and `_applyPageTabOrder()` (main.js) moves the buttons. The tabs are found by `data-page`, never by DOM position.

## Teacher extras (free for now; one line each in FEATURE_MIN_TIER makes them Pro)
- **School logo** (`state.headerLogo`, `HEADER_LOGO`): redrawn by `printableWatermark()` at up to 600 px; prints top left of the first page of each set (`logoSizeMM()`), preview `.head-logo`.
- **Versions A to D** (`window.exportVersions()`, `VERSIONS`): four worksheets labelled VERSION A–D, answer key always included.
- **Mark labels / Band guide** switches (`settings.showMarks`, `showBandGuide`): student sheets; teacher copies keep marks.
- **Written criteria** (`core/marks.js` `criteriaOfMarks()`): levels from the ticked lines, for 3+ mark questions with no `guide`.
- **Marking guidelines PDF** (`drawGuidelines()`, `settings.guidelinesPdf`, `MARKING_GUIDES`, Stage 6).
- **Checked note** on the answer key: `core/checked.js`. No NESA wording.

## Adding a New Setting
1. Add default to `state.settings` in `core/state.js`
2. Add read in `syncSettingsFromDOM()`
3. Add restore in `applyStateToDOM()`
4. Add DOM control in `puzzle-suite.html`
5. Add update function in `main.js`; add it to the `window._puzzleApp` object (propagates to `window.fnName` automatically)
6. Call in init sequence in `main.js` (after `applyStateToDOM`)
7. If affects PDF, pass via `cfg` (which is `state.settings`) or add to `buildCtx()` return

## Adding a New PDF Page Type
The live page types are the three difficulty bands, the answer key, the
blank working page, the worked-answers copy (Pro), and the optional formula sheet. To add another:
1. Add/extend a renderer in `renderers/` for the HTML preview
2. Add a drawer in `pdf/pdfDrawXxx.js` (see `pdfDrawFormulas.js` as the model)
3. Register it in the `pdfExport.js` page loop
4. Add it to the page-order list in `ui/pageOrder.js`
5. Head it with `drawPageHead()` (running head unless it is the set's first page)

## Deployment
GitHub Actions (`.github/workflows/deploy.yml`) auto-deploys on every push to `main`:
1. lint + `node --test` + CSS check + `npm run check:regression` (the PDF/preview sweep, about
   a minute), and the contrast check (both also run on every PR) → `bash build.sh` (writes
   `dist/`) → verify `dist/` → deploy it to GitHub Pages
2. **Only runtime files are published** (`dist/`: stamped `puzzle-suite.html`,
   `index.html`, `puzzle-suite.css`, `bundle.js`, `.nojekyll`). Internal docs, source
   modules, tests, and `stripe-worker/` are deliberately NOT deployed — when adding a
   new runtime asset, copy it into `dist/` in `build.sh` and add it to the "Verify
   deployable files" list in `deploy.yml`.
3. `index.html` redirects `/` → `puzzle-suite.html` for a clean entry URL

The Cloudflare Worker (`stripe-worker/`) is deployed by its own workflow, `.github/workflows/deploy-worker.yml` (which runs `stripe-worker/deploy-ci.sh`), when the worker or `payments/config.js` changes on `main`, and by hand from the Actions tab. It does nothing until the Cloudflare secrets exist. The one-time setup, including sign-in, is `stripe-worker/SETUP.md`; the reference is `stripe-worker/README.md`.

## Roadmap / Known Tech Debt
Recommended follow-ups from the 2026-06 technical audit, not yet done:

- **PDF layout tests**: `drawQuestionPage()` (`pdf/pdfExport.js`, ~370 lines) is
  the largest untested function. Extract the per-set drawing loop so it can run
  DOM-free under Node jsPDF, then golden-test page counts for fixed seeds.
- **Decompose `drawQuestionPage()`** into header/measure/placement/meta-row
  helpers once the tests above exist.
- **Stripe**: the free monthly export cap is a soft KV counter (not atomic) and
  anonymous ids are only IP-rate-limited when minted; for a hard guarantee move
  the counter to a Durable Object.
