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
// Several modules may extend the same key: their entries are composed (below).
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
import { EXAM_OPS as INDICES } from './indices.js';
import { EXAM_OPS as EXPRESSIONS } from './expressions.js';
import { EXAM_OPS as EQUATIONS } from './equations.js';
import { EXAM_OPS as LINEAR } from './linear.js';
import { EXAM_OPS as MENSURATION } from './mensuration.js';
import { EXAM_OPS as NONLINEAR } from './nonlinear.js';
import { EXAM_OPS as GEOMETRY } from './geometry.js';
import { EXAM_OPS as SURFACE } from './surface.js';
import { EXAM_OPS as THIN } from './thin.js';
import { EXAM_OPS as INQUIRY } from './inquiry.js';
import { EXAM_OPS as STAGE5EXTRA } from './stage5extra.js';
import { EXAM_OPS as EXTENSION } from './extension.js';
import { EXAM_OPS as NETS } from './nets.js';
import { EXAM_OPS as COMPOUND } from './compound.js';
import { EXAM_OPS as VIEWS } from './views.js';
import { EXAM_OPS as DISPLAYS } from './displays.js';
import { EXAM_OPS as JOURNEYS } from './journeys.js';
import { EXAM_OPS as RATIOPICTURES } from './ratioPictures.js';
import { EXAM_OPS as FRACTIONPICTURES } from './fractionPictures.js';
import { EXAM_OPS as PERCENTPICTURES } from './percentPictures.js';
import { EXAM_OPS as CHANCEPICTURES } from './chancePictures.js';
import { EXAM_OPS as AVERAGEPICTURES } from './averagePictures.js';
import { EXAM_OPS as SPREADPICTURES } from './spreadPictures.js';
import { EXAM_OPS as TRENDPICTURES } from './trendPictures.js';
import { EXAM_OPS as ALGEBRAPICTURES } from './algebraPictures.js';
import { EXAM_OPS as PRODUCTPICTURES } from './productPictures.js';
import { EXAM_OPS as EQUATIONPICTURES } from './equationPictures.js';
import { EXAM_OPS as QUADRATICPICTURES } from './quadraticPictures.js';
import { EXAM_OPS as PAIRPICTURES } from './pairPictures.js';
import { EXAM_OPS as INEQUALITYPICTURES } from './inequalityPictures.js';
import { EXAM_OPS as PATTERNPICTURES } from './patternPictures.js';
import { EXAM_OPS as LINEPICTURES } from './linePictures.js';
import { EXAM_OPS as FACTORPICTURES } from './factorPictures.js';
import { EXAM_OPS as POWERPICTURES } from './powerPictures.js';
import { EXAM_OPS as SQUARECUBEPICTURES } from './squareCubePictures.js';

export const EXAM_SHARE = 0.4;

// Two modules may add variants to the same topic / sub-op key. Rather than the
// later module silently replacing the earlier one, the entries are composed:
// each call tries the variants in a random order and returns the first that
// produces a question. Composed with an exclusive entry, the result stays
// exclusive (that entry's fn succeeds at every difficulty).
function compose(a, b) {
    return {
        exclusive: !!(a.exclusive || b.exclusive),
        fn(rng, diff, ctx) {
            const order = rng() < 0.5 ? [a, b] : [b, a];
            for (const e of order) {
                const q = e.fn(rng, diff, ctx);
                if (q) return q;
            }
            return null;
        },
    };
}

export const EXAM_OPS = {};
for (const mod of [NUMBER, ALGEBRA, MEASUREMENT, FINANCE, STATISTICS, PROBABILITY, DATASETS, TRIGONOMETRY,
    INDICES, EXPRESSIONS, EQUATIONS, LINEAR, MENSURATION, NONLINEAR, GEOMETRY, SURFACE, THIN, INQUIRY, STAGE5EXTRA,
    EXTENSION, NETS, COMPOUND, VIEWS, DISPLAYS, JOURNEYS, RATIOPICTURES, FRACTIONPICTURES, PERCENTPICTURES, CHANCEPICTURES,
    AVERAGEPICTURES, SPREADPICTURES, TRENDPICTURES, ALGEBRAPICTURES, PRODUCTPICTURES, EQUATIONPICTURES, QUADRATICPICTURES, PAIRPICTURES, INEQUALITYPICTURES,
    PATTERNPICTURES, LINEPICTURES, FACTORPICTURES, POWERPICTURES, SQUARECUBEPICTURES]) {
    for (const [topic, ops] of Object.entries(mod)) {
        const merged = EXAM_OPS[topic] || (EXAM_OPS[topic] = {});
        for (const [key, entry] of Object.entries(ops)) {
            merged[key] = merged[key] ? compose(merged[key], entry) : entry;
        }
    }
}
