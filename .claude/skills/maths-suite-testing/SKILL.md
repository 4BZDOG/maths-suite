---
name: maths-suite-testing
description: Automated verification skill for the Maths Suite procedural worksheet generator, KaTeX browser preview, SVG diagram engine, Formula Reference Sheet, PDF exporter, and sidebar UI. Run after any template, styling, curriculum, or layout change before declaring work complete.
---

# Maths Suite Testing & Verification Skill

You are verifying changes to **Maths Suite**, a procedural NESA Stage 4 / Stage 5 (Core & Path) worksheet generator with a live KaTeX browser preview and PDF export.

**Rule:** Never claim a fix is complete based only on reading code or running a single seed. You MUST execute all applicable stages below against **multi-seed batch exports** (minimum 10 sets per mode) and confirm zero regressions.

**Where each check lives.** This repo is JavaScript, so the Python tools in the original notes (pytest, PyMuPDF) are replaced by these runners:

| Command | What it runs |
|---|---|
| `npm test` | every `node --test` correctness test under `test/` (about 4,600 tests) |
| `npm run check:regression` | the output sweep (`test/regression/`): 99 random and fixed exports, about 53,000 questions, about 3,000 pages |
| `npm run lint` | ESLint, with `--max-warnings 0` as CI runs it |
| `npm run check:css` | CSS parse, and the shared shell tokens against `DESIGN.md` |
| `npm run check:contrast` | builds with `SKIP_SRI=1`, then checks light and dark contrast in Chromium (Playwright) |

In each stage below, a bullet ends with where it is checked: **sweep** `check` (a finding named in `tools/regression-sweep.mjs`), **test** `file`, or **open** (not automated yet). A defect the sweep finds but nobody has fixed is recorded in `test/regression/known-failures.json` with its owner. A new finding fails the run, and an entry that no longer occurs also fails it, so the list stays honest.

---

## Stage 0: Discover Project Entry Points
Before running tests, locate in the repository:
1. Question template definitions & parameter generators: `generators/subOps.js` (the op table), `generators/mathsQuestionGen.js` (topic generators), `generators/exam/` (exam-style variants)
2. Prompt/answer renderer (`{{concept:...}}`, `{{constraint:...}}`, KaTeX formatting): `renderers/htmlUtils.js` (`formatClue`), `renderers/katexRender.js`, `renderers/problemSet.js`, `renderers/keys.js`
3. Formula Reference Sheet builder: `core/formulaSheet.js`
4. HTML/CSS/SVG layout & PDF export pipeline: `renderers/diagramPrims.js`, `renderers/diagramSVG.js`, `pdf/pdfExport.js`, `pdf/pdfHelpers.js`, `pdf/pdfPrims.js`, `puzzle-suite.css`
5. Existing test runners: see the table above

---

## Stage 1: Schema, Curriculum & Template Lints (Static)

Run a static audit across **all** question templates and formula cards. Here the templates are the sub-op table and the outcome maps.

- [ ] **Outcome Tags Present & Valid:**
  - Every template has a NESA outcome and an ACARA code (`core/acara.js` maps NESA codes to AC codes). **Time** ops carry `outcome: null` by design: they are Stage 3 content with no chip (see CLAUDE.md). Do not report that as a failure. → **test** `subops-schema.test.mjs`, `acara.test.mjs`
  - Stage 4 sets ONLY sample `MA4-*` templates (no Stage 5 box-plot skewness, coordinate distance, surds, or compound interest). → **test** `stage5-syllabus.test.mjs`; the Stage 4 formula cards → **sweep** `formula-card`
  - Stage 5 Core-only sets ONLY sample `MA5-*-C-*` templates (no `-P-` Path outcomes). → **test** `stage5-syllabus.test.mjs`, `subops-schema.test.mjs`
  - Divisibility tests are tagged under integer/number outcomes, **not** `INDICES`. → **test** `tags.test.mjs` (divisibility only; primes and HCF/LCM also carry an indices tag, which this skill does not cover)
- [ ] **No Raw Markup / Broken Escapes in Templates:**
  - Zero raw `<b>`, `<strong>`, `<mark>`, or legacy colour-matching keyword regexes. → **test** `semantic-clues.test.mjs`
  - Zero literal escapes (`\_`), unclosed `{{...}}`, or nested `{{concept:...}}` / `{{constraint:...}}` tags. → **test** `broken-strings.test.mjs`, `semantic-markup.test.mjs`; in the preview, LaTeX commands, HTML tags, `{{` and `+ 0` → **sweep** `raw-token`
  - Unbalanced or misplaced maths delimiters (`60$,000`) → **sweep** `split-delimiter`, and **test** `text-quality.test.mjs`
  - At most **2 semantic tags** per prompt, each $\le 4$ words. → **sweep** `cue-limit`
  - Prompt punctuation lint: no double periods (`..`), no missing spaces before `×` (`4× 3^x`), and no missing period before `Note:`. → `×` spacing **sweep** `raw-token` (missing-space-x); the rest partly **test** `text-quality.test.mjs`; **open** where not confirmed
- [ ] **Formula Reference Sheet Integrity:**
  - Every formula id a template needs exists in the formula registry. → **test** `formula-sheet.test.mjs`
  - Inspect rendered text of **all** formula cards to verify variables/subscripts/exponents were NOT stripped → **sweep** `formula-card`, which checks:
    - `Index Laws`: must contain `m` and `n` (`aᵐ × aⁿ = aᵐ⁺ⁿ`, `aᵐ ÷ aⁿ = aᵐ⁻ⁿ`, `(aᵐ)ⁿ = aᵐⁿ`).
    - `Gradient`: must contain `x₁, x₂, y₁, y₂` (`m = (y₂ − y₁) ÷ (x₂ − x₁)`).
    - `Midpoint and Distance`: must contain `x₁, x₂, y₁, y₂` (never `x − x` or `y + y`).
    - `Percentage`: uses `p% of x = (p ÷ 100) × x` (not `%` as a variable).
    - `Range` cards are disambiguated: the statistics card is **Data Range** (the probability card is **Probability Range**); a bare `Range` fails.
    - Stage 4 sheets exclude Stage 5 formulas (`IQR`, `Compound Interest`, `Depreciation`).

---

## Stage 2: Property-Based Math & Wording Fuzz Tests (500+ Seeds)

Execute each template across **500 random seeds** and assert every invariant below. The sweep draws 20 seeds per mode, and the property tests in `test/topics/audit-invariants.test.mjs` run 1,000 seeds per family, so the seed count is covered between them.

### Mathematical & Physical Validity
- [ ] **Triangle Inequality:** For all 3-side triangles `(a, b, c)`, assert `a + b > c`, `a + c > b`, `b + c > a`. → **sweep** `triangle` (checks the diagram data: general and right triangles)
- [ ] **L-Shaped Perimeters:** Alternating horizontal edges sum identically (`h1 + h2 == h3`) and vertical edges sum identically (`v1 + v2 == v3`). → **sweep** `l-shape` (the six sides split into a horizontal and a vertical L, and the perimeter is their sum)
- [ ] **Equivalent Ratios:** For `a : b = c : ?`, assert `a * ans == b * c`, `a != b`, and scale factor `!= 1`. → **test** `test/topics/audit-invariants.test.mjs`
- [ ] **Ratio Sharing:** Enforce `gcd(parts) == 1` and `len(set(parts)) > 1` (no `5 : 5`). Format answers as quantities with units (`$400, $350, $50` or `40, 20 and 20 cards`), **not** colon ratios (`40:20:20`). → **sweep** `ratio-share` (every part checked; a colon ratio printed as the answer). The last run recorded 44 known findings: 27 ratios not in simplest form (for example `2 : 4`) and 17 equal-part ratios (for example `4 : 4`)
- [ ] **Fractions & Cutting:**
  - Container-fill addition: `0 < frac1 + frac2 <= 1`. → **test** `test/topics/audit-invariants.test.mjs`
  - Rope/material cutting: `piece_length < total_length` (prefer exact integer/clean quotients). → **sweep** `rope-piece` (5 known: "full pieces" questions where the piece equals the rope)
- [ ] **Matchstick / Geometric Patterns:** Shape-1 count must match the named polygon (e.g. `"squares"` → `4` matchsticks for shape 1, `T = 3n + 1`; never `1 square = 6`). → **sweep** `matchstick` (`k` sticks a shape, `2k − 1` for two, and the rule `T = (k − 1)n + 1`)
- [ ] **Rectangles:** Enforce `length >= width`. → **test** `test/topics/audit-invariants.test.mjs`
- [ ] **Unsimplified Zeroes / Redundant Parameters:** Never render `+ 0` in denominators or shifts (e.g. `1/(x + 0)`, `6/(x - 2) + 0`). → **sweep** `raw-token` (`plus-zero`); the last run recorded 2 known findings in a Path question
- [ ] **Realistic Context Bounds:** Heart rates in `50–180 bpm`; no negative physical durations unless explicitly asked. → heart rates and other data contexts → **test** `test/topics/sp-tiering.test.mjs`; negative durations → **open**

### Rounding, Precision & Answer Key Consistency
- [ ] **Half-Up Rounding:** All rounding is half-up on the printed decimal, never float `round()` or `toFixed`. Boundary test `.xx5` cases (`2.385 -> 2.39`, `3.865 -> 3.87`, `5405 -> 5410`). → **test** `test/topics/audit-invariants.test.mjs` (`round()` and `fixedHU` are `ROUND_HALF_UP`); boundary cases **test** `test/rounding-note.test.mjs`
- [ ] **Working Matches Final Answer:** Decimal precision in working steps matches the bold answer (e.g., `3.20` in bold must not say `3.2` in working; `0.20%` must not say `0.2%`). → **sweep** `decimal-mismatch` (83 known: the working drops trailing zeros the bold answer keeps)
- [ ] **No Redundant Precision Prompts:** Never ask `"correct to 1 decimal place"` when the exact answer is an integer (e.g. `70%`). → **sweep** `precision` (8 known in review mode). A rounded answer printed with fewer places than asked is also `precision` (2 known)
- [ ] **Complete Factorisation:** Assert no common numerical/variable factor remains inside any factorised binomial/polynomial (e.g. `2(2x + 1)(y - 6)`, never `(4x + 2)(y - 6)`). → **sweep** `factorisation` (2 known, in Path)
- [ ] **No Corrupted Working Strings:** Assert generated working strings match **zero** occurrences of:
  - Missing `/` in fractions (`41200` for `4/1200`, `785` for `78/5`, `45` for `4/5`). → **open** (needs the source fraction to compare against)
  - Broken circle formula `((D)2)^2` (and if prompt says `(complete the square)`, working must complete the square). → **sweep** `working` for the broken circle. The complete-the-square rule is **open**
  - Raw placeholders (`x1`, `Q_1`, `Q_3`, `\_`, `pi` instead of `π`). → printed-maths placeholders **test** `pdf-latex.test.mjs`, `formula-render.test.mjs`; in the preview **sweep** `raw-token`
  - Double-minus without parens (`--10/` instead of `-(-10)/`). → **sweep** `working`
  - Redundant self-equality (`so x = 13 and x = 13`, `m = -1/3 = -1/3`). → **sweep** `working` for a repeated value (1 known, in Path). The `so x = 13 and x = 13` wording is **open**
- [ ] **Units, Grammar & Multi-Part Answers:**
  - `"Give your answer to the nearest cent"` is **forbidden** unless currency is decimal-cent based (`AUD`, `USD`, `NZD`, `EUR`). Never attach it to `km`, test scores, `JPY`, or `GBP`. → **sweep** `nearest-cent` (with **test** `rounding-note.test.mjs`)
  - Article grammar: `"a "` is forbidden before `8`, `11`, `18`, `80`, `800` (must be `"an 8 mm..."`). → **sweep** `article`
  - Measurement answers include units (`m`, `L`, `°C`, `$`); scalar variable answers (`Find x`) omit units. → **test** `test/topics/audit-invariants.test.mjs`
  - Multi-part prompts (`"Explain the mistake, then..."`, `"Rearrange..., then find..."`, `"Find x, then perimeter"`, `"Convert to 24-hour time, then..."`) include **all** requested parts in the answer key. → Pythagoras rearrangements and Yes/No corrections **test** `test/topics/audit-invariants.test.mjs`; the rest **open**

---

## Stage 3: Set Assembly & Difficulty Calibration (Batch Test)

Generate **10 sets** for every available mode (`Stage 4 All Topics`, `Stage 4 Strands`, `Stage 5 Core`, `Stage 5 Path`, `Stage 4 Review`). The sweep does this with 20 seeds per mode and 5 copies of each set, and reports the sets it checked.

- [ ] **Zero Blank Pages / Exhaustion:** Every generated set contains its full expected page count and non-zero question count per tier. → **sweep** `blank-page` and `near-empty-page`; the last run recorded 1 known finding: a Hard band with one question on its own page
- [ ] **Zero Intra-Set Duplication:** Each set has `len(template_family_ids) == len(questions)`. Never emit the same formula (e.g. `F = 9C/5 + 32`) or same question type twice in one worksheet. → **sweep** `duplicate-template` (the shape of each question, with digits wildcarded). This is a major open defect (1,962 hits in the last run), and it is owned by the thread "Fix issues from external worksheet review"
- [ ] **Header / Content Alignment:** Worksheet title & subtitle (`Stage 4` vs `Stage 5` vs `Path`) match the actual filtered template pool. → **sweep** `pool` (every question is in the stage and Path pool the sheet is headed with). The subtitle text is not in the harness output, so the title itself is **open**
- [ ] **Progressive Fading Enforcement:**
  - `EASY`: `{{concept:...}}` renders with dotted underline; `{{constraint:...}}` renders **bold**. → **test** `preview-semantic.test.mjs`, `pdf-semantic.test.mjs`
  - `MEDIUM`: `{{concept:...}}` stripped to plain text; `{{constraint:...}}` renders **bold**. → same tests
  - `HARD`: **Zero** dotted underlines, **zero** `<b>`/`<strong>`, **zero** colour highlight spans in `.question-card .prompt`. → preview **sweep** `cue-on-hard`; the DOM check is **open**
  - **Answer Key:** **Zero** dotted underlines or leaked `HARD` markup anywhere in the Answer Key question summaries. → **test** `pdf-semantic.test.mjs`

---

## Stage 4: Browser Preview (KaTeX) & Rendered PDF Visual/DOM Audit

The PDF checks read the jsPDF drawing calls from the export (`test/_pdfHarness.mjs`), not the bytes of a rendered PDF file. The browser checks use Playwright against the preview.

**Network:** the preview loads KaTeX from `cdn.jsdelivr.net` and Font Awesome from `cdnjs.cloudflare.com`. If either is blocked, the preview shows raw maths and every browser check fails for the wrong reason. Confirm the hosts are reachable before reading a browser result.

### KaTeX & Browser Preview Checks
- [ ] **Zero Raw LaTeX / Split Delimiters:** Assert rendered browser DOM contains zero literal `$`, `\text`, `\frac`, `\sqrt`, or `.katex-error` elements (catches bugs like `60$,000\text{ m}^2$`). → the preview's text, before KaTeX runs, is checked by **sweep** `raw-token` and `split-delimiter`. The live DOM check is **open**
- [ ] **Missing Glyphs:** Assert standard deviation (`σ`, `σ_A`, `σ_B`), `π`, `√`, `±`, `≠`, `≤`, `≥`, `°` render with valid non-empty glyphs. → PDF fallbacks **test** `pdf-latex.test.mjs`; the DOM check is **open**

### Text Wrapping, Spacing & Overlap Checks
- [ ] **Zero Prompt-to-`Working` Overlaps:** For every question card, assert `promptRect.bottom + 4 <= workingLabelRect.top`. Test specifically with 3–5 line prompts containing superscripts (`x²`, `10¹⁰`). → PDF geometry **sweep** `prompt-on-working` and `text-overlap`. The last run recorded 24 known `text-overlap` findings, where "Working" and other labels collide with the prompt. The DOM rectangle check is **open**
- [ ] **Zero Mid-Token / Mid-Coordinate Wraps:** Wrap all `(x, y)` coordinates, negative decimals (`-14.6`), thousands-separated numbers (`1 430`), hyphenated math terms (`y-intercept`), and radical expressions (`(4 ± 2√19)/6`) in `white-space: nowrap`. Assert no single numeric/coordinate span spans `> 1` line rect (`getClientRects().length == 1`). → **open**. It needs layout measurement in the browser (`nowrap` is set in `renderers/problemSet.js` and `renderers/katexRender.js`). The PDF text positions cannot show it, because a line break at a space drops the space and looks the same as a break inside a token
- [ ] **Independent Column Flow:** Left and right columns stack independently (`flex-direction: column`); assert no stretched empty gap `> 60px` between `Working` and the first dotted line. → **open**
- [ ] **No Truncated Answer Key Cards:**
  - In DOM: assert `el.scrollHeight <= el.clientHeight` and `el.scrollWidth <= el.clientWidth` on all Answer Key cards. → **open**
  - In PDF text: assert no Answer Key explanation is cut short with an ellipsis. → **sweep** `truncated-text` (the last run recorded 5 known findings). Explanations that end mid-clause (`/([=:]|\b(the|is|are|by|of|to|at|so))\s*$/i`) → **open**

### SVG & Diagram Geometry Checks
- [ ] **Zero SVG Label Collisions:** Assert bounding boxes of angle numbers (`16°`, `30°`, `92°`), vertex/line labels (`B`, `Start`, `Port`, `N`, `? km`), and axis labels (`x`, `y`) do not intersect line segments, arcs, or each other. → labels on strokes **sweep** `label-on-line` (confirmed by screenshot; the largest known backlog); labels on each other **sweep** `label-on-label`
- [ ] **Angle & Scale Fidelity:**
  - Parallel lines / sectors / triangles: angles `> 90°` are placed in obtuse sectors and angles `< 90°` in acute sectors (or triangle graphics dynamically reflect obtuse angles). → **test** `diagram-angles.test.mjs` and `diagram-shapes.test.mjs`
  - Non-proportional / static polygon diagrams include `"Not to scale"`. → **test** `diagram-angles.test.mjs`
- [ ] **Off-Origin Coordinate Grids:** When `x = 0` or `y = 0` is off-grid, outer bounding lines must **not** be labelled `x` or `y`. → **test** `diagram-axes.test.mjs`
- [ ] **Histograms vs Column Graphs:** Ungrouped discrete counts (`Number of pets`) render with gaps (column graph / dot plot); histograms are used only for grouped/continuous intervals. → diagram data **sweep** `histogram`; the drawn DOM/SVG check is **open**

### Sidebar UI Checks (When Modifying UI)
- [ ] Only **one** `Regenerate` button exists (in the sticky footer alongside `Export PDF`). → **open**
- [ ] Scroll container bottom padding clears the sticky footer with zero clipped controls peeking behind it. → **open**
- [ ] Subtopic count pills (`0/4`, `2/4`, `4/4`) stay visible across unchecked, indeterminate, and checked states. → **open**
- [ ] Every topic uses a distinct, semantically accurate icon (`Decimals` $\neq$ `Indices`, `Algebraic Indices` $\neq$ `√x`). → **open**
- Contrast for every sidebar control and tab, in light and dark, is checked by **`npm run check:contrast`**.

---

## Reporting Format (Required Output)

After running this skill, report results in this exact format:

```text
MATHS SUITE TEST REPORT
- Mode(s) tested: [Stage 4 / Stage 5 Core / Stage 5 Path / All Topics] (N sets each)
- Stage 1 (Static & Formula Sheet Lint): PASS / FAIL [details]
- Stage 2 (500-Seed Math & Wording Fuzz): PASS / FAIL [seed + template ID]
- Stage 3 (Batch Assembly & Fading):      PASS / FAIL [details]
- Stage 4 (Browser KaTeX, DOM, SVG, PDF): PASS / FAIL [page + question]
- Open checks not run: [list the **open** items above that this change touches]
```

Report the sweep's totals (exports, pages, sets, questions) and its known-failure counts, not only PASS. A PASS that leaves a known defect unlisted is not a PASS.

If **any** check fails, fix the root cause in the generator/renderer and re-run all 4 stages until all checks report `PASS`. Where the change is to the test harness itself, record a defect you are not fixing in `test/regression/known-failures.json` with its owner, and do not edit the generator templates in that change.
