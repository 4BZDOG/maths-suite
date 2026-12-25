// =============================================================
// generators/topics/statistics/averages.js
// Mean, median, mode, range and interquartile range of a list of numbers.
//   Easy   — one summary of a short list
//   Medium — a longer list that has to be put in order, two modes, or a value missing from a mean
//   Hard   — two summaries compared, algebra in the list, negatives and decimals, a mean that changes
// Averages read from a graph or a table are in generators/exam/averagePictures.js.
// =============================================================
import { fixedHU, rc, ri, round, shuffled } from '../../genUtils.js';
import { retry, RETRY } from '../../shared/retry.js';
import { CHANGES, ask, contextFor, inUnits, told } from './contexts.js';

const sum = (list) => list.reduce((t, v) => t + v, 0);
const ordered = (list) => [...list].sort((a, b) => a - b);
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const middle = (list) => { const s = ordered(list), h = s.length / 2; return Number.isInteger(h) ? (s[h - 1] + s[h]) / 2 : s[Math.floor(h)]; };
const plus = (list) => list.join(' + ');
const MEAN = { group: 'mean-median', text: ' Use $\\overline{x} = \\text{sum} \\div n$.' };

/** n positive whole numbers with the mean m, each within `spread` of it (the last one makes the total right). */
function withMean(rng, n, m, spread, most) {
    const v = times(n - 1, () => m + ri(rng, -spread, spread)), last = m * n - sum(v);
    return last > most || Math.min(last, ...v) < 1 ? null : [...v, last];
}
const different = (rng, n, lo, hi) => {
    const v = new Set();
    while (v.size < n) v.add(ri(rng, lo, hi));
    return [...v];
};
const quartersOf = (list) => { const s = ordered(list), h = Math.floor(s.length / 2); return [middle(s.slice(0, h)), middle(s.slice(-h))]; };
const medianWorked = (data) => {
    const s = ordered(data), h = s.length / 2;
    return Number.isInteger(h) ? `In order: $${s.join(', ')}$; $\\text{median} = (${s[h - 1]} + ${s[h]}) \\div 2 = ${middle(s)}$` : `In order: $${s.join(', ')}$; the middle value is $${middle(s)}$`;
};

// ── Mean and median ──────────────────────────────────────────────────────────
function mean(rng, n, m, spread, most) {
    const data = withMean(rng, n, m, spread, most);
    if (!data || new Set(data).size < 2) return RETRY;
    const { clue, C } = ask(rng, data, '{{concept:mean}}', { verb: rc(rng, ['Find', 'Calculate']) });
    return { formulaHint: MEAN, clue, ...inUnits(C, m), worked: `$\\text{mean} = (${plus(data)}) \\div ${n} = ${m * n} \\div ${n} = ${m}$` };
}
function median(rng, data) {
    const { clue, C } = ask(rng, data, '{{concept:median}}', { verb: rc(rng, ['Find', 'State']) });
    return { clue, ...inUnits(C, middle(data)), worked: medianWorked(data) };
}
function missingValue(rng) {
    const n = ri(rng, 4, 6), m = ri(rng, 5, 25), data = withMean(rng, n, m, Math.max(2, Math.floor(m / 2)), 50);
    if (!data) return RETRY;
    const known = data.slice(0, -1), x = data[n - 1], shown = `$${[...known, '?'].join(', ')}$`, C = contextFor(rng, data);
    const bare = !C || rng() < 0.4;
    return {
        formulaHint: MEAN,
        clue: bare ? rc(rng, [
            `The {{concept:mean}} of ${shown} is $${m}$. Find the missing value.`,
            `Find the missing number if the {{concept:mean}} of ${shown} is $${m}$.`,
            `The {{concept:mean}} of these values is $${m}$: ${shown}. What is the missing value?`,
        ]) : rc(rng, [
            `The {{concept:mean}} of these ${C.of} is $${m}$: ${shown}. Find the missing value.`,
            `These are $${n}$ ${C.of}: ${shown}. The {{concept:mean}} is $${m}$. Find the missing one.`,
        ]),
        ...inUnits(bare ? null : C, x), worked: `$\\text{total} = ${m} \\times ${n} = ${m * n}$; missing value $= ${m * n} - (${plus(known)}) = ${x}$`,
    };
}
// Hard: the gap between the two averages, from an unordered list.
function meanAgainstMedian(rng) {
    const n = rc(rng, [5, 6, 7, 8]), m = ri(rng, 10, 40), data = withMean(rng, n, m, Math.floor(m / 2), 90);
    if (!data || new Set(data).size < n - 1) return RETRY;
    const md = middle(data), gap = Math.abs(m - md), over = m > md ? 'mean' : 'median', C = contextFor(rng, data);
    if (!gap) return RETRY;
    const intro = C ? told(C, data) : `A set of $${n}$ numbers is $${data.join(', ')}$.`, by = inUnits(C, gap);
    const worked = `$\\text{mean} = ${m * n} \\div ${n} = ${m}$; ${medianWorked(data).replace('In order', 'in order')}; the ${over} is greater by $${gap}$`;
    return rng() < 0.5 ? { clue: `${intro} Which is greater, the {{concept:mean}} or the {{concept:median}}, and by how much?`, answer: `${over}, ${by.answer}`, answerDisplay: `the ${over}, by ${by.answerDisplay}`, worked }
        : { clue: `${intro} Find the difference between the {{concept:mean}} and the {{concept:median}}.`, ...by, worked };
}
// Hard: two values in terms of x, so the total gives an equation.
function meanWithX(rng) {
    const n = ri(rng, 4, 6), m = ri(rng, 8, 30), x = ri(rng, 3, 30), add = ri(rng, 0, 6), two = [x, x + add], known = times(n - 2, () => m + ri(rng, -8, 8)), t = sum(two) + sum(known);
    if (t !== m * n || known.some(v => v < 1)) return RETRY;
    const shown = shuffled(rng, [...known.map(String), 'x', add ? `x + ${add}` : 'x']).join(', '), rest = sum(known) + add;
    return {
        formulaHint: MEAN,
        clue: rc(rng, [`The {{concept:mean}} of $${shown}$ is $${m}$. Find the value of $x$.`, `These $${n}$ numbers have a {{concept:mean}} of $${m}$: $${shown}$. Find $x$.`]),
        answer: String(x), answerDisplay: `$x = ${x}$`, worked: `$\\text{total} = ${m} \\times ${n} = ${t}$, so $2x + ${rest} = ${t}$, $2x = ${t - rest}$ and $x = ${x}$`,
    };
}
// Hard: the total before gives the total after one more value.
function oneMore(rng) {
    const n = ri(rng, 5, 7), m = ri(rng, 8, 25), data = withMean(rng, n, m, Math.max(2, Math.floor(m * 0.4)), 50), extra = ri(rng, m + 3, m + 25), after = (m * n + extra) / (n + 1);
    if (!data || !Number.isInteger(after)) return RETRY;
    const C = contextFor(rng, [...data, extra]), back = rng() < 0.5;
    if (!C) return RETRY;
    const worked = `$\\text{total} = ${plus(data)} = ${m * n}$; `;
    return back ? {
        formulaHint: MEAN, clue: `${told(C, data)} One more value is included, and the {{concept:mean}} becomes $${after}$. Find the new value.`,
        ...inUnits(C, extra), worked: `${worked}new total $= ${after} \\times ${n + 1} = ${after * (n + 1)}$, so the new value is $${after * (n + 1)} - ${m * n} = ${extra}$`,
    } : {
        formulaHint: MEAN, clue: `${told(C, data)} One more value, $${extra}$, is included. By how much does the {{concept:mean}} go up?`,
        ...inUnits(C, after - m), worked: `${worked}before $= ${m * n} \\div ${n} = ${m}$; after $= (${m * n} + ${extra}) \\div ${n + 1} = ${after}$; the mean goes up by $${after - m}$`,
    };
}

export function genMeanMedian(rng, diff) {
    const kinds = {
        Easy: [() => mean(rng, ri(rng, 3, 5), ri(rng, 3, 14), 6, 25), () => median(rng, ordered(times(rc(rng, [3, 5, 7]), () => ri(rng, 1, 30))))],
        Medium: [() => mean(rng, ri(rng, 5, 8), ri(rng, 6, 35), 9, 60), () => missingValue(rng), () => median(rng, times(rc(rng, [6, 8]), () => ri(rng, 3, 40)))],
        Hard: [() => meanAgainstMedian(rng), () => meanWithX(rng), () => oneMore(rng)],
    }[diff], make = rc(rng, kinds), q = retry(make, 300);
    return q && { ...q, exact: true };
}

// ── Mode and range ───────────────────────────────────────────────────────────
/** One value `reps` times among n others that appear once, in any order. */
const repeated = (rng, reps, n, hi) => {
    const [m, ...others] = different(rng, n + 1, 1, hi);
    return { m, data: shuffled(rng, [...others, ...times(reps, () => m)]) };
};
function mode(rng, reps, n, hi, sorted) {
    const { m, data: mixed } = repeated(rng, reps, n, hi), data = sorted ? ordered(mixed) : mixed;
    const { clue, C } = ask(rng, data, '{{concept:mode}}', { verb: rc(rng, ['Find', 'State', 'Identify']) });
    return { clue, ...inUnits(C, m), worked: `$${m}$ appears ${reps === 2 ? 'twice' : 'three times'}, more often than any other value, so the mode is $${m}$` };
}
function twoModes(rng) {
    const [a, b, ...rest] = different(rng, ri(rng, 6, 7), 1, 30), data = shuffled(rng, [a, a, b, b, ...rest]), [p, q] = ordered([a, b]), C = contextFor(rng, data);
    return {
        clue: C ? rc(rng, [`${told(C, data)} The data has two modes. Find both.`, `Find the two modes of these ${C.of}: $${data.join(', ')}$.`]) : `These numbers have two modes. Find both of them: $${data.join(', ')}$.`,
        answer: `${p}, ${q}`, answerDisplay: `${inUnits(C, p).answerDisplay} and ${inUnits(C, q).answerDisplay}`, worked: `$${p}$ and $${q}$ each appear twice; every other value appears once`,
    };
}
function range(rng, data) {
    const { clue, C } = ask(rng, data, '{{concept:data range}}', { verb: rc(rng, ['Find', 'Calculate']) }), hi = Math.max(...data), lo = Math.min(...data);
    return hi === lo ? RETRY : { clue, ...inUnits(C, hi - lo), worked: `$\\text{range} = ${hi} - ${lo} = ${hi - lo}$` };
}
// Hard: negative numbers with a decimal place, held as whole tenths so the subtraction is exact.
function rangeAcrossZero(rng) {
    const C = rc(rng, CHANGES), n = ri(rng, 7, 9), t = shuffled(rng, different(rng, n, C.lo * 10, C.hi * 10)), hi = Math.max(...t), lo = Math.min(...t), say = (v) => fixedHU(v / 10, 1);
    if (lo >= 0 || hi <= 0) return RETRY;
    const { clue, C: named } = ask(rng, t.map(say), '{{concept:data range}}', { verb: rc(rng, ['Find', 'Calculate']), C });
    return { clue, answer: say(hi - lo), answerDisplay: `$${say(hi - lo)}$${named?.unit ?? ''}`, worked: `$\\text{range} = ${say(hi)} - (${say(lo)}) = ${say(hi - lo)}$` };
}
function modeAndRange(rng) {
    const { m, data } = repeated(rng, 3, ri(rng, 6, 8), 40), r = Math.max(...data) - Math.min(...data);
    const { clue, C } = ask(rng, data, '{{concept:mode}} and the {{concept:data range}}', { are: true });
    return {
        clue, answer: `${m}, ${r}`, answerDisplay: `mode ${inUnits(C, m).answerDisplay}, range ${inUnits(C, r).answerDisplay}`,
        worked: `$${m}$ appears three times, the most often; $\\text{range} = ${Math.max(...data)} - ${Math.min(...data)} = ${r}$`,
    };
}
// Hard, in reverse: a value that is unknown is either the new largest or the new smallest.
function rangeWithX(rng) {
    const data = different(rng, ri(rng, 4, 5), 12, 50), hi = Math.max(...data), lo = Math.min(...data), r = hi - lo + ri(rng, 2, 9), a = hi - r, b = lo + r, one = rng() < 0.4, big = rng() < 0.5;
    if (a < 1) return RETRY;
    const shown = shuffled(rng, [...data.map(String), 'x']).join(', ');
    return one ? {
        clue: `The {{concept:data range}} of $${shown}$ is $${r}$, and $x$ is the ${big ? 'largest' : 'smallest'} number. Find $x$.`,
        answer: String(big ? b : a), answerDisplay: `$x = ${big ? b : a}$`, worked: big ? `The smallest number is $${lo}$, so $x - ${lo} = ${r}$ and $x = ${b}$` : `The largest number is $${hi}$, so $${hi} - x = ${r}$ and $x = ${a}$`,
    } : {
        clue: rc(rng, [`The {{concept:data range}} of $${shown}$ is $${r}$. Find the two possible values of $x$.`, `Find both possible values of $x$ if $${shown}$ has a {{concept:data range}} of $${r}$.`]),
        answer: `${a}, ${b}`, answerDisplay: `$x = ${a}$ or $x = ${b}$`, worked: `Without $x$ the range is only $${hi} - ${lo} = ${hi - lo}$, so $x$ is the smallest, $${hi} - ${r} = ${a}$, or the largest, $${lo} + ${r} = ${b}$`,
    };
}

export function genModeRange(rng, diff) {
    const kinds = {
        Easy: [() => mode(rng, 2, 3, 15, true), () => range(rng, times(ri(rng, 4, 6), () => ri(rng, 1, 25)))],
        Medium: [() => mode(rng, ri(rng, 2, 3), ri(rng, 5, 7), 40), () => range(rng, times(ri(rng, 6, 9), () => ri(rng, 3, 60))), () => twoModes(rng)],
        Hard: [() => modeAndRange(rng), () => rangeAcrossZero(rng), () => rangeWithX(rng)],
    }[diff], q = retry(rc(rng, kinds), 100);
    return q && { ...q, exact: true };
}

// ── Interquartile range ──────────────────────────────────────────────────────
// The median is left out of both halves when the number of values is odd (test/topics/statistics.test.mjs).
export function genIqr(rng, diff) {
    const q = retry(() => {
        const data = diff === 'Easy' ? ordered(different(rng, 7, 1, 40)) : times(diff === 'Medium' ? 8 : rc(rng, [10, 11, 12]), () => ri(rng, 3, diff === 'Medium' ? 45 : 70)), [q1, q3] = quartersOf(data), gap = round(q3 - q1, 1);
        if (gap <= 0) return RETRY;
        const { clue, C } = ask(rng, data, rc(rng, ['{{concept:interquartile range}}', '{{concept:IQR}}']), { verb: rc(rng, ['Find', 'Calculate']) });
        return { clue, ...inUnits(C, gap), worked: `${diff === 'Easy' ? '' : `In order: $${ordered(data).join(', ')}$; `}$Q_1 = ${q1},\\; Q_3 = ${q3},\\; \\text{IQR} = ${q3} - ${q1} = ${gap}$` };
    }, 60);
    return q && { ...q, exact: true };
}
