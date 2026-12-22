// =============================================================
// core/aiVerify.js — work out a drafted answer independently, when it can.
//
// The model writes the clue, the answer and the working, so a wrong answer can
// look right beside its working. This module recomputes the answer for two clue
// shapes it can read without guessing, using exact fractions (BigInt):
//
//   1. "Calculate $…$" (also Evaluate, Work out, Find): one arithmetic
//      expression of whole numbers, decimals, fractions, brackets, powers and
//      + − × ÷.
//   2. "Solve $…$ for $x$": one linear equation in x.
//
// The result is one of three statuses:
//   agrees    - the answer matches the recomputed value: the draft is checked.
//   disagrees - the answer does not match a value that was computed exactly:
//               the draft is dropped.
//   unchecked - any other clue, or a value that cannot be decided exactly
//               (a rounded answer to a non-terminating decimal, say). The draft
//               is kept and flagged for the teacher to check.
//
// Pure: no DOM, no network, no eval. core/aiQuestions.js imports it, so the
// worker and the app share one answer.
// =============================================================

export const AGREES = 'agrees';
export const DISAGREES = 'disagrees';
export const UNCHECKED = 'unchecked';

// Words the stem may use outside the maths. Anything else (of, more than, per,
// a unit name, a second question) could change what is being computed, so the
// clue is left unchecked rather than guessed at.
const CALC_VERBS = new Set(['calculate', 'evaluate', 'work', 'find']);
const CALC_WORDS = new Set([
    'calculate', 'evaluate', 'work', 'out', 'find', 'and', 'write', 'give', 'your',
    'answer', 'as', 'a', 'an', 'the', 'fraction', 'in', 'simplest', 'form', 'decimal', 'exact',
]);
const SOLVE_WORDS = new Set([
    'solve', 'for', 'the', 'equation', 'and', 'write', 'give', 'your', 'answer', 'as',
    'a', 'fraction', 'in', 'simplest', 'form', 'decimal', 'x',
]);
// Rounding changes the answer on purpose, so these clues are never compared exactly.
const ROUNDING_RE = /\b(round|rounded|decimal places?|dp|significant|nearest|estimate|approximately|correct to)\b/i;
const OPTION_LINE_RE = /^\s*\([A-D]\)/;

// ---- Exact rationals ----------------------------------------------

function gcd(a, b) {
    let x = a < 0n ? -a : a;
    let y = b < 0n ? -b : b;
    while (y) [x, y] = [y, x % y];
    return x;
}

function rat(n, d = 1n) {
    if (d === 0n) return null;
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d) || 1n;
    return { n: n / g, d: d / g };
}

const add = (p, q) => rat(p.n * q.d + q.n * p.d, p.d * q.d);
const sub = (p, q) => rat(p.n * q.d - q.n * p.d, p.d * q.d);
const mul = (p, q) => rat(p.n * q.n, p.d * q.d);
const div = (p, q) => (q.n === 0n ? null : rat(p.n * q.d, p.d * q.n));
const neg = p => rat(-p.n, p.d);
const same = (p, q) => p.n === q.n && p.d === q.d;

function power(p, k) {
    let r = rat(1n);
    for (let i = 0; i < k; i++) r = mul(r, p);
    return r;
}

// True when the decimal expansion stops (the denominator has only 2s and 5s).
function terminates(r) {
    let d = r.d;
    while (d % 2n === 0n) d /= 2n;
    while (d % 5n === 0n) d /= 5n;
    return d === 1n;
}

// ---- Reading the maths --------------------------------------------

/** LaTeX-ish text to tokens, or null for anything outside the small grammar. */
function tokenize(src) {
    const out = [];
    let rest = src;
    while (rest.length) {
        const c = rest[0];
        if (c === ' ' || c === '\t' || c === '\n') { rest = rest.slice(1); continue; }
        const num = /^\d+(?:\.\d+)?/.exec(rest);
        if (num) { out.push({ t: 'num', v: num[0] }); rest = rest.slice(num[0].length); continue; }
        const cmd = /^\\(frac|dfrac|times|cdot|div)(?![A-Za-z])/.exec(rest);
        if (cmd) {
            const map = { frac: 'frac', dfrac: 'frac', times: 'mul', cdot: 'mul', div: 'div' };
            out.push({ t: map[cmd[1]] });
            rest = rest.slice(cmd[0].length);
            continue;
        }
        if (c === 'x') { out.push({ t: 'x' }); rest = rest.slice(1); continue; }
        if (c === '/') { out.push({ t: 'div' }); rest = rest.slice(1); continue; }
        if ('+-()^{}'.includes(c)) { out.push({ t: c }); rest = rest.slice(1); continue; }
        return null;
    }
    return out;
}

/** Tokens to a syntax tree, or null. Precedence: brackets, powers, × ÷, + −. */
function parseTokens(tokens) {
    let pos = 0;
    const eat = t => {
        if (tokens[pos]?.t === t) { pos++; return true; }
        return false;
    };
    const peek = () => tokens[pos]?.t;

    function expr() {
        let left = term();
        while (left && (peek() === '+' || peek() === '-')) {
            const op = tokens[pos++].t;
            const right = term();
            if (!right) return null;
            left = { op, a: left, b: right };
        }
        return left;
    }

    function term() {
        let left = unary();
        while (left) {
            const t = peek();
            if (t === 'mul' || t === 'div') {
                pos++;
                const right = unary();
                if (!right) return null;
                left = { op: t, a: left, b: right };
            } else if (t === 'x' || t === '(' || t === 'frac') {
                // Implicit multiplication: 2x, 2(3 + 4), 2\frac{1}{2}
                const right = unary();
                if (!right) return null;
                left = { op: 'mul', a: left, b: right };
            } else {
                break;
            }
        }
        return left;
    }

    function unary() {
        if (eat('-')) {
            const a = unary();
            return a && { op: 'neg', a };
        }
        if (eat('+')) return unary();
        return power();
    }

    function power() {
        const base = primary();
        if (!base) return null;
        if (!eat('^')) return base;
        const braced = eat('{');
        if (peek() !== 'num') return null;
        const k = tokens[pos++].v;
        if (braced && !eat('}')) return null;
        if (!/^\d+$/.test(k) || Number(k) > 12) return null;
        return { op: 'pow', a: base, k: Number(k) };
    }

    function primary() {
        const tk = tokens[pos];
        if (!tk) return null;
        if (tk.t === 'num') {
            pos++;
            return { op: 'num', v: tk.v };
        }
        if (tk.t === 'x') {
            pos++;
            return { op: 'x' };
        }
        if (tk.t === '(') {
            pos++;
            const inner = expr();
            return inner && eat(')') ? inner : null;
        }
        if (tk.t === 'frac') {
            pos++;
            if (!eat('{')) return null;
            const a = expr();
            if (!a || !eat('}') || !eat('{')) return null;
            const b = expr();
            if (!b || !eat('}')) return null;
            return { op: 'div', a, b };
        }
        return null;
    }

    const tree = expr();
    return tree && pos === tokens.length ? tree : null;
}

function decimalRat(text) {
    const [whole, frac = ''] = text.split('.');
    return rat(BigInt(whole + frac), 10n ** BigInt(frac.length));
}

/** Value of a tree at x (a rational), or null: a division by zero, or x with no value. */
function evaluate(node, x) {
    switch (node.op) {
        case 'num': return decimalRat(node.v);
        case 'x': return x;
        case 'neg': {
            const a = evaluate(node.a, x);
            return a && neg(a);
        }
        case 'pow': {
            const a = evaluate(node.a, x);
            return a && power(a, node.k);
        }
        default: {
            const a = evaluate(node.a, x);
            const b = a && evaluate(node.b, x);
            if (!a || !b) return null;
            if (node.op === '+') return add(a, b);
            if (node.op === '-') return sub(a, b);
            if (node.op === 'mul') return mul(a, b);
            return div(a, b);
        }
    }
}

/** The answer's value as a rational, or null when it is not a plain number. */
function answerValue(text) {
    let s = text.replace(/\$/g, '').replace(/−/g, '-').trim();
    s = s.replace(/\.$/, '').replace(/^x\s*=\s*/, '');
    // Drop trailing unit words ("12 cm²"), but only after a number or a closing bracket.
    s = s.replace(/(?<=[\d})])\s*[A-Za-z°²³][A-Za-z°²³ ]*$/, '').trim();
    const tokens = tokenize(s);
    if (!tokens || tokens.some(t => t.t === 'x')) return null;
    const tree = parseTokens(tokens);
    return tree ? evaluate(tree, null) : null;
}

/** The stem outside the maths, and the maths spans in order, or null if unpaired. */
function readClue(clue) {
    const text = clue.split('\n').filter(line => !OPTION_LINE_RE.test(line)).join('\n');
    const spans = [];
    const bare = text.replace(/\$([^$]*)\$/g, (_, s) => {
        spans.push(s);
        return ' ';
    });
    if (bare.includes('$') || /\d/.test(bare)) return null;
    const words = bare.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
    return { spans, words };
}

// ---- The check -----------------------------------------------------

function calculate(clue, answer) {
    const read = readClue(clue);
    if (!read || read.spans.length !== 1 || read.spans[0].includes('=')) return UNCHECKED;
    if (!read.words.every(w => CALC_WORDS.has(w))) return UNCHECKED;
    const tokens = tokenize(read.spans[0]);
    const tree = tokens && parseTokens(tokens);
    const value = tree && evaluate(tree, null);
    const want = answerValue(answer);
    if (!value || !want) return UNCHECKED;
    if (same(value, want)) return AGREES;
    // A rounded answer to a non-terminating value cannot be compared exactly.
    return terminates(value) ? DISAGREES : UNCHECKED;
}

function solve(clue, answer) {
    const read = readClue(clue);
    if (!read || !read.words.every(w => SOLVE_WORDS.has(w))) return UNCHECKED;
    const equations = read.spans.filter(s => s.includes('='));
    if (equations.length !== 1) return UNCHECKED;
    // Any other maths in the stem must be the variable itself.
    if (read.spans.some(s => s !== equations[0] && s.trim() !== 'x')) return UNCHECKED;
    const sides = equations[0].split('=');
    if (sides.length !== 2) return UNCHECKED;
    const trees = sides.map(side => {
        const tokens = tokenize(side);
        return tokens && parseTokens(tokens);
    });
    if (trees.some(t => !t)) return UNCHECKED;

    // The difference of the two sides, at three points. Linear only if the steps match.
    const diff = x => {
        const l = evaluate(trees[0], x);
        const r = evaluate(trees[1], x);
        return l && r && sub(l, r);
    };
    const f0 = diff(rat(0n));
    const f1 = diff(rat(1n));
    const f2 = diff(rat(2n));
    if (!f0 || !f1 || !f2) return UNCHECKED;
    const slope = sub(f1, f0);
    if (!same(sub(f2, f1), slope) || slope.n === 0n) return UNCHECKED;
    const root = div(neg(f0), slope);
    const want = answerValue(answer);
    if (!root || !want) return UNCHECKED;
    return same(root, want) ? AGREES : DISAGREES;
}

/**
 * Work out the answer a clue asks for, and compare it with the draft's answer.
 * @param {string} clue
 * @param {string} answer  the plain answer text (no $ needed)
 * @returns {'agrees'|'disagrees'|'unchecked'}
 */
export function verifyAnswer(clue, answer) {
    if (typeof clue !== 'string' || typeof answer !== 'string') return UNCHECKED;
    if (ROUNDING_RE.test(clue)) return UNCHECKED;
    const first = (clue.trim().match(/^[A-Za-z]+/) || [''])[0].toLowerCase();
    if (first === 'solve') return solve(clue, answer);
    if (CALC_VERBS.has(first)) return calculate(clue, answer);
    return UNCHECKED;
}
