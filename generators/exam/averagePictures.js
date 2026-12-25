// generators/exam/averagePictures.js — the mode, range, mean and median read from a graph, a table or a drawing,
// and averages inside other topics (Statistics, Stage 4, MA4-DAT-C-02). Extra variants of two skills:
//   mode-range  — dot plots, frequency tables, column, line and sector graphs, angles and temperatures
//   mean-median — the same displays, stacks of cubes, side lengths, angles and joined rods

import { ri, rc, pickName, round } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { degrees, number, percent, word } from '../shared/answers.js';
import { closesUp, polygonShape } from '../shared/compoundShapes.js';
import { CATEGORIES, COUNTS, FULL, categoryGraph, columnData, columnGraph, lineData, lineGraph, sector, survey } from '../shared/graphs.js';

const attempt = firstOf(400);
const sum = (list) => list.reduce((t, v) => t + v, 0);
const ordered = (list) => [...list].sort((a, b) => a - b);
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const rangeOf = (list) => Math.max(...list) - Math.min(...list);
const middle = (list) => { const s = ordered(list), h = s.length / 2; return Number.isInteger(h) ? (s[h - 1] + s[h]) / 2 : s[Math.floor(h)]; };
const plus = (list) => list.join(' + ');
const list = (v) => ordered(v).join(', ');
// The position of the one largest value, or -1 when two are equal.
const top = (f) => { const m = Math.max(...f), i = f.indexOf(m); return f.lastIndexOf(m) === i ? i : -1; };
const tenths = (v) => Number.isInteger(round(v * 10, 6));
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ── Things counted for each member of a group ────────────────────────────────
/** 5 or 6 whole-number values with their frequencies `f`; `size` is the smallest and largest group. */
function counts(rng, size, { k = 5, most = 6, least = 1 } = {}) {
    const D = rc(rng, COUNTS), lo = (D.from ?? 0) + ri(rng, 0, 2), at = times(k, (j) => lo + j), f = at.map(() => ri(rng, least, most)), N = sum(f);
    if (D.most && lo + k - 1 > D.most) return null;
    if (N < size[0] || N > size[1] || !f[0] || !f[k - 1]) return null;
    const all = at.flatMap((x, j) => times(f[j], () => x));
    return {
        ...D, at, f, N, all, lo, hi: lo + k - 1, k, mode: top(f), shown: D.shows(N),
        total: plus(at.map((x, j) => `${x} \\times ${f[j]}`)),
        plot: { type: 'dot-plot', essential: true, counts: Object.fromEntries(at.map((x, j) => [x, f[j]])), lo, hi: lo + k - 1, title: D.title },
        table: (cells = {}) => ({ type: 'table', essential: true, head: [D.title, ...at], rows: [['Frequency', ...f.map((x, j) => cells[j] ?? x)]] }),
    };
}
const ASKED = { q: true };

/** Four categories with different numbers in them. */
function sorted(rng) {
    const C = rc(rng, CATEGORIES), names = Object.keys(C.is), f = names.map(() => ri(rng, 1, 11));
    return new Set(f).size < 4 ? null : { ...C, names, f, N: sum(f), mode: top(f) };
}

/** A triangle with whole-number angles; the third has to be worked out. */
function triangle(rng) {
    const a1 = ri(rng, 28, 100), a2 = ri(rng, 28, 100), a3 = 180 - a1 - a2;
    return a3 < 25 || a3 > 110 || new Set([a1, a2, a3]).size < 3 ? null : { a: [a1, a2, a3], diagram: { type: 'triangle-angles', essential: true, a1, a2, a3, missing: 'a3' } };
}

/** A polygon with one side hidden, its lengths in cm. */
function polygon(rng) {
    const n = ri(rng, 4, 5), s = times(n, () => ri(rng, 4, 15)), i = ri(rng, 1, n - 1);
    if (!closesUp(s) || rangeOf(s) < 2 || rangeOf(s) > 8) return null;
    const diagram = polygonShape(s, 'cm', { names: { [i]: '?' } }), at = (j) => diagram.pts[(j + n) % n];
    const square = (j) => { const [p, q, r] = [at(j - 1), at(j), at(j + 1)]; return Math.abs((p[0] - q[0]) * (r[0] - q[0]) + (p[1] - q[1]) * (r[1] - q[1])) < 3; };
    if (times(n, square).some(Boolean)) return null;
    return { s, n, i, known: s.filter((_, j) => j !== i), name: { 4: 'quadrilateral', 5: 'pentagon' }[n], diagram };
}

const MEAN = { group: 'mean-median', text: ' Use $\\overline{x} = \\text{sum} \\div n$.' };
const per = (D) => (D.on ? 'day' : D.group[0]);

// ── Mode and range ───────────────────────────────────────────────────────────
const modeRange = {
    Easy: [
        function modeOfDots(rng) {
            const D = counts(rng, [8, 20]);
            if (!D || D.mode < 0) return null;
            return {
                clue: rc(rng, [`The dot plot shows ${D.shown}. State the {{concept:mode}}.`, `This dot plot shows ${D.shown}. What is the {{concept:mode}}?`]),
                ...number(D.at[D.mode]), worked: `The tallest stack of dots is above $${D.at[D.mode]}$, so the mode is $${D.at[D.mode]}$.`, diagram: D.plot,
            };
        },
        function rangeOfDots(rng) {
            const D = counts(rng, [6, 18], { k: ri(rng, 4, 8), least: 0, most: 5 });
            return D && {
                clue: rc(rng, [`The dot plot shows ${D.shown}. Find the {{concept:data range}}.`, `Use the dot plot to find the {{concept:data range}}. It shows ${D.shown}.`]),
                ...number(D.hi - D.lo), worked: `The largest value is $${D.hi}$ and the smallest is $${D.lo}$: $\\text{range} = ${D.hi} - ${D.lo} = ${D.hi - D.lo}$`, diagram: D.plot,
            };
        },
        function modeOfCategories(rng) {
            const D = sorted(rng);
            if (!D) return null;
            const table = rng() < 0.4;
            return {
                clue: `The ${table ? 'table' : 'column graph'} shows ${D.shows}. What is the {{concept:mode}}?`,
                ...word(D.names[D.mode]), worked: `The largest frequency is $${D.f[D.mode]}$, for ${D.names[D.mode]}. The mode is the category, not its frequency.`,
                diagram: table ? { type: 'table', essential: true, head: ['', ...D.names], rows: [[D.y, ...D.f]] } : categoryGraph(D.y, D.names, D.f),
            };
        },
        function modeOfSectors(rng) {
            const S = survey(rng);
            if (!S) return null;
            const m = top(S.pc), next = ordered(S.pc)[S.k - 2];
            if (m < 0 || S.pc[m] - next < 10) return null;
            return {
                clue: `The sector graph shows the favourite ${S.of} of a group of ${S.who}. State the {{concept:mode}}.`,
                ...word(S.names[m]), worked: `${S.names[m]} has the largest sector, so it was chosen most often.`, diagram: sector(S),
            };
        },
        function rangeOfColumns(rng) {
            const D = columnData(rng);
            if (!D) return null;
            const [lo, hi] = [Math.min(...D.v), Math.max(...D.v)];
            return {
                clue: rc(rng, [`The column graph shows ${D.shows}. Find the {{concept:data range}}.`, `What is the {{concept:data range}} of the values in this column graph? It shows ${D.shows}.`]),
                ...number(hi - lo), worked: `The tallest column is $${hi}$ and the shortest is $${lo}$: $\\text{range} = ${hi} - ${lo} = ${hi - lo}$`, diagram: columnGraph(D),
            };
        },
        function rangeOfLine(rng) {
            const D = lineData(rng);
            if (!D) return null;
            const [lo, hi] = [Math.min(...D.v), Math.max(...D.v)];
            return {
                clue: `The line graph shows ${D.shows}. Find the {{concept:data range}} of the readings.`,
                ...number(hi - lo, D.unit), worked: `The highest reading is $${hi}$ and the lowest is $${lo}$: $\\text{range} = ${hi} - ${lo} = ${hi - lo}$`, diagram: lineGraph(D),
            };
        },
    ],
    Medium: [
        function bothFromTable(rng) {
            const D = counts(rng, [12, 40], { k: ri(rng, 4, 5), most: 12 });
            if (!D || D.mode < 0) return null;
            const m = D.at[D.mode], r = D.hi - D.lo;
            return {
                clue: rc(rng, [`The frequency table shows ${D.shown}. Find the {{concept:mode}} and the {{concept:data range}}.`, `This frequency table shows ${D.shown}. State the {{concept:mode}}, then find the {{concept:data range}}.`]),
                answer: `${m}, ${r}`, answerDisplay: `mode $${m}$, range $${r}$`, worked: `The highest frequency is $${D.f[D.mode]}$, so the mode is $${m}$; $\\text{range} = ${D.hi} - ${D.lo} = ${r}$`, diagram: D.table(),
            };
        },
        function modeAsPercent(rng) {
            const D = counts(rng, [10, 25], { most: 8 });
            if (!D || D.mode < 0 || ![10, 20, 25].includes(D.N)) return null;
            const m = D.at[D.mode], f = D.f[D.mode], p = 100 * f / D.N;
            return {
                clue: `The dot plot shows ${D.shown}. What percentage of the values are equal to the {{concept:mode}}?`,
                ...percent(p), worked: `The mode is $${m}$, with $${f}$ dots out of $${D.N}$: $\\frac{${f}}{${D.N}} \\times 100\\% = ${p}\\%$`, diagram: D.plot,
            };
        },
        function columnFromRange(rng) {
            const D = columnData(rng);
            if (!D) return null;
            const most = rng() < 0.6, x = most ? Math.max(...D.v) : Math.min(...D.v), i = D.v.indexOf(x), rest = D.v.filter((_, j) => j !== i), end = most ? Math.min(...rest) : Math.max(...rest), r = Math.abs(x - end);
            return {
                clue: `The column graph shows ${D.shows}. The {{concept:data range}} is $${r}$, and the ${most ? 'largest' : 'smallest'} value is missing. How many ${D.one} ${D.at(i)}?`,
                ...number(x), worked: `The ${most ? 'smallest' : 'largest'} value is $${end}$, so the missing value is $${end} ${most ? '+' : '-'} ${r} = ${x}$.`, diagram: columnGraph(D, i),
            };
        },
        function modeAfterTotal(rng) {
            const D = counts(rng, [12, 40], { most: 12 });
            if (!D || D.mode < 0) return null;
            // The missing frequency is the largest one, or the largest of the others is close to it.
            const i = rng() < 0.6 ? D.mode : ri(rng, 0, D.k - 1), known = D.f.filter((_, j) => j !== i), m = D.at[D.mode];
            return {
                clue: `The frequency table shows ${D.shown}. One frequency is missing. Work it out, then state the {{concept:mode}}.`,
                answer: `${D.f[i]}, ${m}`, answerDisplay: `missing frequency $${D.f[i]}$, mode $${m}$`, worked: `Missing frequency $= ${D.N} - (${plus(known)}) = ${D.f[i]}$; the highest frequency is $${D.f[D.mode]}$, so the mode is $${m}$`, diagram: D.table({ [i]: ASKED }),
            };
        },
        function rangeOfAngles(rng) {
            const T = triangle(rng);
            if (!T) return null;
            const [a, b, c] = T.a, hi = Math.max(...T.a), lo = Math.min(...T.a);
            return {
                clue: 'Find the size of the missing angle in this triangle, then find the {{concept:data range}} of its three angles.',
                answer: `${c}, ${hi - lo}`, answerDisplay: `$${c}$°, range $${hi - lo}$°`, worked: `Missing angle $= 180 - ${a} - ${b} = ${c}$°; $\\text{range} = ${hi} - ${lo} = ${hi - lo}$°`, diagram: T.diagram,
            };
        },
        function rangeAcrossZero(rng) {
            const v = [-ri(rng, 1, 9), ri(rng, 1, 14), ri(rng, -9, 14), ri(rng, -9, 14)], s = ordered(v);
            if (s.some((x, j) => j && x - s[j - 1] < 2) || v.includes(0)) return null;
            const [lo, hi] = [s[0], s[3]];
            return {
                clue: rc(rng, ['The number line shows the temperatures (°C) of four towns at 6 am. Find the {{concept:data range}}.', 'Four towns, A to D, had the temperatures (°C) shown on this number line. What is the {{concept:data range}}?']),
                ...number(hi - lo, '°C'), worked: `$\\text{range} = ${hi} - (${lo}) = ${hi - lo}$°C`,
                diagram: { type: 'number-line', essential: true, from: -10, to: 15, step: 1, labelEvery: 5, marks: v.map((x, j) => ({ v: x, s: 'ABCD'[j] })) },
            };
        },
        function rangeOfSides(rng) {
            const P = polygon(rng);
            if (!P) return null;
            const x = P.s[P.i], p = sum(P.s), hi = Math.max(...P.s), lo = Math.min(...P.s);
            return {
                clue: `The perimeter of this ${P.name} is $${p}$ cm. Find the {{concept:data range}} of its side lengths.`,
                ...number(hi - lo, ' cm'), worked: `Missing side $= ${p} - (${plus(P.known)}) = ${x}$ cm; $\\text{range} = ${hi} - ${lo} = ${hi - lo}$ cm`, diagram: P.diagram,
            };
        },
    ],
    Hard: [
        function rangeOfFrequencies(rng) {
            const D = counts(rng, [15, 45], { k: ri(rng, 4, 5), most: 12 }), who = pickName(rng);
            if (!D) return null;
            const r = D.hi - D.lo, wrong = rangeOf(D.f);
            if (wrong === r) return null;
            return {
                clue: `The frequency table shows ${D.shown}. ${who} says the {{concept:data range}} is $${wrong}$. Explain the mistake and give the correct range.`,
                answer: String(r), answerDisplay: `$${r}$ (${who} subtracted the frequencies, not the values)`,
                worked: `${who} worked out $${Math.max(...D.f)} - ${Math.min(...D.f)}$ from the frequencies; the values run from $${D.lo}$ to $${D.hi}$, so $\\text{range} = ${D.hi} - ${D.lo} = ${r}$`, diagram: D.table(),
            };
        },
        function modeIsNotTheFrequency(rng) {
            const D = counts(rng, [15, 45], { k: ri(rng, 4, 5), most: 12 }), who = pickName(rng);
            if (!D || D.mode < 0 || D.at.includes(D.f[D.mode])) return null;
            const m = D.at[D.mode], f = D.f[D.mode], r = D.hi - D.lo;
            return {
                clue: `The frequency table shows ${D.shown}. ${who} says the {{concept:mode}} is $${f}$. Explain the mistake, then give the mode and the {{concept:data range}}.`,
                answer: `${m}, ${r}`, answerDisplay: `mode $${m}$, range $${r}$ ($${f}$ is the frequency of the mode)`,
                worked: `$${f}$ is the highest frequency; the value that has it is $${m}$, so the mode is $${m}$; $\\text{range} = ${D.hi} - ${D.lo} = ${r}$`, diagram: D.table(),
            };
        },
        function oneMoreValue(rng) {
            const D = counts(rng, [8, 20], { k: ri(rng, 4, 6), most: 5 }), up = ri(rng, 1, 3);
            if (!D || D.lo - up < (D.from ?? 0) || D.hi + up > (D.most ?? 20)) return null;
            const a = D.lo - up, b = D.hi + up, r = D.hi - D.lo;
            return {
                clue: `The dot plot shows ${D.shown}. When one more ${D.one} is included, the {{concept:data range}} goes up by $${up}$. Find the two possible values for this ${D.one}.`,
                answer: `${a}, ${b}`, answerDisplay: `$${a}$ or $${b}$`, worked: `The range is $${D.hi} - ${D.lo} = ${r}$ and becomes $${r + up}$: the new value is $${D.lo} - ${up} = ${a}$ or $${D.hi} + ${up} = ${b}$`, diagram: D.plot,
            };
        },
        function sectorForTheMode(rng) {
            const D = sorted(rng);
            if (!D || 360 % D.N) return null;
            const f = D.f[D.mode], a = 360 * f / D.N, r = rangeOf(D.f);
            const spread = rng() < 0.4;
            return spread ? {
                clue: `The column graph shows ${D.shows}. The data is drawn again as a sector graph. Find the {{concept:data range}} of the angles in the sector graph.`,
                ...degrees(360 * r / D.N), worked: `There are $${D.N}$ in total, so each one is $360 \\div ${D.N} = ${360 / D.N}$°; $\\text{range} = (${Math.max(...D.f)} - ${Math.min(...D.f)}) \\times ${360 / D.N} = ${360 * r / D.N}$°`, diagram: categoryGraph(D.y, D.names, D.f),
            } : {
                clue: `The column graph shows ${D.shows}. The data is drawn again as a sector graph. Find the angle of the sector for the {{concept:mode}}.`,
                ...degrees(a), worked: `The mode is ${D.names[D.mode]}, with $${f}$ out of $${D.N}$: $\\frac{${f}}{${D.N}} \\times 360 = ${a}$°`, diagram: categoryGraph(D.y, D.names, D.f),
            };
        },
        function frequenciesInX(rng) {
            const x = ri(rng, 2, 7), form = rc(rng, [{ s: '2x', v: 2 * x }, { s: '3x', v: 3 * x }, { s: 'x + 4', v: x + 4 }, { s: 'x + 2', v: x + 2 }]);
            const D = counts(rng, [15, 40], { most: 12 });
            if (!D) return null;
            const i = ri(rng, 0, D.k - 1), j = ri(rng, 0, D.k - 1);
            if (i === j) return null;
            const f = D.f.map((v, n) => (n === i ? x : n === j ? form.v : v)), N = sum(f), m = top(f), rest = N - x - form.v, plusN = form.s.includes('+') ? Number(form.s.slice(4)) : 0, lead = plusN ? 2 : Number(form.s[0]) + 1;
            if (m < 0 || N > 45) return null;
            return {
                clue: `The frequency table shows ${D.shows(N)}. Find the value of $x$, then state the {{concept:mode}}.`,
                answer: `${x}, ${D.at[m]}`, answerDisplay: `$x = ${x}$, mode $${D.at[m]}$`,
                worked: `$x + ${form.s} + ${rest} = ${N}$, so $${lead}x = ${N - rest - plusN}$ and $x = ${x}$; the highest frequency is $${f[m]}$, so the mode is $${D.at[m]}$`,
                diagram: { type: 'table', essential: true, head: [D.title, ...D.at], rows: [['Frequency', ...f.map((v, n) => (n === i ? 'x' : n === j ? form.s : v))]] },
            };
        },
        function changeInTheRange(rng) {
            const D = lineData(rng);
            if (!D || D.unit !== '°C') return null;
            const lo = Math.min(...D.v), hi = Math.max(...D.v), low2 = lo - ri(rng, 2, 6), high2 = hi + ri(rng, -3, 4), r = hi - lo, r2 = high2 - low2;
            if (low2 < 1 || r2 === r || high2 <= hi - 4) return null;
            return {
                clue: `The line graph shows the temperature on Monday. On Tuesday the lowest reading was $${low2}$°C and the highest was $${high2}$°C. Which day had the greater {{concept:data range}}, and by how much?`,
                answer: `${r2 > r ? 'Tuesday' : 'Monday'}, ${Math.abs(r2 - r)}`, answerDisplay: `${r2 > r ? 'Tuesday' : 'Monday'}, by $${Math.abs(r2 - r)}$°C`,
                worked: `Monday $= ${hi} - ${lo} = ${r}$°C; Tuesday $= ${high2} - ${low2} = ${r2}$°C; difference $= ${Math.abs(r2 - r)}$°C`, diagram: lineGraph(D),
            };
        },
    ],
};

// ── Mean and median ──────────────────────────────────────────────────────────
const meanMedian = {
    Easy: [
        function meanOfColumns(rng) {
            const D = columnData(rng);
            if (!D || !Number.isInteger(sum(D.v) / D.v.length)) return null;
            const n = D.v.length, t = sum(D.v);
            return {
                clue: rc(rng, [`The column graph shows ${D.shows}. Find the {{concept:mean}} number of ${D.items} per ${per(D)}.`, `Use the column graph to find the {{concept:mean}} number of ${D.items} per ${per(D)}. It shows ${D.shows}.`]),
                ...number(t / n), worked: `$\\text{mean} = (${plus(D.v)}) \\div ${n} = ${t} \\div ${n} = ${t / n}$`, diagram: columnGraph(D),
            };
        },
        function medianOfColumns(rng) {
            const D = columnData(rng);
            if (!D || D.v.length % 2 === 0) return null;
            const m = middle(D.v);
            return {
                clue: rc(rng, [`The column graph shows ${D.shows}. Find the {{concept:median}}.`, `What is the {{concept:median}} of the values in this column graph? It shows ${D.shows}.`]),
                ...number(m), worked: `In order: $${list(D.v)}$. The middle value is $${m}$.`, diagram: columnGraph(D),
            };
        },
        function medianOfDots(rng) {
            const D = counts(rng, [5, 11], { most: 4 });
            if (!D || D.N % 2 === 0) return null;
            const m = middle(D.all), p = (D.N + 1) / 2;
            return {
                clue: `The dot plot shows ${D.shown}. Find the {{concept:median}}.`,
                ...number(m), worked: `Count the dots from the left. The middle one is dot number $${p}$ of $${D.N}$, at $${m}$.`, diagram: D.plot,
            };
        },
        function levelStacks(rng) {
            const k = ri(rng, 4, 5), h = times(k, () => ri(rng, 1, 6)), t = sum(h);
            if (t % k || new Set(h).size < 3) return null;
            return {
                clue: rc(rng, [
                    `These stacks of cubes are rearranged into $${k}$ stacks of the same height. How many cubes are in each stack? (This is the {{concept:mean}}.)`,
                    `Find the {{concept:mean}} number of cubes in a stack.`,
                    `Cubes are moved until all $${k}$ stacks are level. Find the {{concept:mean}} height of the stacks, in cubes.`,
                ]),
                ...number(t / k), worked: `$\\text{mean} = (${plus(h)}) \\div ${k} = ${t} \\div ${k} = ${t / k}$`, diagram: { type: 'cubes', essential: true, heights: [h], arrows: false },
            };
        },
        function halfway(rng) {
            const step = rc(rng, [1, 2, 5, 10]), from = step * 10 * ri(rng, 0, step === 1 ? 5 : 3), a = ri(rng, 1, 9), b = a + 2 * ri(rng, 3, 7);
            if (b > 19) return null;
            const [p, q] = [from + a * step, from + b * step], m = (p + q) / 2;
            return {
                clue: rc(rng, ['Find the {{concept:mean}} of the two numbers marked on the number line.', 'What number is the {{concept:mean}} of $A$ and $B$ on this number line?']),
                ...number(m), worked: `$A = ${p}$ and $B = ${q}$: $\\text{mean} = (${p} + ${q}) \\div 2 = ${m}$, which is halfway between them`,
                diagram: { type: 'number-line', essential: true, from, to: from + 20 * step, step, labelEvery: 5, marks: [{ v: p, s: 'A' }, { v: q, s: 'B' }] },
            };
        },
        function meanOfReadings(rng) {
            const D = lineData(rng);
            if (!D || !Number.isInteger(sum(D.v) / D.v.length)) return null;
            const n = D.v.length, t = sum(D.v);
            return {
                clue: `The line graph shows ${D.shows}. Find the {{concept:mean}} of the $${n}$ readings.`,
                ...number(t / n, D.unit), worked: `$\\text{mean} = (${plus(D.v)}) \\div ${n} = ${t} \\div ${n} = ${t / n}$`, diagram: lineGraph(D),
            };
        },
    ],
    Medium: [
        function meanOfDots(rng) {
            const D = counts(rng, [6, 12], { most: 4 });
            if (!D) return null;
            const t = sum(D.all), m = t / D.N;
            if (!tenths(m)) return null;
            return {
                clue: rc(rng, [`The dot plot shows ${D.shown}. Find the {{concept:mean}} number of ${D.things} per ${D.one}.`, `This dot plot shows ${D.shown}. Calculate the {{concept:mean}}.`]),
                ...number(m), worked: `$\\text{total} = ${D.total} = ${t}$; $\\text{mean} = ${t} \\div ${D.N} = ${m}$`, diagram: D.plot,
            };
        },
        function middleOfTwo(rng) {
            const D = counts(rng, [6, 14], { most: 4 });
            if (!D || D.N % 2) return null;
            const h = D.N / 2, [a, b] = [D.all[h - 1], D.all[h]], m = (a + b) / 2;
            if (a === b && rng() < 0.7) return null;
            return {
                clue: `Find the {{concept:median}} of the values in this dot plot. It shows ${D.shown}.`,
                ...number(m), worked: `The middle two are dots $${h}$ and $${h + 1}$, at $${a}$ and $${b}$: $\\text{median} = (${a} + ${b}) \\div 2 = ${m}$`, diagram: D.plot,
            };
        },
        function columnFromMean(rng) {
            const D = columnData(rng);
            if (!D || !Number.isInteger(sum(D.v) / D.v.length)) return null;
            const n = D.v.length, m = sum(D.v) / n, known = D.v.filter((_, j) => j !== D.i);
            return {
                clue: `The column graph shows ${D.shows}. The {{concept:mean}} for the $${n}$ ${D.on ? 'days' : D.group[1]} is $${m}$. How many ${D.one} ${D.at(D.i)}?`,
                ...number(D.v[D.i]), worked: `$\\text{total} = ${m} \\times ${n} = ${m * n}$; missing $= ${m * n} - (${plus(known)}) = ${D.v[D.i]}$`, diagram: columnGraph(D, D.i),
            };
        },
        function aboveTheMean(rng) {
            const D = columnData(rng);
            if (!D || !Number.isInteger(sum(D.v) / D.v.length)) return null;
            const n = D.v.length, m = sum(D.v) / n, over = D.names.filter((_, j) => D.v[j] > m);
            return {
                clue: `The column graph shows ${D.shows}. ${D.on ? 'On how many days was the number above' : `How many ${D.group[1]} ${D.verb} more than`} the {{concept:mean}}?`,
                ...number(over.length), worked: `$\\text{mean} = ${sum(D.v)} \\div ${n} = ${m}$; above it: ${over.map(x => FULL[x] || x).join(', ')}, so $${over.length}$`, diagram: columnGraph(D),
            };
        },
        function sideFromMean(rng) {
            const P = polygon(rng);
            if (!P || !Number.isInteger(sum(P.s) / P.n)) return null;
            const p = sum(P.s), m = p / P.n;
            return {
                clue: `The {{concept:mean}} length of the sides of this ${P.name} is $${m}$ cm. Find the length of the side marked ?.`,
                ...number(P.s[P.i], ' cm'), worked: `$\\text{perimeter} = ${m} \\times ${P.n} = ${p}$ cm; missing side $= ${p} - (${plus(P.known)}) = ${P.s[P.i]}$ cm`, diagram: P.diagram,
            };
        },
        function medianAngle(rng) {
            const T = triangle(rng);
            if (!T) return null;
            const [a, b, c] = T.a, m = middle(T.a);
            return {
                clue: 'One angle of this triangle is missing. Work it out, then find the {{concept:median}} of the three angles.',
                answer: `${c}, ${m}`, answerDisplay: `$${c}$°, median $${m}$°`, worked: `Missing angle $= 180 - ${a} - ${b} = ${c}$°; in order: $${list(T.a)}$, so the median is $${m}$°`, diagram: T.diagram,
            };
        },
    ],
    Hard: [
        function meanOfTable(rng) {
            const D = counts(rng, [10, 40], { k: ri(rng, 4, 5), most: 12 });
            if (!D) return null;
            const t = sum(D.all), m = t / D.N;
            if (!tenths(m)) return null;
            return {
                clue: rc(rng, [`The frequency table shows ${D.shown}. Find the {{concept:mean}} number of ${D.things} per ${D.one}.`, `Calculate the {{concept:mean}} from this frequency table, which shows ${D.shown}.`]),
                ...number(m), worked: `$${D.total} = ${t}$; $\\text{mean} = ${t} \\div ${D.N} = ${m}$`, diagram: D.table(),
            };
        },
        function frequencyFromMean(rng) {
            const D = counts(rng, [8, 40], { k: 4, most: 10 });
            if (!D) return null;
            const i = ri(rng, 0, D.k - 1), m = sum(D.all) / D.N, x = D.at[i], f = D.f[i], known = D.f.reduce((t, v, j) => (j === i ? t : t + v), 0), part = sum(D.all) - x * f, gap = round(m - x, 1);
            if (!tenths(m) || !gap || Math.abs(gap) < 0.5 || !tenths(m * known)) return null;
            const mk = round(m * known, 1), left = round(Math.abs(part - mk), 1), side = Math.abs(gap);
            return {
                clue: `The frequency table shows the number of ${D.things} for each ${D.one} in a group. The {{concept:mean}} is $${m}$. Find the missing frequency.`,
                ...number(f), worked: `Call it $f$: $${part}${x ? ` + ${x === 1 ? '' : x}f` : ''} = ${m}(${known} + f)$, so $${side === 1 ? '' : side}f = ${left}$ and $f = ${f}$`, diagram: D.table({ [i]: ASKED }),
            };
        },
        function meanOfSectors(rng) {
            const D = rc(rng, COUNTS), S = survey(rng, { unit: 10 }), from = D.from ?? 0, N = rc(rng, [20, 30, 40, 50, 60, 80, 200]);
            if (!S || S.k > 4) return null;
            const at = times(S.k, (j) => from + j), f = S.pc.map(p => p * N / 100), t = sum(f.map((x, j) => x * at[j])), m = round(t / N, 2);
            return {
                clue: `The sector graph shows ${D.shows(N)}. Find the {{concept:mean}} number of ${D.things} per ${D.one}.`,
                ...number(m), worked: `Frequencies: $${f.join(', ')}$; $\\text{total} = ${plus(at.map((x, j) => `${x} \\times ${f[j]}`))} = ${t}$; $\\text{mean} = ${t} \\div ${N} = ${m}$`,
                diagram: { type: 'sector-graph', essential: true, parts: at.map((x, j) => ({ name: `${x} ${x === 1 ? D.single : D.things}`, share: S.pc[j], s: `${S.pc[j]}%` })) },
            };
        },
        function onePlayerMore(rng) {
            const D = counts(rng, [5, 11], { most: 4 }), x = ri(rng, 10, 20);
            if (!D || D.N % 2 === 0) return null;
            const all = [...D.all, x], m = sum(all) / all.length, md = middle(all), was = sum(D.all) / D.N;
            if (!Number.isInteger(m) || !tenths(was) || x <= D.hi + 2 || D.most) return null;
            return {
                clue: `The dot plot shows ${D.shown}. One more ${D.one} with $${x}$ ${D.things} is included. Find the new {{concept:mean}} and the new {{concept:median}}.`,
                answer: `${m}, ${md}`, answerDisplay: `mean $${m}$, median $${md}$`, worked: `New total $= ${sum(D.all)} + ${x} = ${sum(all)}$, so $\\text{mean} = ${sum(all)} \\div ${all.length} = ${m}$; the middle two values are $${ordered(all)[all.length / 2 - 1]}$ and $${ordered(all)[all.length / 2]}$, so $\\text{median} = ${md}$`, diagram: D.plot,
            };
        },
        function medianNotInOrder(rng) {
            const D = columnData(rng), who = pickName(rng);
            if (!D || D.v.length !== 5) return null;
            const m = middle(D.v), wrong = D.v[2];
            if (m === wrong) return null;
            return {
                clue: `The column graph shows ${D.shows}. ${who} says the {{concept:median}} is $${wrong}$ because ${D.on ? 'Wednesday is the middle day' : `${D.name(2)} is the middle column`}. Explain the mistake and find the median.`,
                answer: String(m), answerDisplay: `$${m}$ (the values must be in order first)`, worked: `In order: $${list(D.v)}$. The middle value is $${m}$, not the middle column.`, diagram: columnGraph(D),
            };
        },
        function rodsInX(rng) {
            const x = ri(rng, 4, 15), n = ri(rng, 3, 4), mult = rng() < 0.4, adds = mult ? [0, ri(rng, 1, 9), 0] : [0, ...times(n - 1, () => ri(rng, 1, 9))], leads = mult ? [1, 1, 2] : adds.map(() => 1);
            const v = adds.map((a, j) => leads[j] * x + a), t = sum(v), k = v.length, m = t / k, lead = sum(leads), add = sum(adds);
            if (!Number.isInteger(m) || new Set(v).size < k || Math.min(...v) / t < 0.14) return null;
            const s = adds.map((a, j) => `${leads[j] > 1 ? leads[j] : ''}x${a ? ` + ${a}` : ''}`);
            return {
                clue: `${cap({ 3: 'three', 4: 'four' }[k])} rods are joined end to end, with the lengths shown in centimetres. Their {{concept:mean}} length is $${m}$ cm. Find the value of $x$.`,
                ...number(x), worked: `$\\text{total} = ${m} \\times ${k} = ${t}$, so $${lead}x + ${add} = ${t}$, $${lead}x = ${t - add}$ and $x = ${x}$`,
                diagram: { type: 'divided-bar', essential: true, parts: v.map((share, j) => ({ name: 'ABCD'[j], share, s: s[j] })) },
            };
        },
        function medianOfFourAngles(rng) {
            const a = [ri(rng, 60, 125), ri(rng, 60, 125), ri(rng, 60, 125)], d = 360 - sum(a), all = [...a, d], s = ordered(all), m = middle(all);
            if (d < 60 || d > 125 || new Set(all).size < 4) return null;
            return {
                clue: 'Three angles of this quadrilateral are given. Find the {{concept:median}} of its four angles.',
                ...degrees(m), worked: `Fourth angle $= 360 - (${plus(a)}) = ${d}$°; in order: $${s.join(', ')}$, so $\\text{median} = (${s[1]} + ${s[2]}) \\div 2 = ${m}$°`,
                diagram: { type: 'quad-angles', essential: true, angles: [...a, '?'] },
            };
        },
    ],
};

// Numbers that rarely work out get more tries, so every kind of question keeps its share.
const from = (skill) => ({ exclusive: false, fn: (rng, diff) => {
    const make = rc(rng, skill[diff] || skill.Medium);
    const q = attempt(() => make(rng));
    return q && { ...q, ...(/concept:mean/.test(q.clue) && { formulaHint: MEAN }), exact: true };
} });

export const EXAM_OPS = {
    Statistics: { 'mode-range': from(modeRange), 'mean-median': from(meanMedian) },
};
