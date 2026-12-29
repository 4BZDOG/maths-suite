# Stages and planned topics

How the suite knows about NESA stages, and how a stage goes from "mapped" to
"makes worksheets". Notes on what each planned focus area's questions should
cover are in one file per stage:

- [Stage 1 (Years 1–2)](stage-1.md)
- [Stage 2 (Years 3–4)](stage-2.md)
- [Stage 3 (Years 5–6)](stage-3.md)
- [Stage 6 (Years 11–12)](stage-6.md): courses instead of one stage list

## Where each piece lives

| Piece | File | What it holds |
|---|---|---|
| Stage table | `core/stages.js` | One row per stage, in order: label, years, code prefix, `hasPath`, `reviewStage`, `hasCourses`. Every stage check in the app reads it. |
| Stage 6 courses | `core/senior.js`, `core/focusAreasSenior.js`, `core/outcomesSenior.js` | The courses for Year 11 and Year 12, their areas of study, focus areas and outcomes. `state.course` holds the pick. |
| Stage selector | `puzzle-suite.html` | One radio per row of the stage table, in the same order (`test/stages.test.mjs` fails if they differ). |
| Outcomes | `core/outcomes.js`, `core/outcomesPrimary.js` | `STAGE_OUTCOMES[stage]`: each code, its focus area and statement. Stages 1 to 3 are in `outcomesPrimary.js`. |
| AC codes | `core/acara.js` | `NESA_TO_AC`: every NESA code needs an entry (`[]` when uncoded). Stages 1 to 3 are `[]` until the Year 1–6 descriptors are added. |
| Live topics | `core/outcomes.js` | `STAGE_TOPICS[stage]`: topics that generate questions. Stage 6 reads its list from `core/focusAreasSenior.js`. |
| Planned focus areas | `core/focusAreas.js` | `FOCUS_AREAS[stage]`: each focus area's name, strand, codes and sub-topics. Rows with `topic: null` show greyed out in the sidebar. |
| Question types | `generators/subOps.js` | `SUB_OPS`: an op with no `stages` list is offered in Stage 4 and Stage 5 only (`DEFAULT_OP_STAGES`), so a new stage never picks up Stage 4 ops by accident. |

A stage with no live topics shows a syllabus outline: a note under the stage
selector, then its focus areas in grey with no tick boxes. A row opens to list
its outcomes and sub-topics. The controls that choose, make or print questions
are hidden (`.no-questions` in the CSS), and the preview is empty. Ticked Stage 4 or 5 topics are
kept while a teacher looks at it, so coming back finds them still ticked.

## Adding a stage (Early Stage 1 …)

1. Add a row to `STAGES` in `core/stages.js` and a radio to the selector in `puzzle-suite.html`.
2. Add its outcomes to `STAGE_OUTCOMES` and an empty `STAGE_TOPICS` entry.
3. Add each code to `NESA_TO_AC` (`[]` if not mapped yet).
4. List its focus areas in `FOCUS_AREAS` with `topic: null`.
5. Write `docs/stages/stage-N.md` with one `##` section per focus-area id.
6. If it has review content from an earlier stage or Path content, set `reviewStage` or `hasPath`.

`test/stages.test.mjs` checks steps 1 to 5 against each other.

## Building a planned focus area

1. Read its section in the stage's notes and check its sub-topics, and which of
   them sit in part A or part B, against the focus-area page on
   curriculum.nsw.edu.au. The sub-topics here were drafted from the syllabus
   content groups and have not been split into A and B.
2. Add a topic to `SUB_OPS` with one op per sub-topic (or per question kind),
   each with `stages: ['Stage 2']` (or `['Stage 1']`, `['Stage 3']`) and its outcome code.
   Name the stages on every op: the default covers Stages 4 and 5 only.
3. Add its generator under `generators/topics/` and register it in
   `generators/topics/index.js` (append at the end: the order is part of a
   seed's output).
4. Add the topic to `STAGE_TOPICS[stage]`, `TOPIC_STRAND_MAP`, `TOPIC_META`
   (main.js) and the friendly-name table (`core/autoTitle.js`).
5. Set `topic` on its `FOCUS_AREAS` row to the new topic key. The greyed row
   then leaves the sidebar and the live topic shows in its place.
6. The usual generator rules apply (CLAUDE.md): Easy, Medium and Hard differ in
   kind, at least 12 distinct questions per option and difficulty, six clue
   shapes, a worked line on every question, and `npm run snapshot:update` for
   the new sub-ops.

The grade guide at the foot of each question page (`core/spectrum.js`) has two sets of
wording: Stages 1 and 2 (no grades) and Stages 3 to 5. Early Stage 1 must join the first:
Kindergarten reports have no A to E grades.
