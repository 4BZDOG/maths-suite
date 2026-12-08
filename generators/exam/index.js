// =============================================================
// generators/exam/index.js
// Exam-style question variants modelled on the school's Stage 4
// (Year 7 / Year 8) and Year 9 / Year 10 Core assessment tasks. Each module exports
//   EXAM_OPS = { [topic]: { [subOpKey]: { fn, exclusive } } }
//   fn(rng, diff, { stage }) → { clue, answer, answerDisplay?, worked? } | null
//   exclusive: true  → a sub-op key only these modules implement (listed in
//                      subOps.js); fn must succeed at Easy, Medium and Hard.
//   exclusive: false → an extra variant of an existing sub-op; used
//                      EXAM_SHARE of the time that op is picked, and a null
//                      falls back to the topic's own generator.
// Wired into generateMathsQuestions() in ../mathsQuestionGen.js.
// =============================================================

import { EXAM_OPS as NUMBER } from './number.js';
import { EXAM_OPS as ALGEBRA } from './algebra.js';
import { EXAM_OPS as MEASUREMENT } from './measurement.js';
import { EXAM_OPS as FINANCE } from './finance.js';
import { EXAM_OPS as STATISTICS } from './statistics.js';
import { EXAM_OPS as PROBABILITY } from './probability.js';
import { EXAM_OPS as DATASETS } from './datasets.js';
import { EXAM_OPS as TRIGONOMETRY } from './trigonometry.js';

export const EXAM_SHARE = 0.4;

export const EXAM_OPS = {};
for (const mod of [NUMBER, ALGEBRA, MEASUREMENT, FINANCE, STATISTICS, PROBABILITY, DATASETS, TRIGONOMETRY]) {
    for (const [topic, ops] of Object.entries(mod)) {
        EXAM_OPS[topic] = { ...(EXAM_OPS[topic] || {}), ...ops };
    }
}
