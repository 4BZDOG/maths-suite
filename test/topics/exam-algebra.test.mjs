// =============================================================
// test/topics/exam-algebra.test.mjs — verifiers for the exam-style
// Algebra / Equations / Linear Relationships / Algebraic Indices variants
// in generators/exam/algebra.js.
//
// Every answer is recomputed from the numbers printed in the clue, not
// from the generator's internals. Exclusive keys are driven through
// generateMathsQuestions(); extra variants are called directly via
// EXAM_OPS so that each one is exercised on its own.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS } from '../../generators/exam/algebra.js';
import { mulberry32, fracStr } from '../../generators/genUtils.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const EX_SEEDS = 15;
const EXTRA_SEEDS = 50;

// ---- helpers ------------------------------------------------------

// Evaluate a plain algebraic expression with variables set to distinct values.
const VALS_A = { a: 2, b: 3, m: 5, n: 7, p: 11, r: 13, s: 17, t: 19, x: 23, y: 29 };
const VALS_B = { a: 4, b: -2, m: 3, n: 6, p: 2, r: -5, s: 9, t: 1, x: -7, y: 8 };
function evalAlg(src, vals) {
    let e = src.replace(/\$/g, '').replace(/\\\$/g, '').replace(/\\times/g, '*').trim();
    e = e.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
    e = e.replace(/\^(\d+)/g, '**$1');
    e = e.replace(/(\d|[a-z]|\))(?=[a-z(])/g, '$1*');
    e = e.replace(/(\d)(?=\()/g, '$1*');
    e = e.replace(/[a-z]/g, ch => {
        assert.ok(ch in vals, `unmapped variable "${ch}" in "${src}"`);
        return `(${vals[ch]})`;
    });
    return Function(`"use strict"; return (${e});`)();
}
// Value of "A \div B" or a single expression, for both value sets.
function sameValue(lhs, rhs) {
    for (const vals of [VALS_A, VALS_B]) {
        const parts = lhs.split('\\div');
        const L = parts.length === 2 ? evalAlg(parts[0], vals) / evalAlg(parts[1], vals) : evalAlg(lhs, vals);
        const R = evalAlg(rhs, vals);
        if (Math.abs(L - R) > 1e-9) return false;
    }
    return true;
}
const mathSpan = (s) => (s.match(/\$([^$]+)\$/) || [])[1];
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

// Parse a monomial "-12a^2b" → { c, ve: {a:2, b:1} }.
function parseMono(s) {
    const m = s.match(/^(-?)(\d*)((?:[a-z](?:\^\d+)?)*)$/);
    if (!m) return null;
    const c = (m[1] ? -1 : 1) * (m[2] === '' ? 1 : Number(m[2]));
    const ve = {};
    for (const [, v, , e] of m[3].matchAll(/([a-z])(\^(\d+))?/g)) ve[v] = e ? Number(e) : 1;
    return { c, ve };
}
const gcdAbs = (a, b) => (b === 0 ? Math.abs(a) : gcdAbs(b, a % b));

// Rule "2x", "x", "-x", "8 - x", "-4 - 2x" evaluated at x.
function evalRule(rhs, x) {
    const e = rhs.replace(/(\d*)x/g, (_, d) => `(${d || 1}*${x})`);
    return Function(`"use strict"; return (${e});`)();
}

// ---- verifiers: (clue, answer, answerDisplay, diff) → error string | null
const VERIFY = {
    // ---- exclusive ----
    'Algebra/terminology': (clue, ans) => {
        if (clue.includes('\n(A)')) {
            return mcCheck(clue, ans, (opt) => /^\$\d*([a-z])\$ and \$\d*\1\$$/.test(opt), 'like terms');
        }
        // A-grade reverse form (find the coefficient k): "Simplify $kx + c1 - bx + c2$ ... result $mx + t$. Find $k$."
        if (/\$k\$\.$/.test(clue)) {
            const sgn = (g) => (g === '-' ? -1 : 1);
            const expr = clue.match(/\$(kx[^$]+)\$/)[1];
            const res = clue.match(/\$(-?\d+x[^$]*)\$/)[1];
            const [, c1g, c1m, bg, bm, c2g, c2m] = /^kx ([+-]) (\d+) ([+-]) (\d+)x ([+-]) (\d+)$/.exec(expr);
            const [, m, tg, tm] = /^(-?\d+)x ([+-]) (\d+)$/.exec(res);
            const k = Number(ans.replace(/^k=/, ''));
            const xcoef = k + sgn(bg) * Number(bm);
            if (xcoef !== Number(m)) return `x coefficient ${xcoef} vs ${m}`;
            const konst = sgn(c1g) * Number(c1m) + sgn(c2g) * Number(c2m);
            return konst === sgn(tg) * Number(tm) ? null : `constant ${konst} vs ${tm}`;
        }
        const expr = clue.match(/expression \$([^$]+)\$/)[1];
        const tokens = expr.replace(/ - /g, ' + -').split(' + ');
        if (/How many terms/.test(clue)) return ans === String(tokens.length) ? null : `count ${ans}`;
        if (/constant term/.test(clue)) {
            const k = tokens.find(t => /^-?\d+$/.test(t));
            return k !== undefined && Number(ans) === Number(k) ? null : `constant ${ans}`;
        }
        const v = clue.match(/coefficient of \$(\w)\$/)[1];
        const tok = tokens.find(t => /^-?\d*[a-z]$/.test(t) && t.endsWith(v));
        const frac = tokens.find(t => /\\frac\{-?\d*[a-z]\}\{\d+\}$/.test(t) && t.includes(v + '}'));
        if (frac) {
            const [, , n, , d] = frac.match(/^(-?)\\frac\{(\d*)([a-z])\}\{(\d+)\}$/);
            const exp = fracStr(Number(n || 1), Number(d));
            return ans === exp ? null : `fraction coef ${ans} vs ${exp}`;
        }
        const m = (tok || '').match(/^(-?)(\d*)[a-z]$/);
        if (!m) return `no term for ${v} in ${expr}`;
        const exp = (m[1] ? -1 : 1) * (m[2] === '' ? 1 : Number(m[2]));
        return Number(ans) === exp ? null : `coef ${ans} vs ${exp} in ${expr}`;
    },

    'Algebra/multiply-terms': (clue, ans) => {
        const lhs = mathSpan(clue);
        if (!/^-?\d*[a-z]/.test(ans) && !/^-?\d+$/.test(ans)) return `answer format ${ans}`;
        return sameValue(lhs, ans) ? null : `"${lhs}" ≠ ${ans}`;
    },

    'Equations/word-problems': (clue, ans) => {
        const n = Number(ans);
        let m;
        if ((m = clue.match(/multiply it by \$(\d+)\$ and add \$(\d+)\$\. The result is \$(\d+)\$/)
            || clue.match(/Multiply an unknown number by \$(\d+)\$ and then add \$(\d+)\$\. The answer is \$(\d+)\$/))) {
            return Number(m[1]) * n + Number(m[2]) === Number(m[3]) ? null : 'number puzzle';
        }
        if ((m = clue.match(/width \$x\$ cm and length \$\(x \+ (\d+)\)\$ cm\. Its perimeter is \$(\d+)\$ cm/)
            || clue.match(/length of a rectangle is \$\(x \+ (\d+)\)\$ cm and its width is \$x\$ cm\. The perimeter is \$(\d+)\$ cm/))) {
            return 2 * (n + n + Number(m[1])) === Number(m[2]) ? null : 'rectangle perimeter';
        }
        if ((m = clue.match(/equilateral triangle (?:has sides of|is) \$x\$ cm\. (?:Its|The) perimeter is \$(\d+)\$ cm/))) {
            return 3 * n === Number(m[1]) ? null : 'equilateral';
        }
        if ((m = clue.match(/(?:Pencils cost|Each pencil costs) \$\\\$(\d+)\$(?: each)?\. I spend \$\\\$(\d+)\$ on pencils/))) {
            return Number(m[1]) * n === Number(m[2]) ? null : 'pencils';
        }
        if ((m = clue.match(/subtract \$(\d+)\$\. I then double the result, which gives \$(\d+)\$/)
            || clue.match(/subtract \$(\d+)\$ from a number and then double the result\. The answer is \$(\d+)\$/))) {
            return 2 * (n - Number(m[1])) === Number(m[2]) ? null : 'think of a number';
        }
        if ((m = clue.match(/(\d+)\$ years older than .*? In \$(\d+)\$ years, the sum of their ages will be \$(\d+)\$/))) {
            const d = Number(m[1]), k = Number(m[2]), S = Number(m[3]);
            return 2 * n + d + 2 * k === S ? null : 'age problem';
        }
        if ((m = clue.match(/sum of three consecutive whole numbers is \$(\d+)\$/))) {
            return 3 * n + 3 === Number(m[1]) ? null : 'consecutive';
        }
        if ((m = clue.match(/sum of three consecutive even numbers is \$(\d+)\$\. Find the largest/)
            || clue.match(/Three consecutive even numbers add to \$(\d+)\$\. What is the largest/))) {
            return 3 * n - 6 === Number(m[1]) ? null : 'consecutive even';
        }
        if ((m = clue.match(/(?:width \$(\d+)\$ cm and length|rectangle is \$(\d+)\$ cm wide and) \$\((\d+)x \+ (\d+)\)\$ cm(?: long)?\. Its area is \$(\d+)\$ cm/))) {
            return Number(m[1] || m[2]) * (Number(m[3]) * n + Number(m[4])) === Number(m[5]) ? null : 'rectangle area';
        }
        if ((m = clue.match(/angles of a triangle are \$x\$°, \$\(2x \+ (\d+)\)\$° and \$\(3x - (\d+)\)\$°/)
            || clue.match(/the three angles are \$x\$°, \$\(2x \+ (\d+)\)\$° and \$\(3x - (\d+)\)\$°/))) {
            return n + (2 * n + Number(m[1])) + (3 * n - Number(m[2])) === 180 ? null : 'triangle angles';
        }
        if ((m = clue.match(/Company A charges \$\\\$(\d+)\$ plus \$\\\$(\d+)\$ per hour\. Company B charges \$\\\$(\d+)\$/))) {
            return Number(m[1]) + Number(m[2]) * n === Number(m[3]) * n ? null : 'company break-even';
        }
        if ((m = clue.match(/Company B charges \$\\\$(\d+)\$ per hour\. Company A charges a fee of \$\\\$(\d+)\$ plus \$\\\$(\d+)\$ per hour/))) {
            return Number(m[2]) + Number(m[3]) * n === Number(m[1]) * n ? null : 'company break-even (reordered)';
        }
        if ((m = clue.match(/sides \$x\$ cm, \$\(x \+ (\d+)\)\$ cm, \$\(x \+ (\d+)\)\$ cm and \$\(2x \+ (\d+)\)\$ cm\. Its perimeter is \$(\d+)\$/))) {
            const s = n + (n + Number(m[1])) + (n + Number(m[2])) + (2 * n + Number(m[3]));
            return s === Number(m[4]) ? null : 'quadrilateral';
        }
        if ((m = clue.match(/perimeter of a quadrilateral is \$(\d+)\$ cm\. Its sides are \$x\$ cm, \$\(x \+ (\d+)\)\$ cm, \$\(x \+ (\d+)\)\$ cm and \$\(2x \+ (\d+)\)\$ cm/))) {
            const s = n + (n + Number(m[2])) + (n + Number(m[3])) + (2 * n + Number(m[4]));
            return s === Number(m[1]) ? null : 'quadrilateral (reordered)';
        }
        // Hard break-even, all contexts: "X charges [a <fee> of $F plus] $r per <unit>", two firms.
        if (/After how many|For how many/.test(clue) && /charges/.test(clue)) {
            const firms = [...clue.matchAll(/charges (?:an? [\w-]+ fee of \$\\\$(\d+)\$ plus )?\$\\\$(\d+)\$/g)]
                .map((m) => ({ fee: Number(m[1] || 0), rate: Number(m[2]) }));
            if (firms.length === 2) {
                return firms[0].fee + firms[0].rate * n === firms[1].fee + firms[1].rate * n ? null : 'break-even (all contexts)';
            }
        }
        return `unrecognised word problem: ${clue}`;
    },

    'Linear Relationships/linear-models': (clue, ans) => {
        const n = Number(ans);
        let m;
        if ((m = clue.match(/flat fee of \$\\\$(\d+)\$ plus \$\\\$(\d+)\$ per hour/))) {
            const F = m[1], r = m[2];
            return ans === `C=${r}t+${F}` ? null : `equation ${ans}`;
        }
        if ((m = clue.match(/taxi charges a flagfall of \$\\\$(\d+)\$ plus \$\\\$(\d+)\$ per km/))) {
            return ans === `C=${m[2]}d+${m[1]}` ? null : `equation ${ans}`;
        }
        if ((m = clue.match(/plumber charges a call-out fee of \$\\\$(\d+)\$ plus \$\\\$(\d+)\$ per hour/))) {
            return ans === `C=${m[2]}t+${m[1]}` ? null : `equation ${ans}`;
        }
        if ((m = clue.match(/joining fee of \$\\\$(\d+)\$ plus \$\\\$(\d+)\$ per month\. Write/))) {
            return ans === `C=${m[2]}m+${m[1]}` ? null : `equation ${ans}`;
        }
        if ((m = clue.match(/phone plan costs \$\\\$(\d+)\$ per month plus \$\\\$(\d+)\$ per GB/))) {
            return ans === `C=${m[2]}g+${m[1]}` ? null : `equation ${ans}`;
        }
        if ((m = clue.match(/is \$C = (\d+) \+ (\d+)t\$\. Find the cost .*? for \$(\d+)\$ hours/)
            || clue.match(/charges \$C = (\d+) \+ (\d+)t\$ dollars for \$t\$ hours\. Calculate \$C\$ when \$t = (\d+)\$/))) {
            return Number(m[1]) + Number(m[2]) * Number(m[3]) === n ? null : 'cost';
        }
        if ((m = clue.match(/(?:costs|is charged) \$C = ([\d.]+) \+ ([\d.]+)t\$ dollars .*? costs \$\\\$([\d.]+)\$[?.]/))) {
            const fee = Math.round(Number(m[1]) * 10), rate = Math.round(Number(m[2]) * 10);
            const C10 = Math.round(Number(m[3]) * 10);
            return fee + rate * n === C10 ? null : 'phone call';
        }
        if ((m = clue.match(/taxi fare is \$C = (\d+) \+ (\d+)d\$ dollars.*? (?:A fare costs|Find \$d\$ when the fare is) \$\\\$(\d+)\$[.?]/))) {
            return near(n, (Number(m[3]) - Number(m[1])) / Number(m[2])) ? null : 'taxi distance';
        }
        if ((m = clue.match(/call-out fee of \$\\\$(\d+)\$ plus an hourly rate\. A job lasting \$(\d+)\$ hours costs \$\\\$(\d+)\$ in total/))) {
            return near(n, (Number(m[3]) - Number(m[1])) / Number(m[2])) ? null : 'plumber rate';
        }
        if ((m = clue.match(/The total cost of a plumber's job lasting \$(\d+)\$ hours is \$\\\$(\d+)\$\. The call-out fee is \$\\\$(\d+)\$/))) {
            return near(n, (Number(m[2]) - Number(m[3])) / Number(m[1])) ? null : 'plumber rate (reordered)';
        }
        if ((m = clue.match(/joining fee of \$\\\$(\d+)\$ plus \$\\\$(\d+)\$ per month\. What is the total cost after \$(\d+)\$ months/)
            || clue.match(/gym charges a joining fee of \$\\\$(\d+)\$ and then \$\\\$(\d+)\$ for each month\. Find the total cost after \$(\d+)\$ months/))) {
            return near(n, Number(m[1]) + Number(m[2]) * Number(m[3])) ? null : 'gym total';
        }
        if ((m = clue.match(/costs \$\\\$(\d+)\$ for \$(\d+)\$ hours and \$\\\$(\d+)\$ for \$(\d+)\$ hours\. (?:What is the|Find the) (flat fee|hourly rate)/))) {
            const C1 = Number(m[1]), t1 = Number(m[2]), C2 = Number(m[3]), t2 = Number(m[4]);
            const r = (C2 - C1) / (t2 - t1), F = C1 - r * t1;
            const want = m[5] === 'flat fee' ? F : r;
            return near(n, want) ? null : `hire ${m[5]} ${ans}`;
        }
        if ((m = clue.match(/plumber charges \$\\\$(\d+)\$ for \$(\d+)\$ hours and \$\\\$(\d+)\$ for \$(\d+)\$ hours\. Find the call-out fee/)
            || clue.match(/plumber charges \$\\\$(\d+)\$ for an? \$(\d+)\$-hour job and \$\\\$(\d+)\$ for an? \$(\d+)\$-hour job\. Find the call-out fee/))) {
            const C1 = Number(m[1]), t1 = Number(m[2]), C2 = Number(m[3]), t2 = Number(m[4]);
            const r = (C2 - C1) / (t2 - t1);
            return near(n, C1 - r * t1) ? null : 'call-out fee';
        }
        if ((m = clue.match(/taxi fare is \$\\\$(\d+)\$ for an? \$(\d+)\$ km trip and \$\\\$(\d+)\$ for an? \$(\d+)\$ km trip\. Find the fare for an? \$(\d+)\$ km trip/)
            || clue.match(/taxi charges \$\\\$(\d+)\$ for an? \$(\d+)\$ km trip and \$\\\$(\d+)\$ for an? \$(\d+)\$ km trip\. What would an? \$(\d+)\$ km trip cost\?/))) {
            const C1 = Number(m[1]), d1 = Number(m[2]), C2 = Number(m[3]), d2 = Number(m[4]), d3 = Number(m[5]);
            const r = (C2 - C1) / (d2 - d1), F = C1 - r * d1;
            return near(n, F + r * d3) ? null : 'taxi fare';
        }
        if ((m = clue.match(/gym charges \$\\\$(\d+)\$ for \$(\d+)\$ months and \$\\\$(\d+)\$ for \$(\d+)\$ months\. (?:What is the|Find the) monthly fee/))) {
            const C1 = Number(m[1]), t1 = Number(m[2]), C2 = Number(m[3]), t2 = Number(m[4]);
            return near(n, (C2 - C1) / (t2 - t1)) ? null : 'monthly fee';
        }
        // Linear models in context, Easy: substitute a decimal price into s = A - Bd.
        // Medium MC: why d = d0 is not practical, the one option with the negative stall count.
        const sm = clue.match(/\$s = (\d+) - (\d+)d\$/), dm = clue.match(/\$d = ([\d.]+)\$/);
        if (sm && dm) {
            const A = Number(sm[1]), B = Number(sm[2]), d = Number(dm[1]);
            if (/^\(A\) /m.test(clue)) {
                const s0 = A - B * d;
                const opts = [...clue.matchAll(/^\(([A-D])\) \$s = (-?\d+)\$, (.*)$/gm)]
                    .map(m => ({ letter: m[1], v: Number(m[2]), why: m[3] }));
                const right = opts.filter(o => o.v === s0 && s0 < 0 && /cannot be negative/.test(o.why));
                if (opts.length !== 4 || right.length !== 1) return `MC options malformed: ${clue}`;
                return ans === right[0].letter ? null : `expected ${right[0].letter} (s = ${s0})`;
            }
            return n === A - B * d ? null : `expected s = ${A - B * d}`;
        }
        return `unrecognised linear: ${clue}`;
    },

    // ---- extras ----
    'Algebra/substitution': (clue, ans) => {
        const n = Number(ans);
        let m;
        if ((m = clue.match(/If \$([a-z]) = (-?\d+)\$, find \$(\d+)([a-z]) ([+-]) (\d+)\$/))) {
            const v = Number(m[2]), k = Number(m[3]), c = Number(m[6]);
            return k * v + (m[5] === '-' ? -c : c) === n ? null : 'single sub';
        }
        if ((m = clue.match(/If \$a = (\d+)\$ and \$b = (\d+)\$, find \$3ab ([+-]) (\d+)\$/))) {
            const A = Number(m[1]), B = Number(m[2]), c = Number(m[4]);
            return 3 * A * B + (m[3] === '-' ? -c : c) === n ? null : 'two var sub';
        }
        if ((m = clue.match(/Find \$2x \+ y\$ when \$x = (-?\d+)\$ and \$y = (-?\d+)\$/))) {
            return 2 * Number(m[1]) + Number(m[2]) === n ? null : 'negative sub';
        }
        if ((m = clue.match(/receive \$\\\$(\d+)\$\. How much do I have if \$m = (\d+)\$/))) {
            return Number(m[2]) / 2 + Number(m[1]) === n ? null : 'money story';
        }
        if ((m = clue.match(/Company 1 charges \$\\\$(\d+)\$ plus \$\\\$(\d+)\$ per hour\. Company 2 charges \$\\\$(\d+)\$ per hour\. For an? \$(\d+)\$-hour/))) {
            const F = Number(m[1]), r1 = Number(m[2]), r2 = Number(m[3]), t = Number(m[4]);
            return Math.abs((F + r1 * t) - r2 * t) === n ? null : 'two companies';
        }
        return `unrecognised substitution: ${clue}`;
    },

    'Algebra/factorise-hcf': (clue, ans) => {
        const [, s1, s2] = clue.match(/highest common factor of \$([^$]+)\$ and \$([^$]+)\$/) || [];
        if (!s1) return `unrecognised: ${clue}`;
        const m1 = parseMono(s1), m2 = parseMono(s2), want = parseMono(ans);
        if (!m1 || !m2 || !want) return `unparseable ${s1} / ${s2} / ${ans}`;
        const c = gcdAbs(m1.c, m2.c);
        const ve = {};
        for (const v of Object.keys(m1.ve)) if (m2.ve[v]) ve[v] = Math.min(m1.ve[v], m2.ve[v]);
        const sameCoef = want.c === c;
        const sameVars = JSON.stringify(Object.entries(ve).sort()) === JSON.stringify(Object.entries(want.ve).sort());
        return sameCoef && sameVars ? null : `HCF ${s1}, ${s2} → ${ans}`;
    },

    'Algebra/word-expression': (clue, ans) => {
        let m;
        if ((m = clue.match(/\$(\d+)\$ is subtracted from \$(\w)\$/))) return ans === `${m[2]}-${m[1]}` ? null : 'subtracted';
        if ((m = clue.match(/\$(\d+)\$ is added to \$(\w)\$/))) return ans === `${m[2]}+${m[1]}` ? null : 'added';
        if ((m = clue.match(/\$(\d+)\$ is multiplied by \$(\w)\$/))) return ans === `${m[1]}${m[2]}` ? null : 'multiplied';
        if ((m = clue.match(/\$(\w)\$ is tripled and added to half of \$(\w)\$/))) {
            return ans === `3${m[1]}+(${m[2]})/2` ? null : 'tripled';
        }
        return `unrecognised: ${clue}`;
    },

    'Equations/one-step': (clue, ans) => boxCheck(clue, ans),
    'Equations/two-step': (clue, ans) => {
        const m = clue.match(/Solve \$(\d+)x \+ (\d+) = (\d+)\$, giving your answer correct to \$1\$ decimal place/);
        if (m) {
            const a = Number(m[1]), c = Number(m[2]), R = Number(m[3]);
            if (!/^-?\d+\.\d$/.test(ans)) return `not 1dp: ${ans}`;
            const exact = (R - c) / a;
            return Math.abs(Number(ans) - exact) <= 0.05 + 1e-9 ? null : `x ${ans} vs ${exact}`;
        }
        return boxCheck(clue, ans);
    },
    'Equations/substitution': (clue, ans) => {
        let m;
        if ((m = clue.match(/find \$F\$ when \$C = (-?\d+)\$/))) {
            return near(Number(ans), 9 * Number(m[1]) / 5 + 32) ? null : 'F from C';
        }
        if ((m = clue.match(/find \$C\$ when \$F = (-?\d+)\$/))) {
            return near(Number(ans), 5 * (Number(m[1]) - 32) / 9) ? null : 'C from F';
        }
        return `unrecognised: ${clue}`;
    },
    'Linear Relationships/pattern-rule': (clue, ans) => {
        const xs = clue.match(/\$x\$: \$([^$]+)\$/)[1].split(', ').map(Number);
        const ys = clue.match(/\$y\$: \$([^$]+)\$/)[1].split(', ').map(Number);
        const rm = ans.match(/^y=(.+)$/);
        if (!rm) return `answer format ${ans}`;
        return xs.every((x, i) => near(evalRule(rm[1], x), ys[i])) ? null : `rule ${ans} fails table`;
    },
    'Linear Relationships/plot-line': (clue, ans) => {
        const m = clue.match(/Does the point \$\((-?\d+), (-?\d+)\)\$ lie on the line \$y = ([^$]+)\$\?/);
        if (!m) return `unrecognised: ${clue}`;
        const onLine = near(evalRule(m[3], Number(m[1])), Number(m[2]));
        return ans === (onLine ? 'Yes' : 'No') ? null : `point ${m[1]},${m[2]} on ${m[3]} → ${ans}`;
    },
    'Algebraic Indices/alg-multiply': (clue, ans, disp) => {
        if (clue.includes('\n(A)')) {
            const st = clue.match(/Which is the same as \$([a-z])\^(\d+)\$\?/);
            const want = st[1].repeat(Number(st[2]));
            return mcCheck(clue, ans, (opt) => {
                const m = opt.match(/^\$(.*)\$$/);
                return !!m && m[1].replace(/ \\times /g, '') === want && !/[+]/.test(m[1]);
            }, 'expansion');
        }
        let m;
        if ((m = clue.match(/Write \$([a-z])\^(\d+)\$ in expanded form\./))) {
            const parts = ans.split('*');
            return parts.length === Number(m[2]) && parts.every(p => p === m[1]) ? null : `expanded ${ans}`;
        }
        if ((m = clue.match(/Write \$(.+)\$ (?:\*|\{\{constraint:)?in index form(?:\*|\}\})?\./))) {
            const factors = m[1].split(' \\times ');
            const counts = {};
            for (const f of factors) counts[f] = (counts[f] || 0) + 1;
            const want = parseMono(ans);
            if (!want) return `index ${ans}`;
            const ok = Object.entries(counts).every(([v, n]) => want.ve[v] === n) && Object.keys(want.ve).length === Object.keys(counts).length;
            return ok ? null : `index ${ans} vs ${m[1]}`;
        }
        return `unrecognised: ${clue}`;
    },
};

// Box equations: substitute the answer for the box and check both sides.
function boxCheck(clue, ans) {
    const eq = clue.match(/\$([^$]*\\square[^$]*)\$/);
    if (!eq) return `no box in ${clue}`;
    const [lhs, rhs] = eq[1].split(' = ');
    const sub = (s) => Function(`"use strict"; return (${s.replace(/\\times/g, '*').replace(/\\div/g, '/').replace(/\\square/g, `(${ans})`)});`)();
    return near(sub(lhs), sub(rhs)) ? null : `box ${ans} in ${eq[1]}`;
}

// Multiple-choice: four distinct options, the letter points at the option
// shown in answerDisplay, and only that option passes the predicate.
function mcCheck(clue, ans, pred, label) {
    const line = clue.split('\n').slice(1).join(' ');
    const parts = line.replace(/^\(A\) /, '').split(/ \([B-D]\) /);
    if (parts.length !== 4) return `expected 4 options in "${line}"`;
    if (new Set(parts).size !== 4) return `options not distinct: ${line}`;
    const idx = 'ABCD'.indexOf(ans);
    if (idx < 0) return `bad letter ${ans}`;
    const passing = parts.map((p, i) => (pred(p) ? i : -1)).filter(i => i >= 0);
    if (passing.length !== 1 || passing[0] !== idx) return `${label}: correct ${ans} not the only match in ${line}`;
    return null;
}

// Exclusive keys: generateMathsQuestions() with the key as the only op.
const EXCLUSIVE = [
    ['Algebra', 'terminology'],
    ['Algebra', 'multiply-terms'],
    ['Equations', 'word-problems'],
    ['Linear Relationships', 'linear-models'],
];
const EXTRA = [
    ['Algebra', 'substitution'],
    ['Algebra', 'word-expression'],
    ['Equations', 'one-step'],
    ['Equations', 'two-step'],
    ['Equations', 'substitution'],
    ['Linear Relationships', 'pattern-rule'],
    ['Linear Relationships', 'plot-line'],
    ['Algebraic Indices', 'alg-multiply'],
];

for (const [topic, key] of EXCLUSIVE) {
    for (const diff of DIFFS) {
        test(`exam ${topic} / ${key} (exclusive) ${diff}: answers recompute from clue`, () => {
            let checked = 0;
            for (let seed = 1; seed <= EX_SEEDS; seed++) {
                const qs = generateMathsQuestions({
                    subTopic: topic, subOpsFilter: { [topic]: [key] }, difficulty: diff, count: 10, seed,
                });
                assert.ok(qs.length > 0, `${topic}/${key}/${diff}/seed${seed}: no questions`);
                for (const q of qs) {
                    const err = VERIFY[`${topic}/${key}`](q.clue, q.answer, q.answerDisplay, diff);
                    assert.equal(err, null, `${topic}/${key}/${diff}/seed${seed}: ${err}\n  clue: ${q.clue}\n  answer: ${q.answer}`);
                    checked++;
                }
            }
            assert.ok(checked >= EX_SEEDS, `only ${checked} checked`);
        });
    }
}

for (const [topic, key] of EXTRA) {
    for (const diff of DIFFS) {
        test(`exam ${topic} / ${key} (extra) ${diff}: direct fn answers recompute`, () => {
            const fn = EXAM_OPS[topic][key].fn;
            let checked = 0;
            for (let seed = 1; seed <= EXTRA_SEEDS; seed++) {
                const r = fn(mulberry32(seed), diff, {});
                if (!r) continue;
                const err = VERIFY[`${topic}/${key}`](r.clue, r.answer, r.answerDisplay, diff);
                assert.equal(err, null, `${topic}/${key}/${diff}/seed${seed}: ${err}\n  clue: ${r.clue}\n  answer: ${r.answer}`);
                checked++;
            }
            const expectNull = (key === 'word-expression' && diff === 'Medium') || (key === 'plot-line' && diff === 'Hard') || (key === 'two-step' && diff === 'Hard');
            if (!expectNull) {
                assert.ok(checked > 0, `${topic}/${key}/${diff}: no variant produced`);
            }
        });
    }
}

test('exam multiple choice: Algebra/terminology Hard like-terms options', () => {
    let mc = 0;
    for (let seed = 1; seed <= 60; seed++) {
        const r = EXAM_OPS.Algebra.terminology.fn(mulberry32(seed), 'Hard', {});
        if (!r || !r.clue.includes('\n(A)')) continue;
        const err = VERIFY['Algebra/terminology'](r.clue, r.answer, r.answerDisplay, 'Hard');
        assert.equal(err, null, `seed${seed}: ${err}`);
        mc++;
    }
    assert.ok(mc > 5, `only ${mc} like-terms MC questions`);
});

test('exam multiple choice: Algebraic Indices alg-multiply options are distinct', () => {
    let mc = 0;
    for (let seed = 1; seed <= 60; seed++) {
        const r = EXAM_OPS['Algebraic Indices']['alg-multiply'].fn(mulberry32(seed), 'Hard', {});
        if (!r || !r.clue.includes('\n(A)')) continue;
        const line = r.clue.split('\n').slice(1).join(' ');
        const parts = line.replace(/^\(A\) /, '').split(/ \([B-D]\) /);
        assert.equal(new Set(parts).size, 4, `seed${seed}: options not distinct ${line}`);
        const letter = r.answer;
        assert.match(r.answerDisplay, /^\([A-D]\) /);
        assert.equal(r.answerDisplay.slice(4), parts['ABCD'.indexOf(letter)], `seed${seed}: letter ${letter} mismatch`);
        mc++;
    }
    assert.ok(mc > 3, `only ${mc} alg-multiply MC questions`);
});
