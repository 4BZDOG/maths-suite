# Question generator review and refactor plan

*Review of `generators/` at commit `6d14129` (17 December 2026). No code has been changed. The plan below waits for your go-ahead.*

## Summary

The question generators work well and are heavily tested (4,737 tests pass, lint and build are clean), but nearly all of the topic code lives in one file, `generators/mathsQuestionGen.js`, at **16,916 lines**. That file holds all 29 topic generators, around 190 helpers, the page dispatcher and the text clean-up that runs on every question.

The good news is that the file is much less tangled than its size suggests. Almost every helper is used by one topic only, and the public surface is just six exports. That means it can be split into one module per topic by moving code, with no rewriting, and each step can be proved safe with a snapshot test that checks every question comes out byte-for-byte the same.

**Recommended first step:** add that snapshot test (about 3 seconds to run), then delete four dead helpers and fix a depth-guard bug. Nothing else moves until that safety net is in place.

## What is there now

| File | Lines | Role |
|---|---|---|
| `generators/mathsQuestionGen.js` | 16,916 | 29 topic generators, their helpers, `GENERATORS` / `TOPIC_MAP`, the dispatcher and post-processing |
| `generators/exam/*.js` (21 files) | 11,235 | Exam-style variants, keyed `EXAM_OPS[topic][opKey]`, merged in `exam/index.js` |
| `generators/subOps.js` | 422 | Sub-op metadata (keys, labels, stages, outcomes) |
| `generators/genUtils.js` | 173 | PRNG, `ri`/`rc`/`rcFresh`, verb pools, `mcq()` |
| `generators/formulaHints.js` | 66 | Table-driven formula hints |
| `generators/repeatKey.js` | 52 | Maths key used to stop repeats on a page |

**Public API** (all that the rest of the app uses): `generateMathsQuestions`, `generateSetBands`, `SUB_OPS`, `ALL_SUBTOPICS`, `questionFamily`, `noWorkingField`. Callers are `main.js`, `pdf/pdfExport.js`, `core/state.js`, 64 test files and `tools/make-pdf-fixtures.mjs`.

**Size by topic** (lines owned by each topic inside the big file, helpers included):

| Topic | Lines | Topic | Lines |
|---|---|---|---|
| Trigonometry | 1,172 | Volume | 502 |
| Algebra | 1,128 | Non-linear Relationships | 485 |
| Statistics | 984 | Variation & Rates of Change | 475 |
| Equations | 944 | Data Classification and Visualisation | 424 |
| Financial Maths | 921 | Ratios & Rates | 414 |
| Linear Relationships | 902 | Fractions, Pythagoras | 352 each |
| Indices | 820 | Percentages | 337 |
| Properties of Geometrical Figures | 711 | Decimals | 312 |
| Probability | 710 | Time | 289 |
| Integers | 644 | Polynomials, Algebraic Indices, Functions, Length | 240–245 |
| Rounding | 641 | Networks, Logarithms | 170–179 |
| Shared geometry engine (Geometry, Area, Properties) | ~1,000 | Dispatcher and post-processing | ~450 |

The largest single functions are `genTrigonometry` (969 lines), `genIndices` (803), `genProbability` (710), `genLinear` (656) and `_genGeometryCore` (567).

**Coupling between topics is low.** Only 19 top-level helpers are used by more than one topic:

- the geometry engine (`genGeometry`, `_genGeometryCore`, `_genGeometryS5Op`, `_circleQuestion`, `_geoUnit`, `_algTerm`, `_algExpr`), shared by Geometry, Area and Properties of Geometrical Figures;
- `_filterTypes` / `_pickType` (10 topics);
- surds (`_surd`, `_surdStr`), Pythagorean triples (`EASY_TRIPLES`), line strings (`_linEqStr`), `_nearTie`, algebra variable pools (`ALGEBRA_VARS`, `SUBST_PAIRS`, `_solveVerbsFor`), `_unitFor`, `scaledDecimal`.

Everything else belongs to exactly one topic, so it can move with that topic.

## Problems found

### 1. One file is too big to work in
At 16,900 lines, the file is hard to navigate, slow for editors and tools, and every change to any topic touches the same file, which makes reviews and merge conflicts worse. `CLAUDE.md` still describes it as "~9,700 lines", so the docs have drifted too.

### 2. Each topic chooses its operation in its own way
The dispatcher already picks one sub-op per question and calls `gen(rng, diff, [key], opts)`. Inside, though, the topics use at least four patterns to turn that key back into code:

- an op pool with an `OP_MAP` (`genIntegers`);
- `_filterTypes` / `_pickType` index maps (10 topics);
- a table of thunks (`genAlgebra`'s `DEDICATED`);
- a Stage 4 / Stage 5 split with a weighted coin flip (`genStatistics`, `genGeometry`, `genFinancial`).

Because the dispatcher always sends exactly one key, the weighting and the `allowedOps == null` branches (37 places) are now dead code. Each topic is really a `switch` on the key, buried in a long function. The exam modules already use the cleaner shape, `{ [opKey]: { fn } }`, so the codebase has two models for the same idea.

### 3. A depth guard that never fires (bug)
`genDecimals`, `genFractions` and `genPercentages` take `(rng, diff, allowedOps, _depth = 0)`, but the dispatcher calls every generator with an options object as the fourth argument. So `_depth` is `{ showFormulas, stage, includePath }`, `_depth > 20` is always false, and `_depth + 1` becomes the string `"[object Object]1"`. The recursion limit on those three topics is switched off. It rarely matters because a retry usually succeeds, but a bad run would end in a stack overflow that the dispatcher's `try/catch` quietly swallows.

### 4. Four different retry styles, some unbounded
Generators retry a rejected draw by:

- calling themselves with no limit (`genTrigonometry` 12 times, `genVariation` 10, `genRatiosRates` 5, `genProbability` 3, several `_gen…` helpers);
- calling themselves with `_depth + 1` (statistics, finance, geometry, stem-and-leaf);
- a local `for (let t = 0; t < 40; t++)` loop (16 places);
- the dispatcher's own attempt budget.

A single `retry(fn, limit)` helper would make every retry bounded and easy to see.

### 5. The dispatcher mixes three jobs
`generateMathsQuestions` (195 lines) does topic planning and sub-op selection, page variety (shapes, families, repeat keys, the reserve pool), and text clean-up of each question (`tidyMath`, `endPunct`, articles, constraint tags, stated rounding, decimal places, units). The clean-up and variety rules are pure functions that deserve their own modules and unit tests, but today they are reachable only through a full generation run.

### 6. Formula hints are applied in two ways
`formulaHints.js` adds hints from a table after generation, but the statistics, finance and geometry generators also read `opts.showFormulas` inline (27 places) for the six older hint groups. One table-driven path would be simpler.

### 7. Topic facts are spread across many files
A topic name such as `'Variation & Rates of Change'` is a string key in seven files: `GENERATORS`, `TOPIC_MAP` and `ROUNDING_TOPICS` in the big file, plus `subOps.js`, `core/autoTitle.js`, `core/outcomes.js` and `core/formulaSheet.js`. Adding a topic means editing all of them.

### 8. Small helpers are duplicated in the exam modules
Helpers with the same name are defined in several exam files: `sgn` (7 files), `grp`, `fromTry` and `cap` (4 each), `fracTex`, `nz`, `TRIPLES`, `LETTERS` and `EXPAND_VERBS` (3 each), and `gcd` and `par` repeat `genUtils.js`. `_genSpecialProducts` exists in both the main file and `exam/expressions.js`. None of this is a bug, but these belong in a shared helpers module.

### 9. Dead code hidden by the lint rule
`no-unused-vars` ignores any name starting with `_`, so unused helpers are never reported. Four are dead now: `_ok`, `_assocClass`, `_evNum` and `_aBefore`.

### 10. Module-level state
`rcFresh` keeps a module-level `Map` that `resetFresh()` clears once per worksheet. It works, but it means a single generator's output depends on what ran before it in the same process. That matters once topics have their own unit tests.

## What is already good

- Generation is fully deterministic from the seed (checked: two runs over 34,200 questions give identical output).
- Generators return data only (clue, answer, worked line, diagram description). Rendering is already separate (`renderers/`, `pdf/`), and answer checking lives in the tests, so there is no rendering or marking logic to untangle.
- The property tests are strong: they recompute answers from clue text and check variety, coverage and difficulty progression for every sub-op at every difficulty.

What the tests do **not** do is pin exact output, so a move that accidentally changes the random-number order would still pass. That is why the snapshot test comes first.

## Target structure

```
generators/
  index.js                  public API (mathsQuestionGen.js becomes a one-line re-export)
  engine/
    dispatch.js             generateMathsQuestions, generateSetBands: topic plan, op pick, exam share
    variety.js              accept/reject: shapes, families, repeat keys, reserve pool
    postprocess.js          tidyMath, endPunct, articles, constraint tags, stated rounding, dp, units
    registry.js             TOPICS[topic] = { category, roundingNote, ops: { [key]: fn } }
    retry.js                retry(fn, limit)
  shared/
    genUtils.js             (moved, unchanged)
    surds.js  triples.js  lines.js  algebraVars.js  scenes.js  number.js
  topics/
    number/        integers.js decimals.js rounding.js fractions.js percentages.js ratiosRates.js
    algebra/       algebra.js equations.js indices.js algebraicIndices.js linear.js nonLinear.js
                   variation.js polynomials.js logarithms.js functions.js networks.js
    measurement/   geometryEngine.js length.js area.js volume.js time.js pythagoras.js
                   trigonometry.js propertiesOfFigures.js
    statistics/    statistics.js dataViz.js probability.js
    finance/       financial.js
  exam/            (unchanged at first; later sorted by topic)
```

Each topic module exports one object:

```js
export default {
    topic: 'Trigonometry',
    category: 'Trigonometry',        // replaces TOPIC_MAP
    statesRounding: true,            // replaces ROUNDING_TOPICS
    ops: {
        'find-side':  (rng, diff, ctx) => …,
        'sine-rule':  (rng, diff, ctx) => …,
        …
    },
};
```

`ctx` is always `{ stage, includePath, showFormulas }`, the same shape the exam variants use, so a sub-op's core and exam variants can sit side by side in the registry. No topic file should be more than about 1,000 lines. If one is, split it by sub-op group (for example `trigonometry/rightAngled.js` and `trigonometry/nonRightAngled.js`).

## Refactor plan

Every step is a separate, mergeable PR. Steps 0 to 5 must leave the snapshot **byte-for-byte unchanged**. Steps 6 and 7 deliberately change output and re-baseline the snapshot once, on their own.

| Step | Change | Output | Size |
|---|---|---|---|
| 0 | Add `test/generator-snapshot.test.mjs`: every topic × sub-op × difficulty × stage (Stage 4, Stage 5, Stage 5 + Path) × 2 seeds, 12 questions each (34,200 questions, about 3 s). Store one hash per sub-op in a JSON fixture so a failure names the op. Add an `npm run snapshot:update` script. Delete the 4 dead helpers. Update the line counts in `CLAUDE.md`. | Identical | Small |
| 1 | Move post-processing to `engine/postprocess.js` and variety rules to `engine/variety.js`, with direct unit tests for each pure function. | Identical | Small |
| 2 | Move the 19 shared helpers into `generators/shared/`, and the geometry engine into `topics/measurement/geometryEngine.js`. | Identical | Small |
| 3a–3f | Move topics out one strand per PR: Number (6), Statistics & Probability (3), Finance (1), Measurement (7), Algebra core (6), Stage 5 Path (5). Each PR is cut and paste plus imports, and `GENERATORS` imports from the new files. | Identical | Medium, mostly moved lines |
| 4 | Fix the depth-guard bug: give every topic the signature `(rng, diff, allowedOps, ctx)` and replace the 4 retry styles with `retry(fn, limit)`. Output stays the same unless a limit is hit, which the snapshot shows. | Identical | Small |
| 5 | Remove the dead `allowedOps == null` branches and `_filterTypes` / `_pickType` null paths. | Identical | Small |
| 6 | Convert each topic to the `ops: { key: fn }` registry, one strand per PR. A temporary adapter burns the one `rng()` call the old internal `rc(rng, pool)` used, so output stays identical. A final small PR removes the burn and re-baselines the snapshot once. | Changes once, at the end | Medium |
| 7 | Move the inline `showFormulas` checks into `formulaHints.js`, so there is one hint path. | Changes only with hints on | Small |
| 8 | Optional: move shared exam helpers (`sgn`, `grp`, `fromTry`, `fracTex`, …) into `generators/shared/`, and group exam modules by topic. Optional: one topic registry for name, category and rounding, read by `autoTitle`, `outcomes` and `formulaSheet`. | Identical | Medium |

After step 3 the big file holds only the dispatcher. After step 6 it is gone, apart from the re-export shim.

## Risks and how the tests protect behaviour

| Risk | Protection |
|---|---|
| A move silently changes the order of random-number calls, so a seed gives a different worksheet | The step 0 snapshot test fails on any change and names the sub-op. Steps 0–5 must keep it green without updating the fixture. |
| A typed seed no longer reproduces an old worksheet (teachers can lock a seed) | Only steps 6 and 7 change output, each in its own clearly labelled PR. Content changes in this repo already shift seeds between versions, so this is no new promise broken, but it should be noted in the changelog. |
| Circular imports when helpers move | Topic modules import only from `shared/` and never from each other or from `engine/`. The geometry engine is the one shared topic module. Lint and the build catch cycles that break loading. |
| `rcFresh` state leaks between tests once topics are tested alone | Unit tests call `resetFresh()` in `beforeEach`. Longer term, pass the fresh-pick memory in `ctx`. |
| Large diffs that are hard to review | Topic moves are pure cut and paste. `git diff --color-moved` shows them as moves, and the PR description lists every moved symbol. |
| Behaviour that only the property tests cover drifts in steps 6–7 | The full existing suite (recompute, variety, coverage, progression, repeats) must stay green, plus `npm run check:regression` on the PDF output. |

## Baseline

- `npm ci`, `npm run lint -- --max-warnings 0`, `SKIP_SRI=1 bash build.sh`: all clean.
- `npm test`: 4,737 tests, 4,737 pass, 0 fail, 75 s.
- Prototype snapshot over every sub-op: 34,200 questions in about 3.2 s, the same hash on two runs.
