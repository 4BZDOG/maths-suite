// =============================================================
// test/topics/recompute-core.test.mjs — recomputes the answers of core options
// from the clue text alone. The generator's answer and worked line are never
// trusted: each parser reads the numbers, operators and keywords in the clue,
// works the answer out exact (BigInt rationals, no eval), and compares it with
// the generator's answer.
//
// Options: Integers (order-compare, subtract, multiply, bodmas, directed-context),
// Decimals/add-subtract, Rounding/nearest, Fractions/add-subtract,
// Algebra/indices-laws, Algebra/quadratic-solve, Indices (indices-divide,
// indices-power), Linear Relationships/equation-from-gp, Length/unit-convert,
// Time/zones, Logarithms/exp-equations-logs, Functions/inverse-composite.
//
// A clue that no parser recognises counts as unparsed and is listed in the
// failure message; at least 90% of each option x difficulty must be verified.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS as NUMBER } from '../../generators/exam/number.js';
import { keepVariantsOf } from '../_helpers.mjs';

// Questions read from a drawing are worked out again in fraction-pictures.test.mjs.
keepVariantsOf('Fractions', NUMBER);

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const COUNT = 12;
const MIN_VERIFIED = 0.9;

// Known generator bugs: a wrong answer found while writing this harness. Each
// entry is one exact question (topic, key, difficulty, seed, clue, answer).
// Those cases are excluded from the wrong-answer check and from the verified
// count; the test still passes. Nothing is currently known to be wrong.
const KNOWN_BUGS = [];

// ---------- exact rationals (BigInt) -----------------------------------
const gcd = (a, b) => {
    let x = a < 0n ? -a : a;
    let y = b < 0n ? -b : b;
    while (y) [x, y] = [y, x % y];
    return x;
};
const R = (n, d = 1n) => {
    let nn = BigInt(n);
    let dd = BigInt(d);
    if (dd === 0n) throw new Error('divide by zero');
    if (dd < 0n) { nn = -nn; dd = -dd; }
    const g = gcd(nn, dd) || 1n;
    return { n: nn / g, d: dd / g };
};
const add = (a, b) => R(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a, b) => R(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a, b) => R(a.n * b.n, a.d * b.d);
const div = (a, b) => R(a.n * b.d, a.d * b.n);
const neg = (a) => R(-a.n, a.d);
const abs = (a) => (a.n < 0n ? neg(a) : a);
const eq = (a, b) => a.n === b.n && a.d === b.d;
const cmp = (a, b) => {
    const x = a.n * b.d - b.n * a.d;
    return x < 0n ? -1 : x > 0n ? 1 : 0;
};
const ZERO = R(0);
const ipow = (a, k) => {
    const base = k < 0 ? R(a.d, a.n) : a;
    let r = R(1);
    for (let i = 0; i < Math.abs(k); i++) r = mul(r, base);
    return r;
};
// Largest integer <= r (BigInt).
const floorR = (r) => (r.n >= 0n ? r.n / r.d : -((-r.n + r.d - 1n) / r.d));
const rs = (r) => (r.d === 1n ? String(r.n) : `${r.n}/${r.d}`);
const decR = (s) => {
    const t = String(s).trim();
    if (t.startsWith('-')) return neg(decR(t.slice(1)));
    const [i, f = ''] = t.split('.');
    return R(BigInt(i + f), 10n ** BigInt(f.length));
};
// Round half up to a multiple of u (positive values).
const roundTo = (x, u) => mul(R(floorR(add(div(x, u), R(1, 2)))), u);

// ---------- clue and answer parsing -----------------------------------
// Bodies of the $...$ maths spans, with an escaped \$ kept inside the span.
function maths(clue) {
    const masked = clue.replace(/\\\$/g, '\u0001');
    return [...masked.matchAll(/\$([^$]*)\$/g)].map((m) => m[1].replace(/\u0001/g, '\\$'));
}
// Every number in the clue, in order (signed, decimal). Dollar escapes removed.
function numsOf(clue) {
    return [...clue.replace(/\\\$/g, '').replace(/−/g, '-').matchAll(/-?\d+(?:\.\d+)?/g)]
        .map((m) => decR(m[0]));
}
// LaTeX-ish maths to plain arithmetic text (+ - * / ^ and brackets).
function plainArith(src) {
    let s = src.replace(/\\\$/g, '').replace(/\\[ ,!]/g, '').replace(/\\text\{[^}]*\}/g, '')
        .replace(/\\(times|cdot)/g, '*').replace(/\\div/g, '/')
        .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\$/g, '');
    s = s.replace(/(\d)\\frac\{(\d+)\}\{(\d+)\}/g, '($1+$2/$3)');
    let prev;
    do {
        prev = s;
        s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))');
    } while (s !== prev);
    s = s.replace(/\^\{([^{}]*)\}/g, '^($1)').replace(/[{[]/g, '(').replace(/[}\]]/g, ')');
    return s.replace(/\s+/g, '');
}
// Exact value of a plain arithmetic maths expression, or null. Precedence:
// brackets, powers, unary minus (so -2^2 = -4), then * / and + -.
function evalArith(src) {
    if (src == null) return null;
    const s = plainArith(src);
    if (!s || /[^0-9.+\-*/()^]/.test(s)) return null;
    let i = 0;
    const fail = () => { throw new SyntaxError(`bad arithmetic: ${s}`); };
    const expr = () => {
        let v = term();
        while (s[i] === '+' || s[i] === '-') {
            const op = s[i++];
            const t = term();
            v = op === '+' ? add(v, t) : sub(v, t);
        }
        return v;
    };
    const term = () => {
        let v = unary();
        while (s[i] === '*' || s[i] === '/') {
            const op = s[i++];
            const t = unary();
            v = op === '*' ? mul(v, t) : div(v, t);
        }
        return v;
    };
    const unary = () => {
        if (s[i] === '-') { i++; return neg(unary()); }
        if (s[i] === '+') { i++; return unary(); }
        return power();
    };
    const power = () => {
        const b = atom();
        if (s[i] !== '^') return b;
        i++;
        let ex;
        if (s[i] === '(') {
            i++;
            ex = expr();
            if (s[i] !== ')') fail();
            i++;
        } else {
            const m = s.slice(i).match(/^\d+/);
            if (!m) fail();
            i += m[0].length;
            ex = R(m[0]);
        }
        if (ex.d !== 1n) fail();
        return ipow(b, Number(ex.n));
    };
    const atom = () => {
        if (s[i] === '(') {
            i++;
            const v = expr();
            if (s[i] !== ')') fail();
            i++;
            return v;
        }
        const m = s.slice(i).match(/^\d+(\.\d+)?/);
        if (!m) fail();
        i += m[0].length;
        return decR(m[0]);
    };
    try {
        const v = expr();
        return i === s.length ? v : null;
    } catch {
        return null;
    }
}
// True when a maths span contains an operator (so it is a calculation).
const isOp = (s) => /[+*/×÷^]|\\times|\\div|\\cdot|[\d)}]\s*-\s*[\d(\\]/.test(s);
// Answer text to an exact rational: 3, -2.5, \frac{3}{5}, 1\frac{5}{12}, (5/3).
function parseAnswerRat(ans) {
    const s = String(ans).replace(/\$/g, '').replace(/\\\$/g, '').replace(/\\,/g, '')
        .replace(/\\dfrac/g, '\\frac').replace(/\s+/g, '').replace(/^\+(?=\d)/, '');   // "+28" is 28
    let m;
    if ((m = s.match(/^(-?)(\d+)\\frac\{(\d+)\}\{(\d+)\}$/))) {
        const v = add(R(m[2]), R(m[3], m[4]));
        return m[1] ? neg(v) : v;
    }
    if ((m = s.match(/^(-?)\\frac\{(\d+)\}\{(\d+)\}$/))) {
        const v = R(m[2], m[3]);
        return m[1] ? neg(v) : v;
    }
    if ((m = s.match(/^\(?(-?\d+)\/(\d+)\)?$/))) return R(m[1], m[2]);
    if (/^-?\d+(\.\d+)?$/.test(s)) return decR(s);
    return null;
}
// Compare a recomputed rational with the generator's answer text.
function ratCheck(expected, ans) {
    const got = parseAnswerRat(ans);
    return { ok: got !== null && eq(got, expected), expected: rs(expected) };
}
// Solve a linear equation with one \square (or ?) in a maths span.
function solveMissing(span, ans) {
    const [L, rhsTxt] = span.split('=');
    if (rhsTxt === undefined) return null;
    const target = evalArith(rhsTxt);
    if (!target) return null;
    const at = (v) => evalArith(L.replace(/\\square|\?/, `(${v})`));
    const f0 = at(0);
    const f1 = at(1);
    if (!f0 || !f1) return null;
    const slope = sub(f1, f0);
    if (slope.n === 0n) return null;
    return ratCheck(div(sub(target, f0), slope), ans);
}
// Sum of a list of rationals.
const total = (xs) => xs.reduce((x, y) => add(x, y));
// Error-spotting clues ("Sam says A = B. Explain the error, then give the correct
// answer"): the correct value is the left-hand side of the stated calculation,
// recomputed. A clue that states no "=" ("Sam works out A as B") uses its first
// calculation span.
const isExplain = (clue) => /Explain|mistake|error/i.test(clue);
function correctedValue(sp) {
    const eqSpan = sp.find((s) => s.includes('='));
    if (eqSpan) return evalArith(eqSpan.split('=')[0]);
    const opSpan = sp.find(isOp);
    return opSpan ? evalArith(opSpan) : null;
}

// ---------- Integers ---------------------------------------------------
function vOrderCompare(clue, ans) {
    let m = clue.match(/between \$([^$]+)\$ and \$([^$]+)\$/);
    if (m) {
        const a = evalArith(m[1]);
        const b = evalArith(m[2]);
        if (!a || !b) return null;
        const want = cmp(a, b) > 0 ? '>' : '<';
        return { ok: ans.trim() === want, expected: want };
    }
    m = clue.match(/Write from (smallest|largest) to/);
    if (m) {
        const items = maths(clue)[0].split(',').map((t) => t.trim());
        const vals = items.map(evalArith);
        if (vals.some((v) => v === null)) return null;
        const asc = m[1] === 'smallest';
        const got = ans.replace(/\$/g, '').split(',').map((t) => t.trim());
        const gotVals = got.map(evalArith);
        if (gotVals.some((v) => v === null)) return { ok: false, expected: '(unreadable answer)' };
        const sameItems = got.length === items.length
            && [...items].sort().join('|') === [...got].sort().join('|');
        const ordered = gotVals.every((v, i) => i === 0
            || (asc ? cmp(gotVals[i - 1], v) <= 0 : cmp(gotVals[i - 1], v) >= 0));
        return { ok: sameItems && ordered, expected: 'a permutation of the clue items in order' };
    }
    return null;
}

const SUB_WORDS = /\b(left|remain\w*|sold|present|still|shelves|get off|leave|shipped|used|sells|eats|loses|spends|absent|on loan|unsold|minus)\b/i;

function vIntSubtract(clue, ans) {
    const sp = maths(clue);
    let m = clue.match(/^Subtract \$([^$]+)\$ from \$([^$]+)\$/);
    if (m) {
        const a = evalArith(m[1]);
        const b = evalArith(m[2]);
        return a && b ? ratCheck(sub(b, a), ans) : null;
    }
    if (/^Start at/.test(clue) && sp.length >= 2) {
        // "Start at A. Subtract B, then subtract C": A - B - C.
        const v = sp.map(evalArith);
        if (v.some((x) => x === null)) return null;
        return ratCheck(v.slice(1).reduce((acc, x) => sub(acc, x), v[0]), ans);
    }
    if (/^What must be subtracted from/.test(clue) && sp.length === 2) {
        const [a, b] = sp.map(evalArith);
        return a && b ? ratCheck(sub(a, b), ans) : null;
    }
    if (/missing|goes in the box|box hides/i.test(clue)) {
        const q = sp.find((s) => /\\square|\?/.test(s));
        return q ? solveMissing(q, ans) : null;
    }
    if (isExplain(clue)) {
        const c = correctedValue(sp);
        return c ? ratCheck(c, ans) : null;
    }
    if (sp.length === 1 && isOp(sp[0])) {
        const v = evalArith(sp[0]);
        return v ? ratCheck(v, ans) : null;
    }
    const v = sp.map(evalArith);
    if (v.some((x) => x === null)) return null;
    if (/difference/i.test(clue) && v.length === 2) return ratCheck(abs(sub(v[0], v[1])), ans);
    if (/finish minus start/i.test(clue) && v.length === 2) return ratCheck(sub(v[1], v[0]), ans);
    if (/minus/i.test(clue) && v.length === 2) return ratCheck(sub(v[0], v[1]), ans);
    if (/did it rise/i.test(clue) && v.length === 2) return ratCheck(sub(v[1], v[0]), ans);
    const n = numsOf(clue);
    if (n.length === 2 && SUB_WORDS.test(clue)) return ratCheck(sub(n[0], n[1]), ans);
    return null;
}

function vIntMultiply(clue, ans) {
    const sp = maths(clue);
    if (isExplain(clue)) {
        const c = correctedValue(sp);
        return c ? ratCheck(c, ans) : null;
    }
    if (/^What number multiplied by/.test(clue) && sp.length === 2) {
        // "What number multiplied by k gives p?": p / k.
        const [k, p] = sp.map(evalArith);
        return k && p ? ratCheck(div(p, k), ans) : null;
    }
    if (/drops by|falls by|decreases by/i.test(clue)) {
        // "drops by 7 every hour for 7 hours": a negative total change.
        const n = numsOf(clue);
        if (n.length === 2) return ratCheck(neg(mul(n[0], n[1])), ans);
    }
    if (sp.length === 1 && isOp(sp[0])) {
        const v = evalArith(sp[0]);
        return v ? ratCheck(v, ans) : null;
    }
    const n = numsOf(clue);
    if (n.length === 2 && !SUB_WORDS.test(clue)) return ratCheck(mul(n[0], n[1]), ans);
    return null;
}

function vBodmas(clue, ans) {
    const sp = maths(clue);
    if (/^Insert one pair of brackets/.test(clue) && sp.length === 1) {
        // The answer is the same tokens with one pair of brackets, and it must equal the target.
        const [lhs, rhs] = sp[0].split('=');
        const target = evalArith(rhs);
        const got = evalArith(String(ans));
        const bare = (s) => plainArith(s).replace(/[()]/g, '');
        const same = bare(String(ans)) === bare(lhs);
        return { ok: same && target !== null && got !== null && eq(got, target), expected: `${rhs.trim()} with brackets added to ${lhs.trim()}` };
    }
    if (/^Tickets cost/.test(clue) && sp.length === 4) {
        // "Tickets cost $a each for adults and $c each for children ... $n adults and $m children".
        const [a, c, n, m] = sp.map(evalArith);
        if (!a || !c || !n || !m) return null;
        return ratCheck(add(mul(a, n), mul(c, m)), ans);
    }
    if (isExplain(clue)) {
        const c = correctedValue(sp);
        return c ? ratCheck(c, ans) : null;
    }
    if (sp.length !== 1) return null;
    const v = evalArith(sp[0]);
    return v ? ratCheck(v, ans) : null;
}

const NEG_WORDS = /withdraw|loss|spend|drop|below|down|debit|fall|lose|decreas/i;
const POS_WORDS = /gain|deposit|profit|rise|going up|above|increas|credit/i;
function vDirected(clue, ans) {
    const n = numsOf(clue);
    if (/directed number/i.test(clue) && n.length === 1) {
        const negative = NEG_WORDS.test(clue);
        const positive = POS_WORDS.test(clue);
        if (negative === positive) return null;
        const mag = abs(n[0]);
        return ratCheck(negative ? neg(mag) : mag, ans);
    }
    if (/I spent/.test(clue) && n.length === 2) return ratCheck(add(n[1], n[0]), ans);
    if (/dives/.test(clue) && n.length === 2) return ratCheck(sub(n[0], n[1]), ans);
    if (/vertical distance|difference in height/.test(clue) && n.length === 2) {
        return ratCheck(sub(n[0], n[1]), ans);
    }
    if (/degrees/.test(clue) && /changes from|dawn|midday/.test(clue) && n.length === 2) {
        return ratCheck(sub(n[1], n[0]), ans);
    }
    if (/lift starts/.test(clue) && n.length === 2) return ratCheck(add(n[0], abs(n[1])), ans);
    if (/A test has/.test(clue) && n.length === 4) {
        const [N, P, M, X] = n;
        if (/how many points/i.test(clue)) return ratCheck(add(mul(sub(N, X), P), mul(X, M)), ans);
        if (/how many questions/i.test(clue)) return ratCheck(div(sub(X, mul(N, M)), sub(P, M)), ans);
    }
    return null;
}

// ---------- Decimals / Fractions ----------------------------------------
const DEC_SUB = /left|remain|poured|pouring|used|balance|spend|removing|removed|take away/i;
const SUM_WORDS = /total|altogether|combined|in all|added|more is|grows another|sum/i;
function vDecimalsAddSub(clue, ans) {
    const sp = maths(clue);
    if (isExplain(clue)) {
        const c = correctedValue(sp);
        return c ? ratCheck(c, ans) : null;
    }
    const q = sp.find((s) => /\\square|\?/.test(s));
    if (q) return solveMissing(q, ans);
    if (sp.length === 1 && isOp(sp[0])) {
        const v = evalArith(sp[0]);
        return v ? ratCheck(v, ans) : null;
    }
    const v = sp.map(evalArith);
    if (v.some((x) => x === null)) return null;
    if (/difference/i.test(clue) && v.length === 2) return ratCheck(abs(sub(v[0], v[1])), ans);
    if (/How much more|first \w+ longer/.test(clue) && v.length === 2) return ratCheck(sub(v[0], v[1]), ans);
    if (/^Add /.test(clue) && v.length === 2) return ratCheck(add(v[0], v[1]), ans);
    if (/^Subtract /.test(clue) && v.length === 2) return ratCheck(sub(v[1], v[0]), ans);
    if (/sum of/i.test(clue)) return ratCheck(total(v), ans);
    const n = numsOf(clue);
    if (n.length < 2) return null;
    if (SUM_WORDS.test(clue)) return ratCheck(total(n), ans);
    if (DEC_SUB.test(clue) && n.length === 2) return ratCheck(sub(n[0], n[1]), ans);
    return null;
}

function vFractionsAddSub(clue, ans) {
    const sp = maths(clue);
    if (isExplain(clue)) {
        const c = correctedValue(sp);
        return c ? ratCheck(c, ans) : null;
    }
    const q = sp.find((s) => /\\square|\?/.test(s));
    if (q) return solveMissing(q, ans);
    if (sp.length === 1 && isOp(sp[0])) {
        const v = evalArith(sp[0]);
        return v ? ratCheck(v, ans) : null;
    }
    const v = sp.map(evalArith);
    if (v.length < 2 || v.some((x) => x === null)) return null;
    if (/eats/i.test(clue) && /that was/i.test(clue) && v.length === 2) {
        return ratCheck(sub(v[1], v[0]), ans);
    }
    if (/second jug|second bar/.test(clue) && v.length === 2) return ratCheck(sub(v[1], v[0]), ans);
    if (/How much (?:more|further)|difference between|is drained/.test(clue) && v.length === 2) return ratCheck(sub(v[0], v[1]), ans);
    if (/total|altogether|added|another|then|further|more/i.test(clue)) return ratCheck(total(v), ans);
    if (/remains|left|drained|used|eats|spent/i.test(clue) && v.length === 2) {
        return ratCheck(sub(v[0], v[1]), ans);
    }
    return null;
}

// ---------- Rounding -----------------------------------------------------
function vRounding(clue, ans) {
    const cash = clue.match(/\$\\\$(\d+\.\d\d)\$.*nearest \$5\$ cents/);
    if (cash) {
        // Cash rounding: the total goes to the nearest 5 cents.
        return ratCheck(roundTo(decR(cash[1]), decR('0.05')), ans);
    }
    const sp = maths(clue);
    // Units follow "nearest": "nearest $100$", "nearest $100$ and $10$", "nearest whole number".
    const unitClause = clue.match(/nearest\s+((?:\*whole number\*|(?:\$\d+\$|\d+)(?:\s+and\s+(?:\$\d+\$|\d+))?))/);
    const units = unitClause
        ? [...unitClause[1].matchAll(/\d+/g)].map((m) => R(m[0]))
        : [];
    if (unitClause && /whole number/.test(unitClause[1])) units.push(R(1));
    if (units.length === 0 && /whole number/i.test(clue)) units.push(R(1));
    const rounding = /rounding \$?(\d+)\$? first/.exec(clue);
    const ansR = parseAnswerRat(ans);
    if (ansR === null) return { ok: false, expected: '(unreadable answer)' };
    const opSpans = sp.filter(isOp);

    if (opSpans.length === 1) {
        // Estimate an operation: round the operands (each, or the named one).
        const plain = plainArith(opSpans[0]);
        const numTxt = plain.match(/\d+(?:\.\d+)?/g) || [];
        const parts = plain.split(/\d+(?:\.\d+)?/);
        const vals = numTxt.map(decR);
        const roundable = numTxt.map((t) => !rounding || t === rounding[1]);
        const build = (xs) => {
            let out = parts[0];
            xs.forEach((x, i) => { out += rs(x) + parts[i + 1]; });
            return evalArith(out);
        };
        if (units.length > 0) {
            const xs = vals.map((v, i) => (roundable[i]
                ? roundTo(v, units[units.length === numTxt.length ? i : 0] ?? units[0])
                : v));
            const val = build(xs);
            return val ? ratCheck(val, ans) : null;
        }
        // No unit given ("rounding 898 first"). The clue names no place value, so a
        // rounded operand may be any power-of-ten rounding, or the dividend rounded to
        // the nearest multiple of the divisor (the friendly figure for a division).
        const options = vals.map((v, i) => {
            if (!roundable[i]) return [v];
            const seen = new Map();
            for (let k = 0; k <= 4; k++) {
                const r = roundTo(v, R(10n ** BigInt(k)));
                seen.set(rs(r), r);
            }
            if (plain.includes('/') && i === 0 && vals.length > 1) {
                const r = roundTo(v, vals[1]);
                seen.set(rs(r), r);
            }
            return [...seen.values()];
        });
        const pick = (i, xs) => {
            if (i === options.length) {
                const val = build(xs);
                return val !== null && eq(val, ansR);
            }
            return options[i].some((x) => pick(i + 1, [...xs, x]));
        };
        return { ok: pick(0, []), expected: 'a power-of-ten rounding of the operands' };
    }

    if (/^Sam rounds/.test(clue) && units.length === 1) {
        // "Sam rounds $x$ to the nearest $u$ and gets $y$. Explain...": round x correctly.
        const x = sp[0] === undefined ? null : evalArith(sp[0]);
        return x ? ratCheck(roundTo(x, units[0]), ans) : null;
    }
    if (/rounding the .* to the nearest .* and the .* to the nearest/.test(clue)) {
        // "A stadium has $87$ rows with $325$ seats ... rounding the rows to the nearest $10$
        // and the seats to the nearest $100$": each figure (in order) takes its own unit.
        const units2 = [...clue.matchAll(/to the nearest \$(\d+)\$/g)].map((m) => R(m[1]));
        const figs = numsOf(clue.split('Estimate')[0]);
        if (figs.length > 0 && figs.length === units2.length) {
            return ratCheck(figs.map((x, i) => roundTo(x, units2[i])).reduce((x, y) => mul(x, y)), ans);
        }
    }
    const nums = numsOf(clue.replace(/nearest\s+(?:\*whole number\*|(?:\$\d+\$|\d+)(?:\s+and\s+(?:\$\d+\$|\d+))?)/g, ''));
    if (nums.length === 0) return null;
    const unit = units[0] ?? R(1);
    if (nums.length === 1) {
        if (units.length === 0) {
            // Ambiguous single figure: accept a power-of-ten rounding.
            for (let k = 0; k <= 6; k++) {
                if (eq(roundTo(nums[0], R(10n ** BigInt(k))), ansR)) return { ok: true, expected: 'power-of-ten rounding' };
            }
            return { ok: false, expected: 'no power-of-ten rounding matches' };
        }
        return ratCheck(roundTo(nums[0], unit), ans);
    }
    // Several figures in words (e.g. rows x plants, each donates): round each, then multiply.
    return ratCheck(nums.map((x) => roundTo(x, unit)).reduce((x, y) => mul(x, y)), ans);
}

// ---------- Indices / Algebra indices ----------------------------------
function vIndices(clue, ans) {
    const sp = maths(clue);
    // "Sam divides 2 to the power 6 by 2 to the power 2 ..." (words, no maths span).
    const sam = /^Sam divides (\d+) to the power (\d+) by (\d+) to the power (\d+)/.exec(clue);
    if (sam && sam[1] === sam[3]) return ratCheck(ipow(R(sam[1]), Number(sam[2]) - Number(sam[4])), ans);
    if (isExplain(clue)) {
        const c = correctedValue(sp);
        return c ? ratCheck(c, ans) : null;
    }
    const q = sp.find((s) => /\?|\\square/.test(s));
    if (q) {
        const [L, rhsTxt] = q.split('=');
        if (rhsTxt === undefined) return null;
        const target = evalArith(rhsTxt);
        if (!target) return null;
        const sols = [];
        for (let k = -10; k <= 20; k++) {
            const v = evalArith(L.replace(/\?|\\square/, `(${k})`));
            if (v && eq(v, target)) sols.push(k);
        }
        return { ok: sols.includes(Number(String(ans).trim())), expected: sols.join('|') };
    }
    const expr = sp.find((s) => s.includes('^') && !s.includes('='));
    if (!expr) return null;
    const val = evalArith(expr);
    if (!val) return null;
    const a = String(ans).trim();
    const pw = a.match(/^(\d+)\^(\d+)$/);
    if (pw) {
        const base = sp.find((s) => /^\d+$/.test(s)) ?? expr.match(/(\d+)\^/)?.[1];
        let exp = null;
        for (let e = 0; e <= 40 && exp === null; e++) if (eq(ipow(R(base), e), val)) exp = e;
        return { ok: pw[1] === base && Number(pw[2]) === exp, expected: `${base}^${exp}` };
    }
    return ratCheck(val, ans);
}

// Solve ax^2 + bx + c = 0 from the clue's equation and compare the roots.
function vQuadratic(clue, ans) {
    const eqSpan = maths(clue).find((s) => /x\^\{?2\}?/.test(s) && s.includes('='));
    if (!eqSpan) return null;
    const [lhsRaw, rhsRaw] = eqSpan.split('=');
    const rhs = evalArith(rhsRaw ?? '0');
    if (!rhs) return null;
    const lhs = lhsRaw.replace(/\s+/g, '').replace(/\^\{2\}/g, '^2').replace(/^\+/, '');
    const coef = (t) => (t === '' || t === '+' ? 1 : t === '-' ? -1 : Number(t));
    let a = 0;
    let b = 0;
    let c = 0;
    for (const t of lhs.match(/[+-]?[^+-]+/g) || []) {
        if (/x\^2$/.test(t)) a += coef(t.slice(0, -3));
        else if (/x$/.test(t)) b += coef(t.slice(0, -1));
        else if (/^[+-]?\d+$/.test(t)) c += Number(t);
        else return null;
    }
    c -= Number(rhs.n) / Number(rhs.d);
    if (a === 0) return null;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return null;
    const roots = [(-b + Math.sqrt(disc)) / (2 * a), (-b - Math.sqrt(disc)) / (2 * a)].sort((x, y) => x - y);
    const txt = String(ans).replace(/\$/g, '').replace(/x\s*=\s*/g, '').replace(/\s+/g, '');
    let got;
    if (txt.startsWith('±')) {
        const v = Number(txt.slice(1));
        got = [-v, v];
    } else {
        got = txt.split(/,|or/).map(Number);
    }
    got = got.slice().sort((x, y) => x - y);
    const ok = got.length === roots.length && roots.every((r, i) => Math.abs(r - got[i]) < 1e-6);
    return { ok, expected: roots.map((r) => r.toFixed(4)).join(',') };
}

// ---------- Linear Relationships, Length, Time, Logs, Functions ---------
// The gradient of a gradient-and-point clue: stated, taken from a parallel or
// perpendicular line, or given as a rise over a run.
function gpSlope(clue) {
    const gm = clue.match(/gradient \$([^$]+)\$/);
    if (gm) return evalArith(gm[1]);
    const lineGrad = (tex) => {
        const m = tex.match(/^y = (-?)(?:\\frac\{(\d+)\}\{(\d+)\}|(\d*))x/);
        if (!m) return null;
        const v = m[2] ? R(m[2], m[3]) : R(m[4] === '' ? 1 : m[4]);
        return m[1] ? neg(v) : v;
    };
    let l = clue.match(/parallel\W* to (?:the line )?\$([^$]+)\$/);
    if (l) return lineGrad(l[1]);
    l = clue.match(/perpendicular\W* to (?:the line )?\$([^$]+)\$/);
    if (l) { const g = lineGrad(l[1]); return g && g.n !== 0n ? neg(R(g.d, g.n)) : null; }
    const runs = [
        [/(rises|falls) \$(\d+)\$ units for every \$(\d+)\$ units/, (r) => [r[1] === 'rises', r[2], r[3]]],
        [/\$y\$ (increases|decreases) by \$(\d+)\$ whenever \$x\$ increases by \$(\d+)\$/, (r) => [r[1] === 'increases', r[2], r[3]]],
        [/\$x\$ increases by \$1\$, \$y\$ (increases|decreases) by \$(\d+)\$/, (r) => [r[1] === 'increases', r[2], 1]],
        [/step of \$1\$ to the right makes \$y\$ go (up|down) by \$(\d+)\$/, (r) => [r[1] === 'up', r[2], 1]],
    ];
    for (const [re, read] of runs) {
        const r = clue.match(re);
        if (r) { const [up, rise, run] = read(r); const v = R(rise, run); return up ? v : neg(v); }
    }
    return null;
}

function vLinearGP(clue, ans) {
    const slope = gpSlope(clue);
    if (!slope) return null;
    let intercept;
    const pt = clue.match(/\((-?\d+),\s*(-?\d+)\)/);
    if (pt) {
        intercept = sub(R(pt[2]), mul(slope, R(pt[1])));
    } else {
        const nums = maths(clue).map(evalArith).filter((v) => v !== null);
        if (nums.length < 2) return null;
        intercept = nums[nums.length - 1];
    }
    const s = String(ans).replace(/\$/g, '').replace(/\s+/g, '').replace(/^y=/, '');
    const mm = s.match(/^(\(-?\d+\/\d+\)|-?\d+|-|)x(.*)$/);
    if (!mm) return null;
    const mTok = mm[1];
    const gotSlope = mTok === '' ? R(1) : mTok === '-' ? R(-1) : parseAnswerRat(mTok);
    let gotInt = R(0);
    if (mm[2] !== '') {
        const im = mm[2].match(/^([+-])(\(?\d+\/\d+\)?|\d+(?:\.\d+)?)$/);
        if (!im) return null;
        const v = parseAnswerRat(im[2]);
        gotInt = im[1] === '-' ? neg(v) : v;
    }
    const ok = gotSlope !== null && eq(gotSlope, slope) && eq(gotInt, intercept);
    const sign = intercept.n < 0n ? '' : '+';
    return { ok, expected: `y=${rs(slope)}x${sign}${rs(intercept)}` };
}

const LEN_FACTOR = { km: R(1000), m: R(1), cm: R(1, 100), mm: R(1, 1000) };
const AREA_FACTOR = { km: R(1000000), m: R(1), cm: R(1, 10000), mm: R(1, 1000000), ha: R(10000) };
const UNIT_NAME = { kilometres: 'km', centimetres: 'cm', millimetres: 'mm', metres: 'm', hectares: 'ha' };
function vLength(clue, ans) {
    const sp = maths(clue);
    if (sp.length === 0) return null;
    const body = sp[0].replace(/\\text\{/g, '').replace(/[{}]/g, '').replace(/\\[ ,]/g, ' ')
        .replace(/(?<=\d) (?=\d{3}\b)/g, '');
    const pairs = [...body.matchAll(/(\d+(?:\.\d+)?)\s*(km|cm|mm|ha|m)(\^2)?/g)];
    if (pairs.length === 0) return null;
    const area = pairs.some((p) => p[3] || p[2] === 'ha');
    const tail = clue.slice(clue.lastIndexOf(' to ') + 4).replace(/\\text\{/g, ' ').replace(/[{}$\\]/g, '');
    const tm = tail.match(/(kilometres|centimetres|millimetres|metres|hectares|km|cm|mm|ha|m)(\^2|²)?/);
    if (!tm) return null;
    const target = UNIT_NAME[tm[1]] ?? tm[1];
    const targetArea = Boolean(tm[2]) || target === 'ha';
    if (area !== targetArea) return null;
    const F = area ? AREA_FACTOR : LEN_FACTOR;
    const sum = pairs.map((p) => mul(decR(p[1]), F[p[2]])).reduce((x, y) => add(x, y));
    return ratCheck(div(sum, F[target]), ans);
}

// Standard-time offsets from UTC, in minutes (Perth UTC+8; Adelaide and Darwin UTC+9:30;
// Sydney and Brisbane UTC+10). Used where the clue names the zones but states no offset.
const ZONE_UTC = { Perth: 480, Adelaide: 570, Darwin: 570, Sydney: 600, Brisbane: 600 };
const ZONES = 'Perth|Adelaide|Darwin|Sydney|Brisbane';
const CLOCK = String.raw`\$(\d{1,2})(?:\{:\}|:)(\d{2})\$`;
const clockMins = (h, m) => Number(h) * 60 + Number(m);
const hhmm = (mins) => {
    const t = ((mins % 1440) + 1440) % 1440;
    return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
// A stated offset "$N$ minutes|hours ahead|behind" in minutes (ahead positive), or null.
function statedOffset(clue) {
    const m = clue.match(/\$(\d+)\$ (minutes?|hours?) (ahead|behind)/);
    if (!m) return null;
    const mins = Number(m[1]) * (m[2].startsWith('hour') ? 60 : 1);
    return m[3] === 'ahead' ? mins : -mins;
}
function vTimeZones(clue, ans) {
    if (/daylight|DST|summer time/i.test(clue)) return null;
    const std = /\(standard time\)/.test(clue);
    const want = (mins) => ({ ok: String(ans).trim() === hhmm(mins), expected: hhmm(mins) });
    if (/lasts|flies for|flight time is/.test(clue)) {
        // "A flight leaves Perth at $07{:}20$ and lasts $5$ hours $15$ minutes. Sydney is $2$ hours ahead."
        const dep = clue.match(new RegExp(`(${ZONES}) at ${CLOCK}`));
        const dest = clue.match(/arrival time in (Perth|Adelaide|Darwin|Sydney|Brisbane)/);
        const dur = clue.match(/(?:lasts|flies for|flight time is) \$(\d+)\$ hours?(?: and)?(?: \$(\d+)\$ minutes?)?/);
        if (!dep || !dest || !dur) return null;
        let diff = ZONE_UTC[dest[1]] - ZONE_UTC[dep[1]];
        const stated = statedOffset(clue);
        if (stated !== null) {
            if (std && stated !== diff) {
                return { ok: false, expected: `${diff} min (clue says ${stated} min, against standard time)` };
            }
            diff = stated;
        }
        const duration = Number(dur[1]) * 60 + Number(dur[2] ?? 0);
        return want(clockMins(dep[2], dep[3]) + duration + diff);
    }
    if (std) {
        // Error-spotting: the correct time is the start time moved by the standard-time gap.
        //   "Sam says that when it is T in A, it is T2 in B (standard time)."
        //   "Alex works out the time in B as T2 when it is T in A (standard time)."
        //   "A call is made from A at T. Jo says the time in B is T2 (standard time)."
        const sam = clue.match(new RegExp(`when it is ${CLOCK} in (${ZONES}), it is ${CLOCK} in (${ZONES})`));
        const alex = clue.match(new RegExp(`time in (${ZONES}) as ${CLOCK} when it is ${CLOCK} in (${ZONES})`));
        const jo = clue.match(new RegExp(`from (${ZONES}) at ${CLOCK}\\. Jo says the time in (${ZONES}) is`));
        let from = null;
        if (sam) from = { h: sam[1], m: sam[2], zs: sam[3], zt: sam[6] };
        else if (alex) from = { h: alex[4], m: alex[5], zs: alex[6], zt: alex[1] };
        else if (jo) from = { h: jo[2], m: jo[3], zs: jo[1], zt: jo[4] };
        if (from) return want(clockMins(from.h, from.m) + ZONE_UTC[from.zt] - ZONE_UTC[from.zs]);
    }
    // "When it is T in A, what is the time in B, which is N ahead (standard time)?" The stated
    // offset is used; with the standard-time note it must also match the zone table.
    const start = clue.match(new RegExp(CLOCK));
    const off = statedOffset(clue);
    if (!start || off === null) return null;
    const zone = clue.match(/what is the time in (Perth|Adelaide|Darwin|Sydney|Brisbane)/);
    const fromZone = clue.match(new RegExp(`When it is ${CLOCK} in (${ZONES})`));
    if (std && zone && fromZone) {
        const gap = ZONE_UTC[zone[1]] - ZONE_UTC[fromZone[3]];
        if (gap !== off) return { ok: false, expected: `${gap} min (clue says ${off} min, against standard time)` };
    }
    return want(clockMins(start[1], start[2]) + off);
}

function vLogs(clue, ans) {
    const eqSpan = maths(clue).find((s) => /\^\{?x\}?/.test(s) && s.includes('='));
    if (!eqSpan) return null;
    const norm = eqSpan.replace(/\\times|\\cdot/g, '*').replace(/\s+/g, '').replace(/[{}]/g, '');
    const m = norm.match(/^(?:(\d+)\*)?(\d+)\^x(?:([+-])(\d+))?=(\d+)$/);
    if (!m) return null;
    const a = m[1] ? Number(m[1]) : 1;
    const b = Number(m[2]);
    const c = m[3] ? (m[3] === '+' ? 1 : -1) * Number(m[4]) : 0;
    const d = Number(m[5]);
    const v = (d - c) / a;
    if (v <= 0) return null;
    const x = Math.log(v) / Math.log(b);
    const dpm = clue.match(/(\d+)\s*(?:decimal places?|d\.p\.)/);
    if (dpm) {
        const dp = Number(dpm[1]);
        const expected = x.toFixed(dp);
        return { ok: Number(ans) === Number(expected), expected };
    }
    const nearest = Math.round(x);
    if (Math.abs(x - nearest) > 1e-9) return null;
    return { ok: Number(ans) === nearest, expected: String(nearest) };
}

const parseLin = (str) => {
    const s = str.replace(/\s+/g, '');
    let m = s.match(/^([+-]?\d*)x([+-]\d+)?$/);
    if (m) {
        const a = m[1] === '' || m[1] === '+' ? R(1) : m[1] === '-' ? R(-1) : R(m[1]);
        return { a, b: m[2] ? R(m[2]) : ZERO };
    }
    m = s.match(/^([+-]?\d+)$/);
    if (m) return { a: ZERO, b: R(m[1]) };
    return null;
};
// Value of a candidate expression in x (answers such as "(x + 2)/5" or "4x - 12").
function evalX(str, v) {
    const s = String(str).replace(/\$/g, '').replace(/\s+/g, '').replace(/\\dfrac/g, '\\frac')
        .replace(/(\d|\))x/g, '$1*x').replace(/x/g, `(${v})`);
    return evalArith(s);
}
function vFunctions(clue, ans) {
    const sp = maths(clue).map((s) => s.replace(/\s+/g, '').replace(/[{}]/g, ''));
    const defs = {};
    for (const s of sp) {
        const m = s.match(/^([fg])\(x\)=(.+)$/);
        if (m) {
            const lin = parseLin(m[2]);
            if (!lin) return null;
            defs[m[1]] = lin;
        }
    }
    if (!defs.f) return null;
    if (sp.some((s) => /^f\^-1(\(x\))?$/.test(s)) || /\binverse\b/i.test(clue)) {
        const { a, b } = defs.f;
        if (a.n === 0n) return null;
        const pts = [0, 1, 2, 7, -3];
        const ok = pts.every((v) => {
            const got = evalX(ans, v);
            return got !== null && eq(got, div(sub(R(v), b), a));
        });
        return { ok, expected: `(x - ${rs(b)})/${rs(a)}` };
    }
    const m = sp.map((s) => s.match(/^([fg])\(([fg])\((.+)\)\)(?:=(.+))?$/)).find(Boolean);
    if (!m) return null;
    const outer = defs[m[1]];
    const inner = defs[m[2]];
    if (!outer || !inner) return null;
    const A = mul(outer.a, inner.a);
    const B = add(mul(outer.a, inner.b), outer.b);
    if (m[4] !== undefined) {
        const k = evalArith(m[4]);
        if (!k || A.n === 0n) return null;
        return ratCheck(div(sub(k, B), A), ans);
    }
    if (m[3] === 'x') {
        const pts = [0, 1, 2, 5];
        const ok = pts.every((v) => {
            const got = evalX(ans, v);
            return got !== null && eq(got, add(mul(A, R(v)), B));
        });
        return { ok, expected: `${rs(A)}x + ${rs(B)}` };
    }
    const v = evalArith(m[3]);
    if (!v) return null;
    return ratCheck(add(mul(A, v), B), ans);
}

// ---------- the options under test -------------------------------------
const OPTIONS = [
    ['Integers', 'order-compare', 'Stage 4', vOrderCompare],
    ['Integers', 'subtract', 'Stage 4', vIntSubtract],
    ['Integers', 'multiply', 'Stage 4', vIntMultiply],
    ['Integers', 'bodmas', 'Stage 4', vBodmas],
    ['Integers', 'directed-context', 'Stage 4', vDirected],
    ['Decimals', 'add-subtract', 'Stage 4', vDecimalsAddSub],
    ['Rounding', 'nearest', 'Stage 4', vRounding],
    ['Fractions', 'add-subtract', 'Stage 4', vFractionsAddSub],
    ['Algebra', 'indices-laws', 'Stage 5', vIndices],
    ['Algebra', 'quadratic-solve', 'Stage 5', vQuadratic],
    ['Indices', 'indices-divide', 'Stage 4', vIndices],
    ['Indices', 'indices-power', 'Stage 4', vIndices],
    ['Linear Relationships', 'equation-from-gp', 'Stage 5', vLinearGP],
    // Hard is a worded problem in mixed units, recomputed in difficulty-progression.test.mjs
    ['Length', 'unit-convert', 'Stage 4', vLength, ['Easy', 'Medium']],
    ['Time', 'zones', 'Stage 4', vTimeZones],
    ['Logarithms', 'exp-equations-logs', 'Stage 5', vLogs],
    ['Functions', 'inverse-composite', 'Stage 5', vFunctions],
];

const shapeOf = (clue) => clue.replace(/\$[^$]*\$/g, '$M$').replace(/\d+(?:\.\d+)?/g, '#').replace(/\n/g, ' / ');
const isKnownBug = (topic, key, difficulty, seed, clue, answer) => KNOWN_BUGS.some((b) => b.topic === topic
    && b.key === key && b.difficulty === difficulty && b.seed === seed && b.clue === clue && b.answer === answer);

for (const [topic, key, stage, verify, levels = DIFFS] of OPTIONS) {
    for (const difficulty of levels) {
        test(`${topic} / ${key} @ ${difficulty}: answers recomputed from the clue`, (t) => {
            let count = 0;
            let verified = 0;
            const wrong = [];
            const unparsed = new Map();
            for (const seed of SEEDS) {
                const qs = generateMathsQuestions({
                    subTopic: topic, difficulty, count: COUNT, seed,
                    subOpsFilter: { [topic]: [key] }, stage, includePath: true,
                });
                for (const q of qs) {
                    count++;
                    const answer = String(q.answer);
                    if (isKnownBug(topic, key, difficulty, seed, q.clue, answer)) continue;
                    let r = null;
                    let error = null;
                    try {
                        r = verify(q.clue, answer);
                    } catch (e) {
                        error = e.message;
                    }
                    if (r && r.ok) {
                        verified++;
                    } else if (r) {
                        wrong.push(`  seed ${seed}: ${JSON.stringify(q.clue)} -> generator "${answer}", recomputed "${r.expected}"`);
                    } else {
                        const shape = shapeOf(q.clue);
                        if (!unparsed.has(shape)) unparsed.set(shape, `${JSON.stringify(q.clue)}${error ? ` (threw: ${error})` : ''}`);
                    }
                }
            }
            t.diagnostic(`${topic} / ${key} @ ${difficulty}: ${verified}/${count} verified`);
            for (const [shape, example] of unparsed) t.diagnostic(`unparsed: ${shape} e.g. ${example}`);
            assert.equal(wrong.length, 0,
                `${topic} / ${key} @ ${difficulty}: generator answer disagrees with the clue:\n${wrong.slice(0, 10).join('\n')}`);
            const ratio = count === 0 ? 0 : verified / count;
            const listing = [...unparsed.values()].slice(0, 25).map((c) => `  ${c}`).join('\n');
            assert.ok(ratio >= MIN_VERIFIED,
                `${topic} / ${key} @ ${difficulty}: only ${verified}/${count} verified (${(ratio * 100).toFixed(1)}%). Unparsed clue shapes:\n${listing}`);
        });
    }
}
