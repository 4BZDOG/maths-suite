// =============================================================
// generators/topics/path/polynomials.js
// Polynomials: degree, the remainder theorem and the factor theorem.
// Every sub-op is Stage 5 Path content (pathway: 'path' in SUB_OPS).
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3f).
// =============================================================

import { rc, ri } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';

// The cubic's terms at x = r, worked out one by one: "1 - 1 - 9 + 9".
const _atRoot = (r, coeffs) => coeffs.map((c, i) => c * r ** (coeffs.length - 1 - i)).filter(Boolean)
    .map((v, i) => (i === 0 ? String(v) : v < 0 ? `- ${-v}` : `+ ${v}`)).join(' ');

// ---- Polynomials: degree, remainder theorem, factor theorem ----
export function genPolynomials(rng, diff, allowedOps) {
    const OPS = ['degree', 'remainder', 'factor-theorem'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);
    // Clean term: drops zero terms and "1" coefficients on x-powers.
    const _term = (coef, suffix) => {
        if (coef === 0) return '';
        const sign = coef < 0 ? ' - ' : ' + ';
        const mag = Math.abs(coef);
        const num = (suffix && mag === 1) ? '' : mag;
        return `${sign}${num}${suffix}`;
    };
    const _poly = (a, b, c, d) => `${a === 1 ? '' : a === -1 ? '-' : a}x^3${_term(b, 'x^2')}${_term(c, 'x')}${_term(d, '')}`;
    // Easy and Hard have their own templates; Medium (the standard cubic
    // skill, below) keeps the original wording.
    // Expanded polynomial from coefficients, highest power first: [c_n, …, c_0].
    const _polyOf = (cs) => {
        const n = cs.length - 1;
        let s = '';
        cs.forEach((c, i) => {
            if (c === 0) return;
            const pw = n - i, mag = Math.abs(c);
            const body = pw === 0 ? `${mag}` : `${mag === 1 ? '' : mag}x${pw === 1 ? '' : `^${pw}`}`;
            s = s === '' ? (c < 0 ? `-${body}` : body) : `${s}${c < 0 ? ' - ' : ' + '}${body}`;
        });
        return s || '0';
    };
    const _at = (cs, x) => cs.reduce((acc, c) => acc * x + c, 0);
    const _nz = (lo, hi) => { let v = 0; while (v === 0) v = ri(rng, lo, hi); return v; };
    const _sg = (v) => (v < 0 ? '-' : '+');
    const _co = (v) => (Math.abs(v) === 1 ? '' : `${Math.abs(v)}`);
    const _div = (r) => (r < 0 ? `(x + ${-r})` : `(x - ${r})`);   // divisor / factor for root r
    const _root = () => rc(rng, [-2, -1, 1, 2]);

    if (diff === 'Easy' && op === 'degree') {
        // Expanded quadratic or cubic with small coefficients: read off one feature.
        const n = rc(rng, [2, 3]);
        const cs = [ri(rng, 1, 3)];
        for (let i = 0; i < n; i++) cs.push(ri(rng, -5, 5));
        const pTxt = _polyOf(cs);
        const ask = rc(rng, ['degree', 'leading coefficient', 'constant term']);
        const ans = ask === 'degree' ? n : ask === 'leading coefficient' ? cs[0] : cs[cs.length - 1];
        const clue = rc(rng, {
            'degree': [
                `For $P(x) = ${pTxt}$, state the {{concept:degree}} of the polynomial.`,
                `Write down the {{concept:degree}} of $P(x) = ${pTxt}$.`,
            ],
            'leading coefficient': [
                `For $P(x) = ${pTxt}$, state the {{concept:leading coefficient}}.`,
                `Write down the {{concept:leading coefficient}} of $P(x) = ${pTxt}$.`,
            ],
            'constant term': [
                `For $P(x) = ${pTxt}$, state the {{concept:constant term}}.`,
                `Write down the {{concept:constant term}} of $P(x) = ${pTxt}$.`,
            ],
        }[ask]);
        const worked = ask === 'degree' ? `The highest power of $x$ is $x^{${n}}$, so the degree is $${n}$.`
            : ask === 'leading coefficient' ? `The coefficient of $x^{${n}}$ is $${cs[0]}$.`
            : `The term with no $x$ is $${cs[cs.length - 1]}$.`;
        return { clue, answer: String(ans), answerDisplay: `$${ans}$`, noWorking: true, worked };
    }

    if (diff === 'Hard' && op === 'degree') {
        const kind = rc(rng, ['lc', 'const', 'pq-deg', 'pq-lc']);
        if (kind === 'lc' || kind === 'const') {
            // Expand (mx + n)(px² + q): the leading coefficient is m·p, the constant term n·q.
            const m = _nz(-3, 3), p = _nz(-3, 3), n = _nz(-6, 6), q = _nz(-6, 6);
            const lin = _polyOf([m, n]), quad = _polyOf([p, 0, q]);
            const isLc = kind === 'lc';
            const ans = isLc ? m * p : n * q;
            const clue = isLc
                ? rc(rng, [
                    `Expand $(${lin})(${quad})$. State the {{concept:leading coefficient}} of the expanded polynomial.`,
                    `When $(${lin})(${quad})$ is expanded, what is the {{concept:leading coefficient}}?`,
                ])
                : rc(rng, [
                    `Expand $(${lin})(${quad})$. State the {{concept:constant term}} of the expanded polynomial.`,
                    `When $(${lin})(${quad})$ is expanded, what is the {{concept:constant term}}?`,
                ]);
            const worked = isLc ? `Leading coefficient $= ${m} \\times ${p} = ${ans}$.`
                : `Constant term $= ${n} \\times ${q} = ${ans}$.`;
            return { clue, answer: String(ans), answerDisplay: `$${ans}$`, worked };
        }
        // Two given polynomials: deg(PQ) = deg P + deg Q, lc(PQ) = lc(P) × lc(Q).
        const isDeg = kind === 'pq-deg';
        const dp = rc(rng, [2, 3]), dq = rc(rng, [1, 2]);
        const Pc = [_nz(-3, 3), ...Array.from({ length: dp }, () => ri(rng, -5, 5))];
        const Qc = [_nz(-3, 3), ...Array.from({ length: dq }, () => ri(rng, -5, 5))];
        const pTxt = _polyOf(Pc), qTxt = _polyOf(Qc);
        const ans = isDeg ? dp + dq : Pc[0] * Qc[0];
        const clue = isDeg
            ? rc(rng, [
                `Let $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$. State the {{concept:degree}} of $P(x)Q(x)$.`,
                `Given $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$, find the {{concept:degree}} of the product $P(x)Q(x)$.`,
            ])
            : rc(rng, [
                `Let $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$. State the {{concept:leading coefficient}} of $P(x)Q(x)$.`,
                `Given $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$, find the {{concept:leading coefficient}} of $P(x)Q(x)$ without expanding.`,
            ]);
        const worked = isDeg ? `$\\deg(PQ) = \\deg P + \\deg Q = ${dp} + ${dq} = ${ans}$.`
            : `Leading coefficient $= ${Pc[0]} \\times ${Qc[0]} = ${ans}$.`;
        return { clue, answer: String(ans), answerDisplay: `$${ans}$`, worked };
    }

    if (diff === 'Easy' && op === 'remainder') {
        // Monic quadratic divided by (x ∓ a) with a small: one substitution.
        const a = _root();
        const cs = [1, ri(rng, -5, 5), ri(rng, -6, 6)];
        const pTxt = _polyOf(cs);
        const rem = _at(cs, a);
        const clue = rc(rng, [
            `Find the remainder when $P(x) = ${pTxt}$ is divided by $${_div(a)}$.`,
            `Use the remainder theorem to find the remainder when $P(x) = ${pTxt}$ is divided by $${_div(a)}$.`,
            `When $P(x) = ${pTxt}$ is divided by $${_div(a)}$, what is the remainder?`,
            `Find the remainder when $P(x) = ${pTxt}$ is divided by $${_div(a)}$, using the remainder theorem.`,
        ]);
        return { clue, answer: String(rem), answerDisplay: `$${rem}$`,
            worked: `Remainder $= P(${a}) = ${rem}$.` };
    }

    if (diff === 'Hard' && op === 'remainder') {
        if (rng() < 0.5) {
            // Unknown coefficient k of x; the remainder is given, so solve for k.
            const a = _root();
            const b = _nz(-6, 6), d = _nz(-6, 6), K = _nz(-5, 5);
            const Z = a ** 3 + b * a * a + d;      // P(a) without the kx term
            const R = Z + K * a;
            const pk = `x^3 ${_sg(b)} ${_co(b)}x^2 + kx ${_sg(d)} ${Math.abs(d)}`;
            const clue = rc(rng, [
                `The remainder when $P(x) = ${pk}$ is divided by $${_div(a)}$ is $${R}$. Find the value of $k$.`,
                `When $P(x) = ${pk}$ is divided by $${_div(a)}$, the remainder is $${R}$. Find $k$.`,
                `Given that $P(x) = ${pk}$ leaves a remainder of $${R}$ when divided by $${_div(a)}$, find the value of $k$.`,
            ]);
            return { clue, answer: String(K), answerDisplay: `$${K}$`,
                worked: `$${a}k = ${R} - (${Z}) = ${R - Z}$, so $k = ${K}$.` };
        }
        // Divide by (2x - e): P(x) = (2x - e)Q(x) + R, so the remainder is P(e/2) = R.
        const e = rc(rng, [1, -1]);
        const q2 = _nz(-3, 3), q1 = ri(rng, -4, 4), q0 = ri(rng, -4, 4), R = _nz(-5, 5);
        const cs = [2 * q2, 2 * q1 - e * q2, 2 * q0 - e * q1, R - e * q0];
        const div = `(2x ${_sg(-e)} 1)`;
        const pTxt = _polyOf(cs);
        const clue = rc(rng, [
            `Find the remainder when $P(x) = ${pTxt}$ is divided by $${div}$.`,
            `Use the remainder theorem to find the remainder when $P(x) = ${pTxt}$ is divided by $${div}$.`,
        ]);
        return { clue, answer: String(R), answerDisplay: `$${R}$`,
            worked: `Remainder $= P\\left(\\tfrac{${e}}{2}\\right) = ${R}$.` };
    }

    if (diff === 'Easy' && op === 'factor-theorem') {
        // Monic quadratic: test (x - a) with a small; Yes/No from P(a) = 0.
        const a = _root();
        const b = ri(rng, -4, 4);
        const makeFactor = rng() < 0.5;
        let c = ri(rng, -5, 5);
        if (makeFactor) c = -(a * a + b * a);
        else if (a * a + b * a + c === 0) c += 1;
        const pTxt = _polyOf([1, b, c]);
        const Pa = _at([1, b, c], a);
        const clue = rc(rng, [
            `Test whether $${_div(a)}$ is a factor of $P(x) = ${pTxt}$. Answer yes or no.`,
            `Is $${_div(a)}$ a factor of $P(x) = ${pTxt}$? Answer yes or no.`,
            `Substitute to decide whether $${_div(a)}$ is a factor of $P(x) = ${pTxt}$. Answer yes or no.`,
            `Does $${_div(a)}$ divide $P(x) = ${pTxt}$ exactly? Answer yes or no.`,
        ]);
        const isFactor = Pa === 0;
        return { clue, answer: isFactor ? 'Yes' : 'No', answerDisplay: isFactor ? 'Yes' : 'No',
            worked: isFactor ? `$P(${a}) = 0$, so $${_div(a)}$ is a factor.`
                : `$P(${a}) = ${Pa} \\ne 0$, so $${_div(a)}$ is not a factor.` };
    }

    if (diff === 'Hard' && op === 'factor-theorem') {
        if (rng() < 0.5) {
            // Find k so that (x - a) is a factor: P(a) = Z + k = 0.
            const a = _root();
            const b = _nz(-4, 4), c = _nz(-4, 4);
            const Z = a ** 3 + b * a * a + c * a;
            const K = -Z;
            const pk = `x^3 ${_sg(b)} ${_co(b)}x^2 ${_sg(c)} ${_co(c)}x + k`;
            const clue = rc(rng, [
                `Find the value of $k$ so that $${_div(a)}$ is a factor of $P(x) = ${pk}$.`,
                `For $${_div(a)}$ to be a factor of $P(x) = ${pk}$, find $k$.`,
                `Given that $${_div(a)}$ is a factor of $P(x) = ${pk}$, find the value of $k$.`,
            ]);
            return { clue, answer: String(K), answerDisplay: `$${K}$`,
                worked: `$P(${a}) = ${Z} + k = 0$, so $k = ${K}$.` };
        }
        // Cubic with three distinct non-zero integer roots: find every linear factor.
        const roots = [];
        while (roots.length < 3) { const r = _nz(-3, 3); if (!roots.includes(r)) roots.push(r); }
        roots.sort((x, y) => x - y);
        const [r1, r2, r3] = roots;
        const pTxt = _polyOf([1, -(r1 + r2 + r3), r1 * r2 + r1 * r3 + r2 * r3, -(r1 * r2 * r3)]);
        const ans = roots.map(r => _div(r)).join('');
        const clue = rc(rng, [
            `Find all the linear factors of $P(x) = ${pTxt}$.`,
            `Use the factor theorem to factorise $P(x) = ${pTxt}$ completely.`,
            `Factorise $P(x) = ${pTxt}$ fully into linear factors.`,
        ]);
        return { clue, answer: ans, answerDisplay: `$${ans}$`,
            worked: `$P(${r1}) = ${_atRoot(r1, [1, -(r1 + r2 + r3), r1 * r2 + r1 * r3 + r2 * r3, -(r1 * r2 * r3)])} = 0$. Also $P(${r2}) = P(${r3}) = 0$, so $P(x) = ${ans}$.` };
    }

    // P(x) = ax³ + bx² + cx + d
    const a = ri(rng, 1, 4), b = ri(rng, -4, 4), c = ri(rng, -5, 5), d = ri(rng, -6, 6);
    const poly = _poly(a, b, c, d);
    const P = (x) => a * x ** 3 + b * x ** 2 + c * x + d;

    if (op === 'degree') {
        const ask = rc(rng, ['degree', 'leading coefficient', 'constant term']);
        const ans = ask === 'degree' ? 3 : ask === 'leading coefficient' ? a : d;
        return { clue: `For the polynomial $P(x) = ${poly}$, state the {{concept:${ask}}}.`,
            answer: String(ans), answerDisplay: `$${ans}$`,
            worked: ask === 'degree' ? `The highest power is $x^3$, so the degree is $3$.`
                : ask === 'leading coefficient' ? `The coefficient of the highest power is $${a}$.`
                : `The constant term is $${d}$.` };
    }

    if (op === 'remainder') {
        const k = ri(rng, -3, 3) || 2;
        const rem = P(k);
        const div = k < 0 ? `(x + ${-k})` : `(x - ${k})`;
        return { clue: `Find the remainder when $P(x) = ${poly}$ is divided by $${div}$ (use the remainder theorem).`,
            answer: String(rem), answerDisplay: `$${rem}$`,
            worked: `Remainder $= P(${k}) = ${rem}$.` };
    }

    // factor-theorem: is (x-k) a factor?  (x-k) is a factor ⇔ P(k)=0
    const makeFactor = rng() < 0.5;
    let k = ri(rng, -3, 3) || 2, dd = d;
    if (makeFactor) {
        // adjust the constant so that P(k) = 0
        dd = d - P(k);
    }
    const Pk = a * k ** 3 + b * k ** 2 + c * k + dd;
    const poly2 = _poly(a, b, c, dd);
    const div = k < 0 ? `(x + ${-k})` : `(x - ${k})`;
    return { clue: `Using the factor theorem, is $${div}$ a factor of $P(x) = ${poly2}$? Answer yes or no.`,
        answer: Pk === 0 ? 'Yes' : 'No', answerDisplay: Pk === 0 ? 'Yes' : 'No',
        worked: Pk === 0
            ? `$P(${k}) = 0$, so $${div}$ is a factor.`
            : `$P(${k}) = ${Pk} \\ne 0$, so $${div}$ is not a factor.` };
}
