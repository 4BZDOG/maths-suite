// =============================================================
// generators/topics/primary/fractionsPrimary.js
// Fractions for Stages 2 and 3, and the Stage 1 halves, quarters and eighths of a length.
//
//   Stage 1 (MA1-GM-03): halves, quarters and eighths of a length, in words first. These kinds
//     are served from Length and Perimeter (`fraction-length`), where the focus area sits.
//   Stage 2 (MA2-PF-01, Partitioned fractions): naming and shading parts of shapes, strips and
//     collections; fractions on a number line; equivalent fractions; fractions greater than one;
//     unit and simple fractions of a collection. Denominators 2, 3, 4, 5, 6, 8 and 10.
//   Stage 3 (MA3-RQF-01, MA3-RQF-02): comparing and ordering, mixed numerals and improper
//     fractions, adding and subtracting with related denominators, and fractions of measures and
//     quantities. Denominators up to 12, and hundredths.
//
// One op serves Stages 2 and 3 where the idea carries on: the kind reads the stage's level for
// its denominators and sizes, and the wording moves from "fraction greater than one" (Stage 2)
// to "mixed numeral" (Stage 3). Stage 2 answers keep the fraction as it is drawn; Stage 3
// answers are in simplest form.
// =============================================================

import { ri, rc, gcd } from '../../genUtils.js';
import { primaryGenerator, shuffled, andList } from '../../shared/primary.js';

const who = (rng) => rc(rng, ['Ava', 'Leo', 'Isla', 'Kai', 'Mia', 'Ravi', 'Zoe', 'Finn', 'Noor', 'Jack', 'Amira', 'Tom']);
const two = (rng) => { const a = who(rng); let b = who(rng); while (b === a) b = who(rng); return [a, b]; };

const NAME = {
    2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['quarter', 'quarters'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'],
    8: ['eighth', 'eighths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'], 100: ['hundredth', 'hundredths'],
};
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const nameOf = (n, d) => `${WORDS[n] ?? n} ${n === 1 ? NAME[d][0] : NAME[d][1]}`;

/** Denominators a stage works with. */
const dens = (lvl) => (lvl.rank < 3 ? [2, 3, 4, 5, 6, 8, 10] : [2, 3, 4, 5, 6, 8, 10, 12]);
/** Pairs of related denominators [small, large], large a multiple of small. */
const related = (lvl) => [[2, 4], [2, 6], [2, 8], [2, 10], [3, 6], [4, 8], [5, 10], ...(lvl.rank < 3 ? [] : [[3, 12], [4, 12], [6, 12], [2, 12]])];

const F = (n, d) => `\\frac{${n}}{${d}}`;
/** n/d as written, not simplified. */
const asIs = (n, d) => ({ answer: `${n}/${d}`, answerDisplay: `$${F(n, d)}$` });
/** n/d in simplest form, as a mixed numeral once it passes one. */
const mixTex = (n, d) => {
    const g = gcd(n, d), a = n / g, b = d / g, w = Math.floor(a / b), r = a - w * b;
    return r === 0 ? String(w) : `${w ? w : ''}${F(r, b)}`;
};
const simplest = (n, d) => {
    const g = gcd(n, d);
    return { answer: d / g === 1 ? String(n / g) : `${n / g}/${d / g}`, answerDisplay: `$${mixTex(n, d)}$` };
};
/** A proper fraction n/d, 0 < n < d. */
const proper = (rng, d) => ri(rng, 1, d - 1);
/** A numerator with no factor in common with d, so n/d is already in simplest form. */
const cop = (rng, d) => rc(rng, Array.from({ length: d - 1 }, (_, i) => i + 1).filter(n => gcd(n, d) === 1));
/** "1 part", "3 parts". */
const count = (n, one, many = `${one}s`) => `$${n}$ ${n === 1 ? one : many}`;

const bar = (parts, shaded) => ({ type: 'fraction', kind: 'bar', essential: true, parts, shaded });
const pie = (parts, shaded) => ({ type: 'fraction', kind: 'pie', essential: true, parts, shaded });
const strips = (rows) => ({ type: 'fraction', kind: 'strips', essential: true, rows });
const counters = (rows, cols, shade) => ({ type: 'array', essential: true, rows, cols, shade });
const fline = (to, denom, marks, fracLabels = false) => ({ type: 'number-line', essential: true, from: 0, to, denom, fracLabels, ends: true, marks });

const onlyRank = (ranks, kinds) => kinds.map(k => (rng, lvl) => (ranks.includes(lvl.rank) ? k(rng, lvl) : null));
const gate = (op, ranks) => { for (const d of Object.keys(op)) op[d] = onlyRank(ranks, op[d]); return op; };
const sortFr = (list) => [...list].sort((p, q) => p[0] / p[1] - q[0] / q[1]);
const frList = (list) => list.map(([n, d]) => `$${F(n, d)}$`);

// ─── Stage 1: halves, quarters and eighths of a length ───────────────────────
const S1D = [2, 4, 8];
const s1Word = (d) => ({ 2: 'one half', 4: 'one quarter', 8: 'one eighth' }[d]);
export const fractionLength = gate({
    Easy: [
        (rng) => { const d = rc(rng, S1D); return { clue: 'What fraction of the strip is shaded?', answer: `1/${d}`, answerDisplay: `${s1Word(d)[0].toUpperCase() + s1Word(d).slice(1)}, $${F(1, d)}$`, diagram: bar(d, 1), worked: `$1$ of the $${d}$ equal parts is shaded: $${F(1, d)}$` }; },
        (rng) => { const d = rc(rng, S1D); return { clue: `A ribbon is cut into ${NAME[d][1]}. How many equal pieces are there?`, answer: String(d), worked: `${NAME[d][1][0].toUpperCase() + NAME[d][1].slice(1)} means $${d}$ equal pieces: $${d}$` }; },
        (rng) => { const n = 2 * ri(rng, 3, 15); return { clue: `A $${n}\\text{ cm}$ ribbon is cut in half. How long is each half?`, answer: String(n / 2), answerDisplay: `${n / 2} cm`, unit: 'cm', worked: `Two equal pieces: $${n} \\div 2 = ${n / 2}\\text{ cm}$` }; },
        (rng) => { const [a, b] = shuffled(rng, ['a half', 'a quarter']); return { clue: `Which is longer: ${a} of a ribbon, or ${b} of the same ribbon?`, answer: 'A half', worked: 'Cut in $2$, each piece is a half; cut in $4$, each piece is a quarter and smaller. So a half is longer' }; },
        (rng) => { const d = rc(rng, [2, 4]), fair = rng() < 0.5; return { clue: `Is this strip cut into ${NAME[d][1]}?`, answer: fair ? 'Yes' : 'No', answerDisplay: fair ? `Yes, $${d}$ equal parts` : `No, it has $${d * 2}$ parts`, diagram: bar(fair ? d : d * 2, 0), worked: fair ? `It has $${d}$ equal parts: yes` : `It has $${d * 2}$ equal parts, not $${d}$: no` }; },
        (rng) => { const d = rc(rng, S1D); return { clue: `How many ${NAME[d][1]} make one whole strip?`, answer: String(d), worked: `A whole cut into ${NAME[d][1]} has $${d}$ parts: $${d}$` }; },
    ],
    Medium: [
        (rng) => { const n = 4 * ri(rng, 2, 10); return { clue: `How long is a quarter of a $${n}\\text{ cm}$ strip?`, answer: String(n / 4), answerDisplay: `${n / 4} cm`, unit: 'cm', worked: `Halve it, then halve again: $${n} \\div 2 = ${n / 2}$, $${n / 2} \\div 2 = ${n / 4}\\text{ cm}$` }; },
        (rng) => { const n = 8 * ri(rng, 2, 5); return { clue: `A $${n}\\text{ cm}$ ribbon is cut into eighths. How long is each piece?`, answer: String(n / 8), answerDisplay: `${n / 8} cm`, unit: 'cm', worked: `Halve three times: $${n} \\to ${n / 2} \\to ${n / 4} \\to ${n / 8}\\text{ cm}$` }; },
        () => ({ clue: 'How many quarters make one half?', answer: '2', worked: 'Cut each half in half again: $2$ quarters in a half, so $2$' }),
        (rng) => { const n = rc(rng, [2, 3]); return { clue: `What fraction of the strip is shaded? Give it in words.`, answer: n === 2 ? 'two quarters' : 'three quarters', answerDisplay: n === 2 ? 'Two quarters (the same as one half)' : 'Three quarters', diagram: bar(4, n), worked: `$${n}$ of the $4$ quarters are shaded: ${n === 2 ? 'two' : 'three'} quarters` }; },
        (rng) => { const d = rc(rng, [4, 8]), n = rc(rng, d === 4 ? [1, 3] : [1, 3, 5, 7]); return { clue: `${d === 4 ? 'Four' : 'Eight'} children share a long sandwich equally. ${n === 1 ? 'One child eats' : `${WORDS[n][0].toUpperCase() + WORDS[n].slice(1)} children eat`} their part. What fraction of the sandwich is eaten?`, ...asIs(n, d), answerDisplay: `$${F(n, d)}$, ${nameOf(n, d)}`, worked: `Each child has $${F(1, d)}$; ${count(n, 'part')} eaten: $${F(n, d)}$` }; },
        (rng) => { const d = rc(rng, [2, 4, 8]); return { clue: `${who(rng)} folds a paper strip in half ${d === 2 ? 'once' : d === 4 ? 'twice' : 'three times'} and opens it. What is each part called?`, answer: NAME[d][0], answerDisplay: `${NAME[d][0][0].toUpperCase() + NAME[d][0].slice(1)}, $${F(1, d)}$`, worked: `Each fold doubles the parts: $${d}$ parts, so each is ${s1Word(d)}` }; },
    ],
    Hard: [
        (rng) => { const q = ri(rng, 2, 9); return { clue: `A quarter of a ribbon is $${q}\\text{ cm}$ long. How long is the whole ribbon?`, answer: String(4 * q), answerDisplay: `${4 * q} cm`, unit: 'cm', worked: `Four quarters make the whole: $${q} + ${q} + ${q} + ${q} = ${4 * q}\\text{ cm}$` }; },
        (rng) => { const h = 2 * ri(rng, 3, 12); return { clue: `Half a strip is $${h}\\text{ cm}$ long. How long is a quarter of the strip?`, answer: String(h / 2), answerDisplay: `${h / 2} cm`, unit: 'cm', worked: `A quarter is half of a half: $${h} \\div 2 = ${h / 2}\\text{ cm}$` }; },
        () => ({ clue: 'A $1$ metre ribbon is cut into quarters. How many centimetres long is each piece?', answer: '25', answerDisplay: '25 cm', unit: 'cm', worked: '$1$ m $= 100\\text{ cm}$; half is $50$, and half of $50$ is $25\\text{ cm}$' }),
        () => ({ clue: 'How many eighths make one half of a strip?', answer: '4', worked: 'A half is $2$ quarters, and each quarter is $2$ eighths: $4$' }),
        (rng) => { const e = ri(rng, 1, 4); return { clue: `An eighth of a ribbon is $${e}\\text{ cm}$ long. How long is half of the ribbon?`, answer: String(4 * e), answerDisplay: `${4 * e} cm`, unit: 'cm', worked: `Half is $4$ eighths: $4 \\times ${e} = ${4 * e}\\text{ cm}$` }; },
        (rng) => { const [p, q] = two(rng), n = 4 * ri(rng, 3, 8); return { clue: `${p} and ${q} each have a $${n}\\text{ cm}$ ribbon. ${p} cuts off a half and ${q} cuts off a quarter. How much longer is ${p}'s piece?`, answer: String(n / 2 - n / 4), answerDisplay: `${n / 4} cm`, unit: 'cm', worked: `$${n / 2} - ${n / 4} = ${n / 4}\\text{ cm}$` }; },
    ],
}, [1]);

// ─── Parts of a whole and of a collection (Stage 2) ──────────────────────────
const parts = gate({
    Easy: [
        (rng, lvl) => { const d = rc(rng, dens(lvl)), n = proper(rng, d); return { clue: 'What fraction of the strip is shaded?', ...asIs(n, d), diagram: bar(d, n), worked: `$${n}$ of the $${d}$ equal parts are shaded: $${F(n, d)}$` }; },
        (rng) => { const d = rc(rng, [2, 3, 4, 5, 6, 8]), n = proper(rng, d); return { clue: 'What fraction of the circle is shaded?', ...asIs(n, d), diagram: pie(d, n), worked: `$${n}$ of the $${d}$ equal slices: $${F(n, d)}$` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl)), n = proper(rng, d); return { clue: 'What fraction of the strip is not shaded?', ...asIs(d - n, d), diagram: bar(d, n), worked: `$${d} - ${n} = ${d - n}$ parts are not shaded: $${F(d - n, d)}$` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl)), n = proper(rng, d); return { clue: `Write ${nameOf(n, d)} as a fraction.`, ...asIs(n, d), worked: `${count(n, 'part')} out of $${d}$: $${F(n, d)}$` }; },
        (rng) => { const c = rc(rng, [2, 3, 4, 5]), d = 2 * c, n = proper(rng, d); return { clue: 'What fraction of the counters are shaded?', ...asIs(n, d), diagram: counters(2, c, n), worked: `$${n}$ of the $${d}$ counters: $${F(n, d)}$` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl)); return { clue: `How many ${NAME[d][1]} make one whole?`, answer: String(d), worked: `One whole cut into ${NAME[d][1]} has $${d}$ equal parts: $${d}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const d = rc(rng, dens(lvl)), n = proper(rng, d); return { clue: `Shade $${F(n, d)}$ of the strip. How many parts do you shade?`, answer: String(n), diagram: bar(d, 0), worked: `The strip has $${d}$ parts, so shade $${n}$` }; },
        (rng) => { const d = rc(rng, [6, 8, 10]), n = ri(rng, 1, d - 2); return { clue: `A pizza is cut into $${d}$ equal slices and $${n}$ ${n === 1 ? 'is' : 'are'} eaten. What fraction of the pizza is left?`, ...asIs(d - n, d), worked: `$${d} - ${n} = ${d - n}$ slices left: $${F(d - n, d)}$` }; },
        (rng, lvl) => { const [a, b] = shuffled(rng, rc(rng, [[2, 4], [3, 5], [4, 8], [5, 10], [3, 6], [2, 8]])); void lvl; const big = Math.min(a, b); return { clue: `Which is larger: $${F(1, a)}$ or $${F(1, b)}$?`, ...asIs(1, big), worked: `Fewer equal parts means bigger parts, so the larger is $${F(1, big)}$` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl).filter(x => x >= 5)), [a, b] = shuffled(rng, [ri(rng, 1, Math.floor(d / 2)), ri(rng, Math.floor(d / 2) + 1, d - 1)]); return { clue: `Which is more: $${F(a, d)}$ or $${F(b, d)}$ of the same cake?`, ...asIs(Math.max(a, b), d), worked: `Same-sized parts, and $${Math.max(a, b)} > ${Math.min(a, b)}$, so the larger is $${F(Math.max(a, b), d)}$` }; },
        (rng) => { const d = rc(rng, [4, 6, 8, 10]), n = proper(rng, d); return { clue: `A cake is cut into $${d}$ equal pieces. How many pieces make $${F(n, d)}$ of the cake?`, answer: String(n), worked: `$${F(n, d)}$ means $${n}$ of the $${d}$ pieces: $${n}$` }; },
        (rng) => { const c = rc(rng, [3, 4, 5]), d = 2 * c, n = proper(rng, d); return { clue: 'What fraction of the counters are not shaded?', ...asIs(d - n, d), diagram: counters(2, c, n), worked: `$${d - n}$ of the $${d}$ counters are white: $${F(d - n, d)}$` }; },
    ],
    Hard: [
        (rng) => { const ds = shuffled(rng, rc(rng, [[2, 5, 10], [3, 4, 8], [2, 6, 8], [4, 5, 10], [3, 6, 10]])); return { clue: `Order from smallest to largest: ${andList(ds.map(d => `$${F(1, d)}$`))}.`, answer: [...ds].sort((a, b) => b - a).map(d => `1/${d}`).join(', '), answerDisplay: [...ds].sort((a, b) => b - a).map(d => `$${F(1, d)}$`).join(', '), worked: `More parts means smaller parts: $${[...ds].sort((a, b) => b - a).map(d => F(1, d)).join(' < ')}$` }; },
        (rng) => { const [p, q] = two(rng), [a, b] = shuffled(rng, rc(rng, [[3, 4], [4, 6], [5, 8], [6, 10], [2, 3]])); return { clue: `${p} ate $${F(1, a)}$ of a pizza and ${q} ate $${F(1, b)}$ of a pizza the same size. Who ate more?`, answer: a < b ? p : q, worked: `$${F(1, Math.min(a, b))}$ is the bigger part, so ${a < b ? p : q} ate more` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl).filter(x => x >= 5)), n = proper(rng, d), half = d / 2; return { clue: 'Is more than half, less than half, or exactly half of the strip shaded?', answer: n > half ? 'More' : n < half ? 'Less' : 'Half', answerDisplay: n > half ? 'More than half' : n < half ? 'Less than half' : 'Exactly half', diagram: bar(d, n), worked: `Half of $${d}$ parts is $${half}$, and $${n}$ ${n > half ? 'is more' : n < half ? 'is less' : 'is the same'}: ${n > half ? 'more' : n < half ? 'less' : 'exactly half'}` }; },
        (rng) => { const k = rc(rng, [2, 3, 4, 5]), m = rc(rng, [2, 3]); return { clue: `Each part of this strip is the same size. The strip is $${F(1, k)}$ of a whole. How many parts like these make the whole?`, answer: String(k * m), diagram: bar(m, m), worked: `$${k}$ strips like this make the whole: $${k} \\times ${m} = ${k * m}$` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl).filter(x => x >= 5)), ns = shuffled(rng, [...new Set([ri(rng, 1, d - 1), ri(rng, 1, d - 1), ri(rng, 1, d - 1)])]); if (ns.length < 3) return null; const s = [...ns].sort((a, b) => a - b); return { clue: `Order from smallest to largest: ${andList(ns.map(n => `$${F(n, d)}$`))}.`, answer: s.map(n => `${n}/${d}`).join(', '), answerDisplay: s.map(n => `$${F(n, d)}$`).join(', '), worked: `Same denominator, so order the numerators: $${s.map(n => F(n, d)).join(' < ')}$` }; },
        (rng) => { const d = rc(rng, [6, 8, 10]), a = ri(rng, 1, d - 3), b = ri(rng, 1, d - a - 1); return { clue: `A garden bed is split into $${d}$ equal parts. $${F(a, d)}$ is planted with beans and $${F(b, d)}$ with peas. What fraction is not planted yet?`, ...asIs(d - a - b, d), worked: `$${a} + ${b} = ${a + b}$ parts planted, so $${d} - ${a + b} = ${d - a - b}$ left: $${F(d - a - b, d)}$` }; },
    ],
}, [2]);

// ─── Fractions on a number line (Stages 2 and 3) ─────────────────────────────
const lineD = (rng, lvl) => rc(rng, lvl.rank < 3 ? [2, 3, 4, 5, 8, 10] : [3, 4, 5, 6, 8, 10, 12]);
const overOne = (lvl, n, d) => (lvl.rank < 3 ? asIs(n, d) : { ...simplest(n, d), answerDisplay: `$${F(n, d)} = ${mixTex(n, d)}$` });
const fracLine = gate({
    Easy: [
        (rng, lvl) => { const d = lineD(rng, lvl), n = proper(rng, d); return { clue: 'What fraction is marked on the number line?', ...asIs(n, d), diagram: fline(1, d, [{ v: n / d, s: '?' }]), worked: `The line from $0$ to $1$ has $${d}$ equal spaces, and the point is $${n}$ along: $${F(n, d)}$` }; },
        (rng, lvl) => { const d = lineD(rng, lvl); return { clue: `A number line from $0$ to $1$ is marked in ${NAME[d][1]}. How many equal spaces are there?`, answer: String(d), worked: `${NAME[d][1][0].toUpperCase() + NAME[d][1].slice(1)} split the space into $${d}$ equal parts: $${d}$` }; },
        (rng, lvl) => { const d = lineD(rng, lvl); return { clue: `A number line from $0$ to $1$ is marked in ${NAME[d][1]}. What fraction is one mark before $1$?`, ...asIs(d - 1, d), worked: `$1 = ${F(d, d)}$, and one ${NAME[d][0]} less is $${F(d - 1, d)}$` }; },
        (rng, lvl) => { const d = lineD(rng, lvl), n = proper(rng, d); return { clue: 'Write the missing fraction on the number line.', ...asIs(n, d), diagram: fline(1, d, [{ v: n / d, s: '?' }], true), worked: `Count on in ${NAME[d][1]} from $0$: $${F(n, d)}$` }; },
        (rng, lvl) => { const d = rc(rng, lvl.rank < 3 ? [5, 8, 10] : [5, 8, 10, 12]), n = proper(rng, d); if (2 * n === d) return null; return { clue: `Is $${F(n, d)}$ closer to $0$ or to $1$?`, answer: 2 * n < d ? '0' : '1', answerDisplay: 2 * n < d ? 'Closer to $0$' : 'Closer to $1$', worked: `Halfway is $${F(d / 2, d)}$, and $${F(n, d)}$ is ${2 * n < d ? 'below' : 'above'} it: closer to $${2 * n < d ? 0 : 1}$` }; },
        (rng, lvl) => { const d = lineD(rng, lvl), a = ri(rng, 1, d - 2); return { clue: `Count on by $${F(1, d)}$ from $${F(a, d)}$. What are the next two fractions?`, answer: `${a + 1}/${d}, ${a + 2}/${d}`, answerDisplay: `$${F(a + 1, d)}$, $${F(a + 2, d)}$`, worked: `Add one ${NAME[d][0]} each time: $${F(a + 1, d)}$, then $${F(a + 2, d)}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const d = rc(rng, [2, 3, 4, 5]), n = ri(rng, d + 1, 2 * d - 1); return { clue: `What number is marked on the number line? Give it as ${lvl.rank < 3 ? 'a fraction' : 'a fraction and a mixed numeral'}.`, ...overOne(lvl, n, d), diagram: fline(2, d, [{ v: n / d, s: '?' }]), worked: `Each space is $${F(1, d)}$, and the point is $${n}$ spaces from $0$: $${F(n, d)}${lvl.rank < 3 ? '' : ` = ${mixTex(n, d)}`}$` }; },
        (rng, lvl) => { const d = lineD(rng, lvl), [a, b] = shuffled(rng, [ri(rng, 1, Math.floor(d / 2)), ri(rng, Math.floor(d / 2) + 1, d - 1)]); if (a === b) return null; const [la, lb] = shuffled(rng, ['A', 'B']); return { clue: `Which letter marks $${F(a, d)}$?`, answer: la, diagram: fline(1, d, [{ v: a / d, s: la }, { v: b / d, s: lb }]), worked: `$${F(a, d)}$ is $${a}$ spaces from $0$: ${la}` }; },
        (rng, lvl) => { const d = lineD(rng, lvl), a = ri(rng, 1, d - 2), b = ri(rng, a + 1, d); return { clue: `How many jumps of $${F(1, d)}$ go from $${F(a, d)}$ to $${F(b, d)}$?`, answer: String(b - a), worked: `$${b} - ${a} = ${b - a}$ ${b - a === 1 ? 'jump' : 'jumps'}` }; },
        (rng, lvl) => { const d = lineD(rng, lvl), w = ri(rng, 1, lvl.rank < 3 ? 2 : 4), n = w * d + proper(rng, d); return { clue: `$${F(n, d)}$ is between which two whole numbers?`, answer: `${w}, ${w + 1}`, answerDisplay: `$${w}$ and $${w + 1}$`, worked: `$${w} = ${F(w * d, d)}$ and $${w + 1} = ${F((w + 1) * d, d)}$, so it lies between $${w}$ and $${w + 1}$` }; },
        (rng, lvl) => { const d = lineD(rng, lvl), a = proper(rng, d), b = ri(rng, d + 1, 2 * d - 1); const list = shuffled(rng, [[a, d], [1, 1], [b, d]]); const s = sortFr(list); const show = ([n, dd]) => (dd === 1 ? '1' : F(n, dd)); return { clue: `Order from smallest to largest: ${andList(list.map(x => `$${show(x)}$`))}.`, answer: s.map(([n, dd]) => (dd === 1 ? '1' : `${n}/${dd}`)).join(', '), answerDisplay: s.map(x => `$${show(x)}$`).join(', '), worked: `$1 = ${F(d, d)}$: $${s.map(show).join(' < ')}$` }; },
        (rng, lvl) => { const d = lineD(rng, lvl), n = proper(rng, d); return { clue: `Point A is on a number line marked in ${NAME[d][1]}. What fraction is A, and how many more ${NAME[d][1]} take it to $1$?`, answer: `${n}/${d}, ${d - n}`, answerDisplay: `$${F(n, d)}$, and $${d - n}$ more`, diagram: fline(1, d, [{ v: n / d, s: 'A' }]), worked: `A is $${F(n, d)}$, and $${d} - ${n} = ${d - n}$` }; },
    ],
    Hard: [
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), k = l / s, a = proper(rng, s), b = proper(rng, l); if (a * k === b) return null; const big = a * k > b ? [a, s] : [b, l]; return { clue: `Use the number line to find which is larger: $${F(a, s)}$ or $${F(b, l)}$.`, ...asIs(...big), diagram: fline(1, l, [], true), worked: `$${F(a, s)} = ${F(a * k, l)}$, and $${Math.max(a * k, b)} > ${Math.min(a * k, b)}$: the larger is $${F(...big)}$` }; },
        (rng, lvl) => { const d = rc(rng, [3, 4, 5]), w = rc(rng, [2, 3]), n = ri(rng, d + 1, w * d - 1); if (n % d === 0) return null; return { clue: `A number line from $0$ to $${w}$ is marked in ${NAME[d][1]}. What number is at the ${n}th mark after $0$?`, ...overOne(lvl, n, d), worked: `Each mark is $${F(1, d)}$: $${n} \\times ${F(1, d)} = ${F(n, d)}${lvl.rank < 3 ? '' : ` = ${mixTex(n, d)}`}$` }; },
        (rng, lvl) => { const d = lineD(rng, lvl), a = ri(rng, 1, d - 3); return { clue: `What fraction is halfway between $${F(a, d)}$ and $${F(a + 2, d)}$?`, ...asIs(a + 1, d), worked: `They are $2$ ${NAME[d][1]} apart, so halfway is one ${NAME[d][0]} on: $${F(a + 1, d)}$` }; },
        (rng, lvl) => { const d = rc(rng, [3, 4, 5, 6]), n = ri(rng, d + 1, 2 * d - 1); return { clue: `The line goes from $0$ to $2$. What number does the point show? Give it as ${lvl.rank < 3 ? 'a fraction greater than one' : 'a mixed numeral'}.`, ...(lvl.rank < 3 ? asIs(n, d) : simplest(n, d)), diagram: fline(2, d, [{ v: n / d, s: '?' }]), worked: `It is $${n}$ ${NAME[d][1]} from $0$: $${F(n, d)}${lvl.rank < 3 ? '' : ` = ${mixTex(n, d)}`}$` }; },
        (rng) => { const p = who(rng), [s, l] = rc(rng, [[3, 4], [4, 5], [5, 8], [3, 5]]); return { clue: `${p} marks $${F(1, s)}$ to the left of $${F(1, l)}$ on a number line. Is that right? Explain.`, answer: 'No', answerDisplay: `No, $${F(1, s)}$ is larger, so it goes to the right`, worked: `${NAME[s][1][0].toUpperCase() + NAME[s][1].slice(1)} are bigger parts than ${NAME[l][1]}, so $${F(1, s)} > ${F(1, l)}$: no` }; },
        (rng, lvl) => { const d = rc(rng, lvl.rank < 3 ? [4, 6, 8, 10] : [4, 6, 8, 10, 12]); return { clue: `How many ${NAME[d][1]} is it from $${F(1, 2)}$ to $1$ on a number line?`, answer: String(d / 2), worked: `$${F(1, 2)} = ${F(d / 2, d)}$ and $1 = ${F(d, d)}$: $${d} - ${d / 2} = ${d / 2}$` }; },
    ],
}, [2, 3]);

// ─── Equivalent fractions (Stages 2 and 3) ───────────────────────────────────
const equivalent = gate({
    Easy: [
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), k = l / s; return { clue: `The strips are the same length. How many parts of the second strip are needed to match $${F(a, s)}$?`, answer: String(a * k), diagram: strips([{ parts: s, shaded: a }, { parts: l, shaded: 0 }]), worked: `Each ${NAME[s][0]} is $${k}$ ${NAME[l][1]}: $${a} \\times ${k} = ${a * k}$` }; },
        (rng, lvl) => { const d = rc(rng, lvl.rank < 3 ? [4, 6, 8, 10] : [4, 6, 8, 10, 12]); return { clue: `Complete: $${F(1, 2)} = ${F('\\square', d)}$.`, answer: String(d / 2), worked: `Half of $${d}$ is $${d / 2}$: $${F(d / 2, d)}$, so $${d / 2}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), k = l / s; return { clue: `Complete: $${F(a, s)} = ${F('\\square', l)}$.`, answer: String(a * k), worked: `$${s} \\times ${k} = ${l}$, so $${a} \\times ${k} = ${a * k}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)); return { clue: `How many ${NAME[l][1]} are in one ${NAME[s][0]}?`, answer: String(l / s), worked: `$${F(1, s)} = ${F(l / s, l)}$: $${l / s}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), k = l / s; return { clue: `Is $${F(a, s)}$ equal to $${F(a * k, l)}$?`, answer: 'Yes', worked: `$${F(a, s)} = ${F(`${a} \\times ${k}`, `${s} \\times ${k}`)} = ${F(a * k, l)}$: yes` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), k = l / s; return { clue: `Write a fraction equal to $${F(a, s)}$ with a denominator of $${l}$.`, ...asIs(a * k, l), worked: `Multiply top and bottom by $${k}$: $${F(a * k, l)}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), k = l / s; return { clue: `Complete: $${F(a, s)} = ${F(a * k, '\\square')}$.`, answer: String(l), worked: `$${a} \\times ${k} = ${a * k}$, so $${s} \\times ${k} = ${l}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), k = l / s; return { clue: `Write $${F(a * k, l)}$ as ${NAME[s][1]}.`, ...asIs(a, s), worked: `Every $${k}$ ${NAME[l][1]} make one ${NAME[s][0]}: $${a * k} \\div ${k} = ${a}$, so $${F(a, s)}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), k = l / s; const wrong = [[a + 1, l], [a * k, l + 1 === l ? l : s * k + s]].map(([n, d]) => (n < d ? [n, d] : [n - 1, d])); const opts = shuffled(rng, [[a * k, l], ...wrong]); if (new Set(opts.map(([n, d]) => n / d)).size < 3) return null; return { clue: `Which of these is equal to $${F(a, s)}$: ${andList(opts.map(([n, d]) => `$${F(n, d)}$`)).replace(/ and /, ' or ')}?`, ...asIs(a * k, l), worked: `$${F(a, s)} = ${F(a * k, l)}$, so $${F(a * k, l)}$` }; },
        (rng, lvl) => { const d = rc(rng, lvl.rank < 3 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6]), a = proper(rng, d); return { clue: `Write two fractions equal to $${F(a, d)}$.`, answer: `${2 * a}/${2 * d}, ${3 * a}/${3 * d}`, answerDisplay: `For example $${F(2 * a, 2 * d)}$ and $${F(3 * a, 3 * d)}$`, worked: `Multiply top and bottom by $2$ and by $3$: $${F(2 * a, 2 * d)}$ and $${F(3 * a, 3 * d)}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), k = l / s, o = rc(rng, [3, 4, 5].filter(x => x !== s && x !== l)), b = proper(rng, o); if (b / o === a / s) return null; const rows = shuffled(rng, [[s, a], [l, a * k], [o, b]]); const lab = ['A', 'B', 'C']; const eq = rows.map((r, i) => (r[0] === o ? null : lab[i])).filter(Boolean); return { clue: 'Which two strips show equal fractions?', answer: eq.join(', '), answerDisplay: `${eq[0]} and ${eq[1]}`, diagram: strips(rows.map(([p, sh], i) => ({ parts: p, shaded: sh, s: lab[i] }))), worked: `$${F(a, s)} = ${F(a * k, l)}$: ${eq[0]} and ${eq[1]}` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), k = l / s; return { clue: `Complete: $${F('\\square', s)} = ${F(a * k, l)}$.`, answer: String(a), worked: `$${l} \\div ${k} = ${s}$, so $${a * k} \\div ${k} = ${a}$` }; },
    ],
    Hard: [
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), k = l / s, b = a * k + rc(rng, [-1, 1]); if (b <= 0 || b >= l) return null; return { clue: `Are $${F(a, s)}$ and $${F(b, l)}$ equal? Explain.`, answer: 'No', answerDisplay: `No, $${F(a, s)} = ${F(a * k, l)}$`, worked: `$${F(a, s)} = ${F(a * k, l)}$, not $${F(b, l)}$: no` }; },
        (rng, lvl) => { const s = rc(rng, [2, 3, 4, 5]), a = proper(rng, s), k1 = 2, k2 = rc(rng, lvl.rank < 3 ? [3] : [3, 4]); if (s * k2 > (lvl.rank < 3 ? 10 : 20)) return null; return { clue: `Complete: $${F(a, s)} = ${F('\\square', s * k1)} = ${F('\\square', s * k2)}$.`, answer: `${a * k1}, ${a * k2}`, answerDisplay: `$${F(a * k1, s * k1)} = ${F(a * k2, s * k2)}$`, worked: `Multiply by $${k1}$ and by $${k2}$: $${a * k1}$ and $${a * k2}$` }; },
        (rng) => { const p = who(rng), s = rc(rng, [2, 3, 4, 5]), a = proper(rng, s); return { clue: `${p} says $${F(a, s)} = ${F(a + 1, s + 1)}$ because you add $1$ to the top and the bottom. Is that right? Explain.`, answer: 'No', answerDisplay: `No, adding changes the size; multiply instead`, worked: `$${F(a, s)} = ${F(2 * a, 2 * s)}$, and $${F(a + 1, s + 1)}$ is a different size: no` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), k = l / s; if (gcd(a, s) !== 1) return null; return { clue: lvl.rank < 3 ? `Write $${F(a * k, l)}$ using the smallest denominator you can.` : `Write $${F(a * k, l)}$ in simplest form.`, ...asIs(a, s), worked: `Divide top and bottom by $${k}$: $${F(a, s)}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), k = l / s; return { clue: `How many ${NAME[l][1]} are equal to $${F(a, s)}$?`, answer: String(a * k), worked: `One ${NAME[s][0]} is $${k}$ ${NAME[l][1]}, so $${a} \\times ${k} = ${a * k}$` }; },
        (rng, lvl) => { const [s, l] = lvl.rank < 3 ? rc(rng, [[2, 10], [5, 10]]) : rc(rng, [[2, 100], [4, 100], [5, 100], [10, 100], [20, 100], [25, 100]]), a = proper(rng, s), k = l / s; return { clue: `Write $${F(a, s)}$ as ${NAME[l][1]}.`, ...asIs(a * k, l), worked: `$${s} \\times ${k} = ${l}$, so $${a} \\times ${k} = ${a * k}$: $${F(a * k, l)}$` }; },
    ],
}, [2, 3]);

// ─── Fractions greater than one: mixed numerals (Stages 2 and 3) ─────────────
const mDen = (rng, lvl) => rc(rng, lvl.rank < 3 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6, 8, 10]);
const mRest = (rng, lvl, d) => (lvl.rank < 3 ? proper(rng, d) : cop(rng, d));
const mixedOp = gate({
    Easy: [
        (rng, lvl) => { const d = rc(rng, [3, 4, 5, 6]), r = mRest(rng, lvl, d), n = d + r; return { clue: `Each strip is one whole. Write the shaded amount as ${lvl.rank < 3 ? 'a fraction' : 'a mixed numeral'}.`, ...(lvl.rank < 3 ? asIs(n, d) : simplest(n, d)), diagram: strips([{ parts: d, shaded: d }, { parts: d, shaded: r }]), worked: `One whole and ${nameOf(r, d)} more: $${lvl.rank < 3 ? F(n, d) : `1${F(r, d)}`}$` }; },
        (rng, lvl) => { const d = mDen(rng, lvl), w = ri(rng, 2, 5); return { clue: `How many ${NAME[d][1]} make $${w}$ wholes?`, answer: String(w * d), worked: `$${d}$ ${NAME[d][1]} in each whole: $${w} \\times ${d} = ${w * d}$` }; },
        (rng, lvl) => { const d = mDen(rng, lvl), n = rng() < 0.5 ? proper(rng, d) : ri(rng, d + 1, 3 * d); return { clue: `Is $${F(n, d)}$ more than one or less than one?`, answer: n > d ? 'More' : 'Less', answerDisplay: n > d ? 'More than one' : 'Less than one', worked: `$1 = ${F(d, d)}$, and $${n} ${n > d ? '>' : '<'} ${d}$: ${n > d ? 'more' : 'less'}` }; },
        (rng, lvl) => { const d = mDen(rng, lvl), w = ri(rng, 1, 2), r = mRest(rng, lvl, d), n = w * d + r; return { clue: lvl.rank < 3 ? `$${F(n, d)}$ is how many wholes and how many ${NAME[d][1]}?` : `Write $${F(n, d)}$ as a mixed numeral.`, ...(lvl.rank < 3 ? { answer: `${w}, ${r}`, answerDisplay: `$${w}$ ${w === 1 ? 'whole' : 'wholes'} and ${nameOf(r, d)}` } : simplest(n, d)), worked: `$${n} \\div ${d} = ${w}$ remainder $${r}$: $${w}${F(r, d)}$` }; },
        (rng, lvl) => { const d = mDen(rng, lvl), w = ri(rng, 1, 3), r = mRest(rng, lvl, d); return { clue: lvl.rank < 3 ? `How many ${NAME[d][1]} are in $${w}${F(r, d)}$?` : `Write $${w}${F(r, d)}$ as an improper fraction.`, ...(lvl.rank < 3 ? { answer: String(w * d + r) } : asIs(w * d + r, d)), worked: `$${w} \\times ${d} + ${r} = ${w * d + r}$${lvl.rank < 3 ? '' : `, so $${F(w * d + r, d)}$`}` }; },
        (rng, lvl) => { const d = mDen(rng, lvl), k = ri(rng, 2, 4); return { clue: `Write $${F(k * d, d)}$ as a whole number.`, answer: String(k), worked: `$${k * d} \\div ${d} = ${k}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const d = rc(rng, [2, 3, 4]), n = ri(rng, 2 * d + 1, 3 * d - 1); return { clue: `What number does the point show? Give it as ${lvl.rank < 3 ? 'a fraction' : 'a mixed numeral'}.`, ...(lvl.rank < 3 ? asIs(n, d) : simplest(n, d)), diagram: fline(3, d, [{ v: n / d, s: '?' }]), worked: `$${n}$ ${NAME[d][1]} from $0$: $${F(n, d)}${lvl.rank < 3 ? '' : ` = ${mixTex(n, d)}`}$` }; },
        (rng, lvl) => { const d = mDen(rng, lvl), w = ri(rng, 1, 2), r = mRest(rng, lvl, d); const a = w * d + r, list = shuffled(rng, [[a, d, 'm'], [a + 1 + ri(rng, 0, 2), d, 'f'], [Math.max(1, a - 1 - ri(rng, 0, d)), d, 'f']]); if (new Set(list.map(x => x[0])).size < 3) return null; const show = ([n, dd, k]) => (k === 'm' ? `${w}${F(r, dd)}` : F(n, dd)); const s = [...list].sort((p, q) => p[0] - q[0]); return { clue: `Order from smallest to largest: ${andList(list.map(x => `$${show(x)}$`))}.`, answer: s.map(x => (x[2] === 'm' ? `${w} ${r}/${d}` : `${x[0]}/${d}`)).join(', '), answerDisplay: s.map(x => `$${show(x)}$`).join(', '), worked: `$${w}${F(r, d)} = ${F(a, d)}$: $${s.map(show).join(' < ')}$` }; },
        (rng, lvl) => { const d = mDen(rng, lvl), w = ri(rng, 1, 4), n = w * d + rc(rng, [-1, 1]) * ri(rng, 1, d - 1); return { clue: `Which is larger: $${F(n, d)}$ or $${w}$?`, answer: n > w * d ? `${n}/${d}` : String(w), answerDisplay: n > w * d ? `$${F(n, d)}$` : `$${w}$`, worked: `$${w} = ${F(w * d, d)}$, so the larger is $${n > w * d ? F(n, d) : w}$` }; },
        (rng, lvl) => { const d = rc(rng, [2, 3, 4]), k = ri(rng, d + 1, 3 * d); if (k % d === 0) return null; return { clue: `One batch of muffins uses $${F(1, d)}$ of a cup of milk. How much milk do $${k}$ batches use? Give it as ${lvl.rank < 3 ? 'a fraction' : 'a mixed numeral'}.`, ...(lvl.rank < 3 ? asIs(k, d) : simplest(k, d)), unit: 'cups', worked: `$${k} \\times ${F(1, d)} = ${F(k, d)}${lvl.rank < 3 ? '' : ` = ${mixTex(k, d)}`}$ cups` }; },
        (rng) => { const n = ri(rng, 9, 23); if (n % 4 === 0) return null; return { clue: `A pizza is cut into quarters. How many whole pizzas can you make from $${n}$ quarter slices, and how many slices are left over?`, answer: `${Math.floor(n / 4)}, ${n % 4}`, answerDisplay: `$${Math.floor(n / 4)}$ pizzas, $${n % 4}$ ${n % 4 === 1 ? 'slice' : 'slices'} left`, worked: `$${n} \\div 4 = ${Math.floor(n / 4)}$ remainder $${n % 4}$` }; },
        (rng, lvl) => { const d = mDen(rng, lvl), w = ri(rng, 1, 3), r = mRest(rng, lvl, d); return { clue: `Complete: $${F(w * d + r, d)} = ${w}${F('\\square', d)}$.`, answer: String(r), worked: `$${w} \\times ${d} = ${w * d}$, and $${w * d + r} - ${w * d} = ${r}$` }; },
    ],
    Hard: [
        (rng, lvl) => { const d = mDen(rng, lvl), w = ri(rng, 3, 6), r = mRest(rng, lvl, d); return { clue: `Convert $${w}${F(r, d)}$ to ${lvl.rank < 3 ? `a fraction in ${NAME[d][1]}` : 'an improper fraction'}.`, ...asIs(w * d + r, d), worked: `$${w} \\times ${d} + ${r} = ${w * d + r}$: $${F(w * d + r, d)}$` }; },
        (rng, lvl) => { const d = mDen(rng, lvl), w = ri(rng, 1, 3), r = mRest(rng, lvl, d), a = w * d + r, b = a + rc(rng, [-2, -1, 1, 2]); if (b <= 0 || b === a) return null; return { clue: `Which is larger: $${F(b, d)}$ or $${w}${F(r, d)}$? Show how you know.`, answer: b > a ? `${b}/${d}` : `${w} ${r}/${d}`, answerDisplay: b > a ? `$${F(b, d)}$` : `$${w}${F(r, d)}$`, worked: `$${w}${F(r, d)} = ${F(a, d)}$, and $${Math.max(a, b)} > ${Math.min(a, b)}$: the larger is $${b > a ? F(b, d) : `${w}${F(r, d)}`}$` }; },
        (rng, lvl) => { const p = who(rng), d = rc(rng, [3, 4, 5]), n = ri(rng, 2 * d + 1, 4 * d - 1); if (n % d === 0) return null; return { clue: `Each ribbon is cut into ${NAME[d][1]}. ${p} has $${n}$ pieces. How many whole ribbons is that? Give it as ${lvl.rank < 3 ? 'wholes and a fraction' : 'a mixed numeral'}.`, ...simplest(n, d), worked: `$${n} \\div ${d} = ${Math.floor(n / d)}$ remainder $${n % d}$: $${mixTex(n, d)}$` }; },
        (rng, lvl) => { const d = mDen(rng, lvl), w = ri(rng, 2, 5), r = mRest(rng, lvl, d); return { clue: `Find the missing number: $${F(w * d + r, d)} = \\square${F(r, d)}$.`, answer: String(w), worked: `$${w * d + r} - ${r} = ${w * d}$, and $${w * d} \\div ${d} = ${w}$` }; },
        (rng, lvl) => { const d = mDen(rng, lvl), w = ri(rng, 1, 2), r = mRest(rng, lvl, d), n = ri(rng, d + 1, 3 * d - 1), whole = ri(rng, 1, 3); const items = shuffled(rng, [[w * d + r, `${w}${F(r, d)}`, `${w} ${r}/${d}`], [n, F(n, d), `${n}/${d}`], [whole * d, String(whole), String(whole)]]); if (new Set(items.map(x => x[0])).size < 3) return null; const s = [...items].sort((p, q) => p[0] - q[0]); return { clue: `Order from smallest to largest: ${andList(items.map(x => `$${x[1]}$`))}.`, answer: s.map(x => x[2]).join(', '), answerDisplay: s.map(x => `$${x[1]}$`).join(', '), worked: `As ${NAME[d][1]}: $${s.map(x => F(x[0], d)).join(' < ')}$, so $${s.map(x => x[1]).join(' < ')}$` }; },
        (rng, lvl) => { const d = mDen(rng, lvl), w = ri(rng, 1, 4), r = mRest(rng, lvl, d); return { clue: `What must be added to $${w}${F(r, d)}$ to make $${w + 1}$?`, ...asIs(d - r, d), worked: `$${w}${F(r, d)} + ${F(d - r, d)} = ${w}${F(d, d)} = ${w + 1}$, so add $${F(d - r, d)}$` }; },
    ],
}, [2, 3]);

// ─── Compare and order (Stage 3) ─────────────────────────────────────────────
const cmpSign = (x, y) => (x > y ? '>' : x < y ? '<' : '=');
const compare = gate({
    Easy: [
        (rng, lvl) => { const d = rc(rng, dens(lvl).filter(x => x >= 5)), a = proper(rng, d), b = proper(rng, d); if (a === b) return null; return { clue: `Write $<$, $>$ or $=$: $${F(a, d)} \\;\\square\\; ${F(b, d)}$.`, answer: cmpSign(a, b), answerDisplay: `$${F(a, d)} ${cmpSign(a, b)} ${F(b, d)}$`, worked: `Same denominator: compare $${a}$ and $${b}$, so $${cmpSign(a, b)}$` }; },
        (rng) => { const a = ri(rng, 1, 4), [b, c] = shuffled(rng, rc(rng, [[5, 8], [6, 10], [5, 12], [8, 10], [6, 9]])); return { clue: `Which is larger: $${F(a, b)}$ or $${F(a, c)}$?`, ...asIs(a, Math.min(b, c)), worked: `Same numerator; ${NAME[Math.min(b, c)] ? NAME[Math.min(b, c)][1] : `$${Math.min(b, c)}$ths`} are bigger parts, so $${F(a, Math.min(b, c))}$` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl).filter(x => x >= 3)), n = proper(rng, d); if (2 * n === d) return null; return { clue: `Is $${F(n, d)}$ more or less than $${F(1, 2)}$?`, answer: 2 * n > d ? 'More' : 'Less', answerDisplay: 2 * n > d ? 'More than one half' : 'Less than one half', worked: `$${F(1, 2)} = ${F(d, 2 * d)}$ and $${F(n, d)} = ${F(2 * n, 2 * d)}$; $${2 * n} ${2 * n > d ? '>' : '<'} ${d}$: ${2 * n > d ? 'more' : 'less'}` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), b = proper(rng, l), k = l / s; if (a * k === b) return null; const big = a * k > b ? 'A' : 'B'; return { clue: 'The strips are the same length. Which strip shows the larger fraction?', answer: big, diagram: strips([{ parts: s, shaded: a, s: 'A' }, { parts: l, shaded: b, s: 'B' }]), worked: `$${F(a, s)} = ${F(a * k, l)}$ and B is $${F(b, l)}$: strip ${big}` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl).filter(x => x >= 6)), ns = [...new Set([ri(rng, 1, d - 1), ri(rng, 1, d - 1), ri(rng, 1, d - 1)])]; if (ns.length < 3) return null; const s = [...ns].sort((p, q) => q - p); return { clue: `Order from largest to smallest: ${andList(ns.map(n => `$${F(n, d)}$`))}.`, answer: s.map(n => `${n}/${d}`).join(', '), answerDisplay: s.map(n => `$${F(n, d)}$`).join(', '), worked: `Same denominator: $${s.map(n => F(n, d)).join(' > ')}$` }; },
        (rng) => { const [a, b] = shuffled(rng, rc(rng, [[4, 6], [5, 8], [3, 10], [6, 12], [4, 9]])); const best = Math.max(a, b); return { clue: `Which is closer to $1$: $${F(a - 1, a)}$ or $${F(b - 1, b)}$?`, ...asIs(best - 1, best), worked: `Each is one part less than $1$, and $${F(1, best)}$ is the smaller part: $${F(best - 1, best)}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), a = proper(rng, s), b = proper(rng, l), k = l / s; return { clue: `Write $<$, $>$ or $=$: $${F(a, s)} \\;\\square\\; ${F(b, l)}$.`, answer: cmpSign(a * k, b), answerDisplay: `$${F(a, s)} ${cmpSign(a * k, b)} ${F(b, l)}$`, worked: `$${F(a, s)} = ${F(a * k, l)}$, and $${a * k}$ ${a * k > b ? 'is more than' : a * k < b ? 'is less than' : 'equals'} $${b}$: $${cmpSign(a * k, b)}$` }; },
        (rng) => { const l = rc(rng, [8, 10, 12]), ds = shuffled(rng, l === 8 ? [2, 4, 8] : l === 10 ? [2, 5, 10] : [3, 4, 12]); const fr = ds.map(d => [proper(rng, d), d]); if (new Set(fr.map(([n, d]) => n * l / d)).size < 3) return null; const s = sortFr(fr); return { clue: `Order from smallest to largest: ${andList(frList(fr))}.`, answer: s.map(([n, d]) => `${n}/${d}`).join(', '), answerDisplay: frList(s).join(', '), worked: `As ${NAME[l][1]}: $${s.map(([n, d]) => F(n * l / d, l)).join(' < ')}$` }; },
        (rng) => { const l = rc(rng, [8, 10, 12]), ds = l === 8 ? [2, 4, 8, 8] : l === 10 ? [2, 5, 10, 10] : [3, 4, 6, 12]; const fr = ds.map(d => [proper(rng, d), d]); const v = fr.map(([n, d]) => n * l / d); if (new Set(v).size < 4) return null; const best = fr[v.indexOf(Math.max(...v))]; return { clue: `Which is the largest: ${andList(frList(shuffled(rng, fr))).replace(/ and /, ' or ')}?`, ...asIs(...best), worked: `As ${NAME[l][1]}: ${v.map(x => `$${F(x, l)}$`).join(', ')}; the largest is $${F(...best)}$` }; },
        (rng, lvl) => { const fr = [...new Set(Array.from({ length: 4 }, () => { const d = rc(rng, dens(lvl).filter(x => x >= 3)); return `${proper(rng, d)}/${d}`; }))].map(s => s.split('/').map(Number)).filter(([n, d]) => 2 * n !== d); if (fr.length < 3) return null; const less = fr.filter(([n, d]) => 2 * n < d); return { clue: `Which of these are less than $${F(1, 2)}$: ${andList(frList(fr))}?`, answer: less.length ? less.map(([n, d]) => `${n}/${d}`).join(', ') : 'None', answerDisplay: less.length ? frList(less).join(', ') : 'None of them', worked: `A fraction is less than a half when its numerator is less than half its denominator: ${less.length ? `$${less.map(([n, d]) => F(n, d)).join(',\\ ')}$` : 'none'}` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl).filter(x => x >= 3)), a = proper(rng, d); if (a + 1 > d) return null; return { clue: `Find a fraction between $${F(a, d)}$ and $${F(a + 1, d)}$.`, ...simplest(2 * a + 1, 2 * d), answerDisplay: `For example $${F(2 * a + 1, 2 * d)}$`, worked: `With a denominator of $${2 * d}$: $${F(2 * a, 2 * d)}$ and $${F(2 * a + 2, 2 * d)}$, with $${F(2 * a + 1, 2 * d)}$ between` }; },
        (rng, lvl) => { const [p, q] = two(rng), [s, l] = rc(rng, related(lvl)), a = proper(rng, s), b = proper(rng, l), k = l / s; if (a * k === b) return null; return { clue: `${p} ran $${F(a, s)}$ of a kilometre and ${q} ran $${F(b, l)}$ of a kilometre. Who ran further?`, answer: a * k > b ? p : q, worked: `$${F(a, s)} = ${F(a * k, l)}$, and $${Math.max(a * k, b)} > ${Math.min(a * k, b)}$: ${a * k > b ? p : q}` }; },
    ],
    Hard: [
        (rng) => { const d = rc(rng, [3, 4, 5, 6]), items = shuffled(rng, [[d + 1, d], [2 * d - 1, d], [2 * d + 1, d], [d * 3 - 1, d]].map(([n, dd], i) => [n, dd, i % 2 ? 'm' : 'f'])); const s = [...items].sort((p, q) => p[0] - q[0]); const show = ([n, dd, k]) => (k === 'm' ? mixTex(n, dd) : F(n, dd)); return { clue: `Order from smallest to largest: ${andList(items.map(x => `$${show(x)}$`))}.`, answer: s.map(([n, dd]) => `${n}/${dd}`).join(', '), answerDisplay: s.map(x => `$${show(x)}$`).join(', '), worked: `As ${NAME[d][1]}: $${s.map(([n, dd]) => F(n, dd)).join(' < ')}$` }; },
        (rng) => { const lo = rc(rng, [[1, 3], [2, 5], [3, 8], [1, 4], [2, 7]]), hi = rc(rng, [[3, 5], [5, 8], [2, 3], [4, 7], [7, 12]]); const pair = shuffled(rng, [lo, hi]); return { clue: `Use $${F(1, 2)}$ to decide which is larger: $${F(...pair[0])}$ or $${F(...pair[1])}$.`, ...asIs(...hi), worked: `$${F(...lo)}$ is less than a half and $${F(...hi)}$ is more than a half: $${F(...hi)}$` }; },
        (rng) => { const [a, b] = rc(rng, [[[2, 3], [3, 4]], [[3, 4], [5, 6]], [[2, 5], [1, 3]], [[3, 8], [1, 3]], [[5, 6], [7, 8]], [[3, 5], [2, 3]]]); const c = a[1] * b[1] / gcd(a[1], b[1]), x = a[0] * c / a[1], y = b[0] * c / b[1]; const pair = shuffled(rng, [a, b]); const big = x > y ? a : b; return { clue: `Which is larger: $${F(...pair[0])}$ or $${F(...pair[1])}$?`, ...asIs(...big), worked: `Use a common denominator of $${c}$: $${F(x, c)}$ and $${F(y, c)}$, so $${F(...big)}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl).filter(([, L]) => L <= 10)), a = proper(rng, s), b = proper(rng, l), k = l / s; if (a * k === b) return null; const lo = Math.min(a * k, b), hi = Math.max(a * k, b); return { clue: `What fraction is halfway between $${F(a, s)}$ and $${F(b, l)}$?`, ...simplest(lo + hi, 2 * l), worked: `$${F(a, s)} = ${F(a * k, l)}$; halfway between $${F(2 * lo, 2 * l)}$ and $${F(2 * hi, 2 * l)}$ is $${F(lo + hi, 2 * l)} = ${mixTex(lo + hi, 2 * l)}$` }; },
        (rng) => { const d = rc(rng, [4, 5, 6, 8]), w = ri(rng, 1, 2), r = proper(rng, d); const list = shuffled(rng, [[w * d + r, d, `${w}${F(r, d)}`, `${w} ${r}/${d}`], [(w + 1) * d, d, String(w + 1), String(w + 1)], [w * d + r - 1 > w * d ? w * d + r - 1 : w * d - 1, d, null, null]]); list.forEach(x => { if (!x[2]) { x[2] = F(x[0], d); x[3] = `${x[0]}/${d}`; } }); const s = [...list].sort((p, q) => q[0] - p[0]); return { clue: `Order from largest to smallest: ${andList(list.map(x => `$${x[2]}$`))}.`, answer: s.map(x => x[3]).join(', '), answerDisplay: s.map(x => `$${x[2]}$`).join(', '), worked: `As ${NAME[d][1]}: $${s.map(x => F(x[0], d)).join(' > ')}$` }; },
        (rng) => { const p = who(rng), [s, l] = rc(rng, [[4, 8], [3, 6], [5, 10], [6, 12]]); return { clue: `${p} says $${F(1, l)} > ${F(1, s)}$ because $${l} > ${s}$. Is that right? Explain.`, answer: 'No', answerDisplay: `No, $${F(1, s)}$ is larger`, worked: `More parts means smaller parts: $${F(1, s)} = ${F(l / s, l)}$, so $${F(1, l)} < ${F(1, s)}$: no` }; },
    ],
}, [3]);

// ─── Add and subtract with related denominators (Stage 3) ────────────────────
const addSub = gate({
    Easy: [
        (rng, lvl) => { const d = rc(rng, dens(lvl).filter(x => x >= 5)), a = ri(rng, 1, d - 2), b = ri(rng, 1, d - 1 - a); return { clue: `Work out $${F(a, d)} + ${F(b, d)}$.`, ...simplest(a + b, d), worked: `Same denominator, add the numerators: $${F(a + b, d)}${gcd(a + b, d) > 1 ? ` = ${mixTex(a + b, d)}` : ''}$` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl).filter(x => x >= 5)), a = ri(rng, 2, d - 1), b = ri(rng, 1, a - 1); return { clue: `Work out $${F(a, d)} - ${F(b, d)}$.`, ...simplest(a - b, d), worked: `Subtract the numerators: $${F(a - b, d)}${gcd(a - b, d) > 1 ? ` = ${mixTex(a - b, d)}` : ''}$` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl)), a = proper(rng, d); return { clue: `Work out $1 - ${F(a, d)}$.`, ...asIs(d - a, d), ...(gcd(d - a, d) > 1 ? simplest(d - a, d) : {}), worked: `$1 = ${F(d, d)}$, so $${F(d, d)} - ${F(a, d)} = ${F(d - a, d)}${gcd(d - a, d) > 1 ? ` = ${mixTex(d - a, d)}` : ''}$` }; },
        (rng, lvl) => { const p = who(rng), d = rc(rng, [5, 6, 8, 10, 12]), a = ri(rng, 1, d - 2), b = ri(rng, 1, d - 1 - a); void lvl; return { clue: `${p} reads $${F(a, d)}$ of a book on Monday and $${F(b, d)}$ on Tuesday. What fraction of the book has ${p} read?`, ...simplest(a + b, d), worked: `$${F(a, d)} + ${F(b, d)} = ${F(a + b, d)}${gcd(a + b, d) > 1 ? ` = ${mixTex(a + b, d)}` : ''}$` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl).filter(x => x >= 3)), a = proper(rng, d); return { clue: `Find the missing fraction: $${F(a, d)} + \\square = 1$.`, ...asIs(d - a, d), worked: `$1 = ${F(d, d)}$, and $${d} - ${a} = ${d - a}$: $${F(d - a, d)}$` }; },
        (rng, lvl) => { const d = rc(rng, dens(lvl).filter(x => x >= 3)), a = ri(rng, 2, d - 1), b = ri(rng, d - a + 1, d - 1); return { clue: `Work out $${F(a, d)} + ${F(b, d)}$. Give the answer as a mixed numeral.`, ...simplest(a + b, d), worked: `$${F(a + b, d)} = ${mixTex(a + b, d)}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), k = l / s, a = proper(rng, s), b = proper(rng, l); return { clue: `Work out $${F(a, s)} + ${F(b, l)}$.`, ...simplest(a * k + b, l), worked: `$${F(a, s)} = ${F(a * k, l)}$, so $${F(a * k, l)} + ${F(b, l)} = ${F(a * k + b, l)}${gcd(a * k + b, l) > 1 || a * k + b > l ? ` = ${mixTex(a * k + b, l)}` : ''}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), k = l / s, a = proper(rng, s), b = ri(rng, 1, a * k - 1); if (b < 1) return null; return { clue: `Work out $${F(a, s)} - ${F(b, l)}$.`, ...simplest(a * k - b, l), worked: `$${F(a, s)} = ${F(a * k, l)}$, so $${F(a * k, l)} - ${F(b, l)} = ${F(a * k - b, l)}${gcd(a * k - b, l) > 1 ? ` = ${mixTex(a * k - b, l)}` : ''}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), k = l / s, a = proper(rng, s), b = proper(rng, l); if (a * k + b >= l) return null; return { clue: `A jug is $${F(a, s)}$ full of juice, and $${F(b, l)}$ of a jug more is poured in. How full is the jug now?`, ...simplest(a * k + b, l), worked: `$${F(a * k, l)} + ${F(b, l)} = ${F(a * k + b, l)}${gcd(a * k + b, l) > 1 ? ` = ${mixTex(a * k + b, l)}` : ''}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), k = l / s, a = proper(rng, s), t = ri(rng, a * k + 1, l); return { clue: `Find the missing fraction: $${F(a, s)} + \\square = ${F(t, l)}$.`, ...simplest(t - a * k, l), worked: `$${F(a, s)} = ${F(a * k, l)}$, and $${t} - ${a * k} = ${t - a * k}$: $${F(t - a * k, l)}${gcd(t - a * k, l) > 1 ? ` = ${mixTex(t - a * k, l)}` : ''}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), k = l / s, a = proper(rng, s), b = proper(rng, l); if (a * k + b >= l) return null; return { clue: `How much more is needed to make $1$: $${F(a, s)} + ${F(b, l)}$?`, ...simplest(l - a * k - b, l), worked: `$${F(a * k, l)} + ${F(b, l)} = ${F(a * k + b, l)}$, and $1 - ${F(a * k + b, l)} = ${F(l - a * k - b, l)}${gcd(l - a * k - b, l) > 1 ? ` = ${mixTex(l - a * k - b, l)}` : ''}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), k = l / s, a = ri(rng, 1, s - 1), b = ri(rng, l - a * k + 1, l - 1); if (b < 1 || a * k + b <= l) return null; return { clue: `Work out $${F(a, s)} + ${F(b, l)}$. Give the answer as a mixed numeral.`, ...simplest(a * k + b, l), worked: `$${F(a * k, l)} + ${F(b, l)} = ${F(a * k + b, l)} = ${mixTex(a * k + b, l)}$` }; },
    ],
    Hard: [
        (rng) => { const [x, y, z] = rc(rng, [[2, 4, 8], [2, 6, 12], [3, 6, 12], [2, 5, 10], [4, 8, 8]]), a = proper(rng, x), b = proper(rng, y), c = proper(rng, z), L = z; const sum = a * L / x + b * L / y + c; return { clue: `Work out $${F(a, x)} + ${F(b, y)} + ${F(c, z)}$.`, ...simplest(sum, L), worked: `As ${NAME[L][1]}: $${F(a * L / x, L)} + ${F(b * L / y, L)} + ${F(c, L)} = ${F(sum, L)} = ${mixTex(sum, L)}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), k = l / s, w = ri(rng, 1, 3), a = proper(rng, s), b = proper(rng, l); const tot = w * l + a * k + b; return { clue: `Work out $${w}${F(a, s)} + ${F(b, l)}$.`, ...simplest(tot, l), worked: `$${w}${F(a, s)} = ${w}${F(a * k, l)}$, and $${w}${F(a * k, l)} + ${F(b, l)} = ${mixTex(tot, l)}$` }; },
        (rng, lvl) => { const p = who(rng), [s, l] = rc(rng, related(lvl)), k = l / s, a = proper(rng, s), b = proper(rng, l); if (a * k + b >= l) return null; return { clue: `${p} has a $1$ metre ribbon. ${p} uses $${F(a, s)}$ of a metre for a card and $${F(b, l)}$ of a metre for a bow. What fraction of a metre is left?`, ...simplest(l - a * k - b, l), unit: 'm', worked: `$${F(a * k, l)} + ${F(b, l)} = ${F(a * k + b, l)}$, so $1 - ${F(a * k + b, l)} = ${F(l - a * k - b, l)}${gcd(l - a * k - b, l) > 1 ? ` = ${mixTex(l - a * k - b, l)}` : ''}$ m` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), k = l / s, w = ri(rng, 2, 4), b = proper(rng, l), a = proper(rng, s); if (a * k >= b) return null; const tot = w * l + a * k - b; return { clue: `Work out $${w}${F(a, s)} - ${F(b, l)}$.`, ...simplest(tot, l), worked: `$${w}${F(a, s)} = ${F(w * l + a * k, l)}$, and $${F(w * l + a * k, l)} - ${F(b, l)} = ${F(tot, l)} = ${mixTex(tot, l)}$` }; },
        (rng, lvl) => { const [s, l] = rc(rng, related(lvl)), k = l / s, a = proper(rng, s), b = proper(rng, l), c = proper(rng, s), dd = proper(rng, l); const x = a * k + b, y = c * k + dd; if (x === y) return null; return { clue: `Which total is larger: $${F(a, s)} + ${F(b, l)}$ or $${F(c, s)} + ${F(dd, l)}$?`, answer: x > y ? 'First' : 'Second', answerDisplay: `The ${x > y ? 'first' : 'second'} ($${mixTex(Math.max(x, y), l)}$)`, worked: `As ${NAME[l][1]}: $${F(x, l)}$ and $${F(y, l)}$, so the ${x > y ? 'first' : 'second'}` }; },
        (rng) => { const p = who(rng), [s, l] = rc(rng, [[2, 4], [3, 6], [4, 8], [5, 10]]), a = proper(rng, s), b = proper(rng, l); return { clue: `${p} says $${F(a, s)} + ${F(b, l)} = ${F(a + b, s + l)}$. Is that right? Explain, and give the correct answer.`, ...simplest(a * (l / s) + b, l), answerDisplay: `No, $${mixTex(a * (l / s) + b, l)}$`, worked: `Do not add denominators: $${F(a * (l / s), l)} + ${F(b, l)} = ${F(a * (l / s) + b, l)} = ${mixTex(a * (l / s) + b, l)}$` }; },
    ],
}, [3]);

// ─── Fractions of a collection or a quantity (Stages 2 and 3) ────────────────
const UNITS3 = [['metres', 'a kilometre', 1000, [2, 4, 5, 10, 8]], ['minutes', 'an hour', 60, [2, 3, 4, 5, 6, 10, 12]], ['grams', 'a kilogram', 1000, [2, 4, 5, 10, 8]], ['centimetres', 'a metre', 100, [2, 4, 5, 10]], ['millilitres', 'a litre', 1000, [2, 4, 5, 10, 8]]];
// Two amounts of one measure, told as a short story.
const TWO_PARTS = {
    metres: (p, a, b) => `${p} walks $${a}$ of a kilometre to the park and $${b}$ of a kilometre to the shop.`,
    minutes: (p, a, b) => `${p} spends $${a}$ of an hour on homework and $${b}$ of an hour reading.`,
    grams: (p, a, b) => `${p} uses $${a}$ of a kilogram of flour and $${b}$ of a kilogram of sugar.`,
    centimetres: (p, a, b) => `${p} cuts $${a}$ of a metre of ribbon, then $${b}$ of a metre more.`,
    millilitres: (p, a, b) => `${p} drinks $${a}$ of a litre of water in the morning and $${b}$ of a litre after lunch.`,
};
const fracOf = gate({
    Easy: [
        (rng, lvl) => { const d = rc(rng, lvl.rank < 3 ? [2, 3, 4, 5] : [3, 4, 5, 6, 8]), k = ri(rng, 2, lvl.rank < 3 ? 5 : 9); return { clue: `What is $${F(1, d)}$ of $${d * k}$?`, answer: String(k), worked: `Share $${d * k}$ into $${d}$ equal groups: $${d * k} \\div ${d} = ${k}$` }; },
        (rng) => { const d = rc(rng, [2, 3, 4]), c = rc(rng, [4, 6]), r = d === 3 ? 3 : 2, tot = r * c; if (tot % d) return null; return { clue: `How many counters are $${F(1, d)}$ of this group?`, answer: String(tot / d), diagram: counters(r, c, -1), worked: `$${tot} \\div ${d} = ${tot / d}$` }; },
        (rng, lvl) => { const d = rc(rng, [2, 4, 5, 10]), k = ri(rng, 2, lvl.rank < 3 ? 6 : 12), [thing] = rc(rng, [['stickers'], ['marbles'], ['cards'], ['books']]); return { clue: `${who(rng)} has $${d * k}$ ${thing} and gives away $${F(1, d)}$ of them. How many ${thing} are given away?`, answer: String(k), worked: `$${F(1, d)}$ of $${d * k}$ is $${d * k} \\div ${d} = ${k}$` }; },
        (rng, lvl) => { const k = ri(rng, 2, lvl.rank < 3 ? 10 : 25); return { clue: `What is half of $${2 * k}$, and what is a quarter of $${4 * k}$?`, answer: `${k}, ${k}`, answerDisplay: `$${k}$ and $${k}$`, worked: `$${2 * k} \\div 2 = ${k}$ and $${4 * k} \\div 4 = ${k}$` }; },
        (rng, lvl) => { const d = rc(rng, [2, 3, 4, 5, 10]), k = ri(rng, 2, lvl.rank < 3 ? 5 : 10); return { clue: `A class of $${d * k}$ ${d * k > 30 ? 'people' : 'children'} is split into $${d}$ equal teams. What fraction of the class is in each team, and how many is that?`, answer: `1/${d}, ${k}`, answerDisplay: `$${F(1, d)}$, which is $${k}$`, worked: `$${d}$ equal teams: $${F(1, d)}$ each, and $${d * k} \\div ${d} = ${k}$` }; },
        (rng, lvl) => { const d = rc(rng, [2, 4, 8, 10]), k = ri(rng, 2, lvl.rank < 3 ? 5 : 9); return { clue: `Find $${F(1, d)}$ of $\\$${d * k}$.`, answer: String(k), answerDisplay: `$${k}`, worked: `$\\$${d * k} \\div ${d} = \\$${k}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const d = rc(rng, lvl.rank < 3 ? [3, 4, 5] : [3, 4, 5, 6, 8, 10]), n = lvl.rank < 3 ? ri(rng, 2, d - 1) : cop(rng, d), k = ri(rng, 2, lvl.rank < 3 ? 5 : 12); if (n < 2) return null; return { clue: `What is $${F(n, d)}$ of $${d * k}$?`, answer: String(n * k), worked: `$${F(1, d)}$ of $${d * k}$ is $${k}$, so $${F(n, d)}$ is $${n} \\times ${k} = ${n * k}$` }; },
        (rng) => { const c = rc(rng, [4, 6]), r = 2, tot = r * c, d = c === 6 ? rc(rng, [3, 4]) : 4, n = ri(rng, 2, d - 1); return { clue: `How many counters should be shaded to show $${F(n, d)}$ of the group?`, answer: String(tot / d * n), diagram: counters(r, c, 0), worked: `$${F(1, d)}$ of $${tot}$ is $${tot / d}$, so $${F(n, d)}$ is $${n} \\times ${tot / d} = ${tot / d * n}$` }; },
        (rng, lvl) => { const [unit, of, total, ds] = lvl.rank < 3 ? rc(rng, [['centimetres', 'a metre', 100, [2, 4, 5, 10]], ['minutes', 'an hour', 60, [2, 3, 4]]]) : rc(rng, UNITS3), d = rc(rng, ds), n = proper(rng, d); return { clue: `How many ${unit} are in $${F(n, d)}$ of ${of}?`, answer: String(total / d * n), unit, worked: `${of[0].toUpperCase() + of.slice(1)} is $${total}$ ${unit}; $${total} \\div ${d} = ${total / d}$, and $${n} \\times ${total / d} = ${total / d * n}$` }; },
        (rng, lvl) => { const d = rc(rng, [3, 4, 5]), n = cop(rng, d), k = ri(rng, 2, lvl.rank < 3 ? 6 : 15); const p = who(rng); return { clue: `${p} has $${d * k}$ stickers and gives away $${F(n, d)}$ of them. How many stickers does ${p} have left?`, answer: String(d * k - n * k), worked: `$${F(n, d)}$ of $${d * k}$ is $${n * k}$, and $${d * k} - ${n * k} = ${d * k - n * k}$` }; },
        (rng, lvl) => { const d = rc(rng, [4, 5, 10]), n = cop(rng, d), k = ri(rng, 2, lvl.rank < 3 ? 5 : 20); return { clue: `A shirt costs $\\$${d * k}$. It is on sale for $${F(n, d)}$ of the price. What is the sale price?`, answer: String(n * k), answerDisplay: `$${n * k}`, worked: `$${F(1, d)}$ of $\\$${d * k}$ is $\\$${k}$, so the sale price is $${n} \\times \\$${k} = \\$${n * k}$` }; },
        (rng, lvl) => { const d1 = rc(rng, [2, 4]), d2 = rc(rng, [3, 5]), k = ri(rng, 1, lvl.rank < 3 ? 3 : 6), N = d1 * d2 * 2 * k; const a = N / d1, b = N / d2; return { clue: `Which is more: $${F(1, d1)}$ of $${N}$ or $${F(1, d2)}$ of $${N}$? By how much?`, answer: `${F(1, d1)}, ${a - b}`.replace(/\\frac\{(\d+)\}\{(\d+)\}/, '$1/$2'), answerDisplay: `$${F(1, d1)}$ of $${N}$, by $${a - b}$`, worked: `$${N} \\div ${d1} = ${a}$ and $${N} \\div ${d2} = ${b}$, so by $${a} - ${b} = ${a - b}$` }; },
    ],
    Hard: [
        (rng, lvl) => { const d = rc(rng, [2, 3, 4, 5]), k = ri(rng, 2, lvl.rank < 3 ? 8 : 15); return { clue: `$${F(1, d)}$ of a number is $${k}$. What is the number?`, answer: String(d * k), worked: `The whole is $${d}$ lots of $${k}$: $${d} \\times ${k} = ${d * k}$` }; },
        (rng, lvl) => { const d = rc(rng, lvl.rank < 3 ? [3, 4, 5] : [3, 4, 5, 6, 8]), n = ri(rng, 2, d - 1), k = ri(rng, 2, lvl.rank < 3 ? 6 : 12); if (gcd(n, d) > 1) return null; return { clue: `$${F(n, d)}$ of a number is $${n * k}$. What is the number?`, answer: String(d * k), worked: `$${F(1, d)}$ is $${n * k} \\div ${n} = ${k}$, so the whole is $${d} \\times ${k} = ${d * k}$` }; },
        (rng, lvl) => { const p = who(rng), d = rc(rng, [4, 5, 6]), k = ri(rng, 3, lvl.rank < 3 ? 6 : 10), N = d * k * 2; const spent = N / 2, rest = N - spent; return { clue: `${p} has $\\$${N}$, spends half on a book, then spends $${F(1, d)}$ of what is left on lunch. How much money is left?`, answer: String(rest - rest / d), answerDisplay: `$${rest - rest / d}`, worked: `Half of $\\$${N}$ is $\\$${spent}$, leaving $\\$${rest}$; $${F(1, d)}$ of $\\$${rest}$ is $\\$${rest / d}$, so $\\$${rest - rest / d}$ is left` }; },
        (rng, lvl) => { const [unit, , total, ds] = lvl.rank < 3 ? rc(rng, [["minutes", "an hour", 60, [2, 3, 4, 5, 6]], ["centimetres", "a metre", 100, [4, 5, 10]]]) : rc(rng, UNITS3), [d1, d2] = shuffled(rng, ds).slice(0, 2); if (!d2) return null; const n1 = proper(rng, d1), n2 = proper(rng, d2); const a = total / d1 * n1, b = total / d2 * n2; if (a + b >= total || a === b) return null; return { clue: `${TWO_PARTS[unit](who(rng), F(n1, d1), F(n2, d2))} How many ${unit} is that altogether?`, answer: String(a + b), unit, worked: `$${F(n1, d1)}$ of $${total}$ is $${a}$ and $${F(n2, d2)}$ of $${total}$ is $${b}$; $${a} + ${b} = ${a + b}$` }; },
        (rng, lvl) => { const d = rc(rng, [3, 4, 5]), n = cop(rng, d), k = ri(rng, 2, lvl.rank < 3 ? 5 : 10), left = (d - n) * k; return { clue: `After eating $${F(n, d)}$ of the grapes in a bowl, there are $${left}$ grapes left. How many grapes were there to start?`, answer: String(d * k), worked: `$${left}$ grapes are $${F(d - n, d)}$ of the bowl, so $${F(1, d)}$ is $${k}$ and the whole is $${d} \\times ${k} = ${d * k}$` }; },
        (rng, lvl) => { const [p, q] = two(rng), d1 = rc(rng, [3, 4]), d2 = rc(rng, [5, 6]), n1 = cop(rng, d1), n2 = cop(rng, d2), base = d1 * d2 * ri(rng, 1, lvl.rank < 3 ? 2 : 4); const a = base / d1 * n1, b = base / d2 * n2; if (a === b) return null; return { clue: `${p} and ${q} each have $${base}$ cards. ${p} gives away $${F(n1, d1)}$ of them and ${q} gives away $${F(n2, d2)}$. Who gives away more, and how many more?`, answer: `${a > b ? p : q}, ${Math.abs(a - b)}`, answerDisplay: `${a > b ? p : q}, by $${Math.abs(a - b)}$`, worked: `${p} gives $${a}$ and ${q} gives $${b}$: ${a > b ? p : q}, by $${Math.abs(a - b)}$` }; },
    ],
}, [2, 3]);

const KINDS = { parts, 'frac-line': fracLine, equivalent, mixed: mixedOp, compare, 'add-sub': addSub, 'fraction-of': fracOf };

export const genFractionsPrimary = primaryGenerator(KINDS);
