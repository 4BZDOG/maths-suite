// =============================================================
// generators/shared/contexts.js
// What a list of numbers is about. A context is used only when the numbers suit it (no car on a street at 4 km/h,
// no shoe size of 27), and a question that names one gives its answer with the unit.
// =============================================================
import { fixedHU, rc } from '../genUtils.js';
import { dollars, number } from './answers.js';

const cap = (s) => s[0].toUpperCase() + s.slice(1);

// `of` is the short name, `what` says whose numbers they are for a group of n. The numbers run from `lo` to `hi`
// and are at most `spread` apart; `unit` goes on an answer.
const CONTEXTS = [
    { of: 'temperatures (°C)', what: (n) => `the temperatures (°C) at noon on $${n}$ days`, unit: '°C', lo: 6, hi: 42, spread: 22 },
    { of: 'rainfall totals (mm)', what: (n) => `the rainfall totals (mm) on $${n}$ wet days`, unit: ' mm', lo: 1, hi: 90, spread: 90 },
    { of: 'race times (s)', what: (n) => `the times (s) of $${n}$ runners in a race`, unit: ' s', lo: 12, hi: 75, spread: 25 },
    { of: 'travel times (minutes)', what: (n) => `the times (in minutes) that $${n}$ students took to get to school`, unit: ' minutes', lo: 2, hi: 75, spread: 73 },
    { of: 'masses (kg)', what: (n) => `the masses (kg) of $${n}$ dogs`, unit: ' kg', lo: 2, hi: 70, spread: 68 },
    { of: 'leaf lengths (cm)', what: (n) => `the lengths (cm) of $${n}$ leaves`, unit: ' cm', lo: 1, hi: 30, spread: 25 },
    { of: 'speeds (km/h)', what: (n) => `the speeds (km/h) of $${n}$ cars on a street`, unit: ' km/h', lo: 20, hi: 75, spread: 40 },
    { of: 'throwing distances (m)', what: (n) => `the distances (m) that $${n}$ students threw a ball`, unit: ' m', lo: 5, hi: 60, spread: 45 },
    { of: 'test marks', what: (n) => `the marks of $${n}$ students in a test`, unit: '', lo: 5, hi: 100, spread: 80 },
    { of: 'quiz scores', what: (n) => `the scores of $${n}$ teams in a quiz`, unit: '', lo: 1, hi: 40, spread: 39 },
    { of: 'goal totals', what: (n) => `the numbers of goals scored by $${n}$ teams in a season`, unit: '', lo: 2, hi: 70, spread: 60 },
    { of: 'ages', what: (n) => `the ages of $${n}$ people on a bus`, unit: '', lo: 5, hi: 90, spread: 85 },
    { of: 'shoe sizes', what: (n) => `the shoe sizes of $${n}$ students`, unit: '', lo: 3, hi: 13, spread: 10 },
    { of: 'prices (in dollars)', what: (n) => `the prices (in dollars) of $${n}$ books`, unit: '$', lo: 4, hi: 70, spread: 60 },
];
/** Quantities that go below zero and have a decimal place. */
export const CHANGES = [
    { of: 'dawn temperatures (°C)', what: (n) => `the temperatures (°C) at dawn on $${n}$ days in the mountains`, unit: '°C', lo: -8, hi: 12 },
    { of: 'changes in level (cm)', what: (n) => `the changes in the level of a river (cm) on $${n}$ days`, unit: ' cm', lo: -15, hi: 30 },
    { of: 'price changes (in cents)', what: (n) => `the changes in a share price (in cents) over $${n}$ weeks`, unit: ' cents', lo: -20, hi: 25 },
];

/** A context that suits every number in `data`, or null when none does. */
export function contextFor(rng, data) {
    const lo = Math.min(...data), hi = Math.max(...data), fits = CONTEXTS.filter(C => lo >= C.lo && hi <= C.hi && hi - lo <= C.spread);
    return fits.length ? rc(rng, fits) : null;
}

/** "The ages of 7 people on a bus were 12, 15, …." */
export const told = (C, data) => `${cap(C.what(data.length))} were $${data.join(', ')}$.`;

/** The answer pair for v, with the context's unit; a bare list (no context) has none. */
export const inUnits = (C, v) => (C?.unit === '$' ? dollars(v) : number(v, C?.unit ?? ''));

/** The answer pair for v to two decimal places, with the context's unit. */
export function twoPlaces(C, v) {
    const s = fixedHU(v, 2);
    return { answer: s, answerDisplay: C?.unit === '$' ? `$\\$${s}$` : `$${s}$${C?.unit ?? ''}` };
}

/**
 * Asks for `want` (a summary such as "{{concept:mean}}") as a bare list, a labelled list or a story.
 * Returns { clue, C }, where C is the context named in the clue, or null.
 */
export function ask(rng, data, want, { verb = 'Find', are = false, C = contextFor(rng, data) } = {}) {
    const list = `$${data.join(', ')}$`, what = `What ${are ? 'are' : 'is'} the ${want}`;
    if (!C || rng() < 0.35) return { C: null, clue: rc(rng, [`${verb} the ${want} of: ${list}.`, `Determine the ${want} of: ${list}.`, `${what} of ${list}?`]) };
    return { C, clue: rc(rng, [`${told(C, data)} ${verb} the ${want}.`, `${told(C, data)} ${what}?`, `${verb} the ${want} of these ${C.of}: ${list}.`]) };
}
