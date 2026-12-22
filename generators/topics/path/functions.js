// =============================================================
// generators/topics/path/functions.js
// Functions: notation, inverse and composite functions, domain and
// range, hyperbolas and circles.
// Every sub-op is Stage 5 Path content (pathway: 'path' in SUB_OPS).
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3f).
// =============================================================

import { polyStr, rc, ri } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';

// ---- Functions: notation, domain/range, circles, hyperbolas ----
// ---- Inverse & composite functions (MA5-FNC-P-01), linear f and g ----
// Easy: the inverse of one step, x + b or a·x (f⁻¹ undoes it). Medium: the inverse f⁻¹(x) of
// f(x) = ax + b, or f(g(k)) for a number k (two substitutions). Hard: f(g(x)) as a linear
// expression, or solve f(g(x)) = k for x.
function _genInverseComposite(rng, diff) {
    const sg = (k) => (k < 0 ? `- ${-k}` : `+ ${k}`);
    const nz = (lo, hi) => { let v = 0; while (v === 0) v = ri(rng, lo, hi); return v; };
    const lin = (a, b) => polyStr([[a, 'x'], [b, '']]);
    if (diff === 'Easy') {
        const shift = rng() < 0.5, b = nz(-9, 9), a = ri(rng, 2, 9);
        const F = shift ? `x ${sg(b)}` : `${a}x`;
        return { clue: rc(rng, [
            `If $f(x) = ${F}$, find $f^{-1}(x)$.`,
            `Find $f^{-1}(x)$ when $f(x) = ${F}$.`,
            `Write down $f^{-1}(x)$ for $f(x) = ${F}$.`,
            `Let $f(x) = ${F}$. Find the inverse function $f^{-1}(x)$.`,
            `The function $f(x) = ${F}$ has an inverse $f^{-1}$. Find $f^{-1}(x)$.`,
            `Find the inverse of $f(x) = ${F}$.`,
        ]),
            answer: shift ? `x ${sg(-b)}` : `x/${a}`,
            answerDisplay: shift ? `$f^{-1}(x) = x ${sg(-b)}$` : `$f^{-1}(x) = \\dfrac{x}{${a}}$`,
            worked: shift ? `Let $y = x ${sg(b)}$, so $x = y ${sg(-b)}$, giving $f^{-1}(x) = x ${sg(-b)}$`
                          : `Let $y = ${a}x$, so $x = \\dfrac{y}{${a}}$, giving $f^{-1}(x) = \\dfrac{x}{${a}}$` };
    }
    if (diff === 'Medium' && rng() < 0.5) {
        const a = ri(rng, 1, 4), b = nz(-5, 5), c = ri(rng, 1, 4), d = nz(-5, 5), k = ri(rng, -3, 3);
        const F = lin(a, b), G = lin(c, d), gk = c * k + d, val = a * gk + b;
        return { clue: rc(rng, [
            `If $f(x) = ${F}$ and $g(x) = ${G}$, find $f(g(${k}))$.`,
            `Given $f(x) = ${F}$ and $g(x) = ${G}$, evaluate $f(g(${k}))$.`,
            `Let $f(x) = ${F}$ and $g(x) = ${G}$. Find $f(g(${k}))$.`,
        ]),
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$g(${k}) = ${gk}$, so $f(${gk}) = ${a}\\times(${gk}) ${sg(b)} = ${val}$` };
    }
    if (diff === 'Medium') {
        const a = rc(rng, [2, 3, 4, 5, 6]), b = nz(-9, 9), F = lin(a, b);
        return { clue: rc(rng, [
            `If $f(x) = ${F}$, find the inverse function $f^{-1}(x)$.`,
            `Find $f^{-1}(x)$ when $f(x) = ${F}$.`,
            `Write down $f^{-1}(x)$ for $f(x) = ${F}$.`,
            `The function $f(x) = ${F}$ has an inverse $f^{-1}$. Find $f^{-1}(x)$.`,
        ]),
            answer: `(x ${sg(-b)})/${a}`, answerDisplay: `$f^{-1}(x) = \\dfrac{x ${sg(-b)}}{${a}}$`,
            worked: `Let $y = ${F}$. Swap to $x = ${a}y ${sg(b)}$, so $y = \\dfrac{x ${sg(-b)}}{${a}}$` };
    }
    const a = ri(rng, 1, 4), b = nz(-6, 6), c = ri(rng, 1, 4), d = nz(-6, 6);
    const F = lin(a, b), G = lin(c, d), K = a * d + b;
    if (rng() < 0.5) {
        const ans = polyStr([[a * c, 'x'], [K, '']]);
        return { clue: rc(rng, [
            `If $f(x) = ${F}$ and $g(x) = ${G}$, find $f(g(x))$ in simplest form.`,
            `Given $f(x) = ${F}$ and $g(x) = ${G}$, write $f(g(x))$ as a linear expression.`,
            `Simplify $f(g(x))$ when $f(x) = ${F}$ and $g(x) = ${G}$.`,
        ]),
            answer: ans, answerDisplay: `$${ans}$`,
            worked: `$f(g(x)) = ${a}(${G}) ${sg(b)} = ${ans}$` };
    }
    // solve f(g(x)) = k for an integer x
    const x0 = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), kk = a * (c * x0 + d) + b;
    return { clue: rc(rng, [
        `If $f(x) = ${F}$ and $g(x) = ${G}$, solve $f(g(x)) = ${kk}$.`,
        `Given $f(x) = ${F}$ and $g(x) = ${G}$, find $x$ if $f(g(x)) = ${kk}$.`,
    ]),
        answer: String(x0), answerDisplay: `$x = ${x0}$`,
        // A zero constant is left out ("8x = -16", not "8x + 0 = -16").
        worked: `$${a * c}x${K === 0 ? '' : ` ${sg(K)}`} = ${kk}$, so ${a * c === 1 || K === 0 ? '' : `$${a * c}x = ${kk - K}$, so `}$x = ${x0}$` };
}

export function genFunctions(rng, diff, allowedOps) {
    const OPS = ['evaluate', 'inverse-composite', 'domain-range', 'circle', 'hyperbola'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);
    // A zero shift is no term at all: "x", never "x + 0".
    const sgn = (k) => k === 0 ? '' : k < 0 ? `- ${-k}` : `+ ${k}`;
    if (op === 'inverse-composite') return _genInverseComposite(rng, diff);

    if (op === 'evaluate' && diff === 'Easy') {
        // one direct step: substitute into a linear rule
        const a = ri(rng, 1, 4), b = rc(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]), k = ri(rng, -3, 3);
        const val = a * k + b, L = polyStr([[a, 'x'], [b, '']]);
        return { clue: rc(rng, [`If $f(x) = ${L}$, evaluate $f(${k})$.`, `Given $f(x) = ${L}$, find $f(${k})$.`,
                `Let $f(x) = ${L}$. Evaluate $f(${k})$.`, `Find $f(${k})$ when $f(x) = ${L}$.`]),
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$f(${k}) = ${a}(${k}) ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${val}$.` };
    }
    if (op === 'evaluate' && diff === 'Hard') {
        // composition f(g(k)) with g(x) = x²: square k, then substitute the result into a
        // quadratic f (a different skill from evaluating one quadratic at k)
        const a = rc(rng, [1, 2]), b = ri(rng, -3, 3), c = ri(rng, -3, 3), k = rc(rng, [-3, -2, -1, 1, 2, 3]);
        const Lf = polyStr([[a, 'x^2'], [b, 'x'], [c, '']]), G = k * k;
        const val = a * G * G + b * G + c;
        return { clue: rc(rng, [`If $f(x) = ${Lf}$ and $g(x) = x^2$, evaluate $f(g(${k}))$.`, `Given $f(x) = ${Lf}$ and $g(x) = x^2$, find $f(g(${k}))$.`]),
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$g(${k}) = ${G}$, so $f(${G}) = ${a}(${G})^2${b === 0 ? '' : ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}(${G})`}${c === 0 ? '' : ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}`} = ${val}$.` };
    }
    if (op === 'evaluate') {
        const a = ri(rng, 1, 3), b = ri(rng, -4, 4), c = ri(rng, -5, 5);
        const k = ri(rng, -3, 3);
        const val = a * k * k + b * k + c;
        return { clue: `If $f(x) = ${polyStr([[a, 'x^2'], [b, 'x'], [c, '']])}$, evaluate $f(${k})$.`,
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$f(${k}) = ${polyStr([[a, `(${k})^2`], [b, `(${k})`], [c, '']])} = ${val}$.` };
    }

    if (op === 'domain-range' && diff === 'Easy') {
        // one direct step: the denominator cannot be zero. h = ±1..15 (30 values) x eight
        // wordings = 240 questions. (Range and root forms would clash with the Hard shapes.)
        const h = ri(rng, 1, 15) * (rng() < 0.5 ? -1 : 1);
        return { clue: rc(rng, [`State the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `What is the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$?`,
                `Find the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `Write the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`,
                `Give the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `State the set of allowed $x$-values for $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`,
                `Determine the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `Identify the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`]),
            answer: `x≠${h}`, answerDisplay: `$x \\ne ${h}$`,
            worked: `The denominator is zero at $x = ${h}$, so $x \\ne ${h}$.` };
    }
    if (op === 'domain-range' && diff === 'Hard') {
        // an extra step: a vertical shift changes the range, or a root or a root in a
        // denominator restricts the domain
        const h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), k = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), A = ri(rng, 1, 4);
        const sel = ri(rng, 0, 3);
        if (sel === 0) return { clue: `State the {{concept:range}} of $f(x) = \\dfrac{${A}}{x ${sgn(-h)}} ${sgn(k)}$.`,
            answer: `y≠${k}`, answerDisplay: `$y \\ne ${k}$`,
            worked: `The horizontal asymptote is $y = ${k}$ and the graph never reaches it, so $y \\ne ${k}$.` };
        if (sel === 1) return { clue: `State the {{concept:range}} of $f(x) = \\sqrt{x ${sgn(-h)}} ${sgn(k)}$.`,
            answer: `y≥${k}`, answerDisplay: `$y \\ge ${k}$`,
            worked: `The root is never negative, so the least value is $${k}$ (at $x = ${h}$): $y \\ge ${k}$.` };
        if (sel === 2) return { clue: `State the {{concept:domain}} of $f(x) = \\sqrt{x ${sgn(-h)}}$.`,
            answer: `x≥${h}`, answerDisplay: `$x \\ge ${h}$`,
            worked: `The expression under the root must be non-negative: $x ${sgn(-h)} \\ge 0$, so $x \\ge ${h}$.` };
        return { clue: `State the {{concept:domain}} of $f(x) = \\dfrac{1}{\\sqrt{x ${sgn(-h)}}}$.`,
            answer: `x>${h}`, answerDisplay: `$x > ${h}$`,
            worked: `The root is in the denominator, so it must be positive: $x ${sgn(-h)} > 0$, so $x > ${h}$.` };
    }
    if (op === 'domain-range') {
        const a = ri(rng, 2, 6);
        if (rng() < 0.5) {
            // y = √(a² − x²): domain −a ≤ x ≤ a, range 0 ≤ y ≤ a
            const wantRange = rng() < 0.5;
            const lead = wantRange
                ? rc(rng, ['State the {{concept:range}} of', 'What is the {{concept:range}} of', 'Find the {{concept:range}} of'])
                : rc(rng, ['State the {{concept:domain}} of', 'What is the {{concept:domain}} of', 'Find the {{concept:domain}} of']);
            return { clue: `${lead} $f(x) = \\sqrt{${a * a} - x^2}$${lead.startsWith('What') ? '?' : '.'}`,
                answer: wantRange ? `0<=y<=${a}` : `-${a}<=x<=${a}`,
                answerDisplay: wantRange ? `$0 \\le y \\le ${a}$` : `$-${a} \\le x \\le ${a}$`,
                worked: wantRange ? `The semicircle reaches from $0$ up to $${a}$.` : `Need $${a * a} - x^2 \\ge 0 \\Rightarrow -${a} \\le x \\le ${a}$.`,
            };   // no graph: its r = a label gives the domain and range away
        }
        // y = 1/(x² − m²): two excluded values, x ≠ ±m. Easy has one (x ≠ h), so this is a step
        // up: the denominator must be factorised, (x − m)(x + m), before its zeros can be read.
        const m = ri(rng, 1, 5), sq = m * m;
        const fx = `f(x) = \\dfrac{1}{x^2 - ${sq}}`;
        return { clue: rc(rng, [`State the {{concept:domain}} of $${fx}$.`, `What is the {{concept:domain}} of $${fx}$?`,
                `Find the {{concept:domain}} of $${fx}$.`, `Write the {{concept:domain}} of $${fx}$.`,
                `Give the {{concept:domain}} of $${fx}$.`, `Determine the {{concept:domain}} of $${fx}$.`,
                `State the set of allowed $x$-values for $${fx}$.`, `Identify the {{concept:domain}} of $${fx}$.`]),
            answer: `x≠-${m}, x≠${m}`, answerDisplay: `$x \\ne -${m}$ and $x \\ne ${m}$`,
            worked: `The denominator factorises: $x^2 - ${sq} = (x - ${m})(x + ${m})$, which is zero at $x = \\pm ${m}$, so $x \\ne -${m}$ and $x \\ne ${m}$.`,
        };   // no graph: the two zeros of the denominator are the answer
    }

    if (op === 'circle' && diff === 'Easy') {
        // one direct step: read the centre, or take the root of r², from (x−h)²+(y−k)²=r²
        const h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), k = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), r = ri(rng, 2, 6);
        const eq = `(x ${sgn(-h)})^2 + (y ${sgn(-k)})^2 = ${r * r}`;
        if (rng() < 0.5) {
            return { clue: rc(rng, [`State the {{concept:centre}} of the circle $${eq}$.`, `Write down the centre of the circle $${eq}$.`]),
                answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
                worked: `The equation is $(x - h)^2 + (y - k)^2 = r^2$, so the centre is $(${h}, ${k})$.` };
        }
        return { clue: rc(rng, [`Find the {{concept:radius}} of the circle $${eq}$.`, `What is the radius of the circle $${eq}$?`]),
            answer: String(r), answerDisplay: `$${r}$`,
            worked: `$r^2 = ${r * r}$, so $r = \\sqrt{${r * r}} = ${r}$.` };
    }
    if (op === 'circle' && diff === 'Hard') {
        // an extra step: the constant F from centre and radius, or r² from a point on the circle
        const h = ri(rng, -4, 4), k = ri(rng, -4, 4);
        if (rng() < 0.5) {
            const r = ri(rng, 2, 6), F = h * h + k * k - r * r;
            return { clue: rc(rng, [`A circle has centre $(${h}, ${k})$ and radius $${r}$. Its equation is $x^2 + y^2 + Dx + Ey + F = 0$. Find $F$.`,
                    `The circle with centre $(${h}, ${k})$ and radius $${r}$ is written as $x^2 + y^2 + Dx + Ey + F = 0$. Find the value of $F$.`]),
                answer: String(F), answerDisplay: `$${F}$`,
                worked: `$F = h^2 + k^2 - r^2 = (${h})^2 + (${k})^2 - ${r * r} = ${F}$.` };
        }
        const dx = rc(rng, [-3, -2, -1, 1, 2, 3]), dy = ri(rng, -3, 3);
        const px = h + dx, py = k + dy, R2 = dx * dx + dy * dy;
        return { clue: rc(rng, [`A circle has centre $(${h}, ${k})$ and passes through $(${px}, ${py})$. Find $r^2$.`,
                `The circle with centre $(${h}, ${k})$ passes through the point $(${px}, ${py})$. What is the value of $r^2$?`]),
            answer: String(R2), answerDisplay: `$${R2}$`,
            // A zero difference is left out of the working ("(1 - (1))^2" and "+ 0" are not written).
            worked: `$r^2 = ${[[px, h, dx], [py, k, dy]].filter(([, , d]) => d !== 0).map(([p0, c0]) => `(${p0}${c0 === 0 ? '' : ` - (${c0})`})^2`).join(' + ')} = ${[dx * dx, dy * dy].filter(v => v !== 0).join(' + ')} = ${R2}$.` };
    }
    if (op === 'circle') {
        // (x−h)² + (y−k)² = r² ⇒ x²+y²+Dx+Ey+F=0
        const h = ri(rng, -4, 4), k = ri(rng, -4, 4), r = ri(rng, 2, 6);
        const D = -2 * h, E = -2 * k, F = h * h + k * k - r * r;
        const eqn = `${polyStr([[1, 'x^2'], [1, 'y^2'], [D, 'x'], [E, 'y'], [F, '']])} = 0`;
        // No diagram: the graph would show the centre and radius the question asks the student to find.
        // The clue asks for completing the square, so the working does it: each
        // (x² + Dx) becomes (x - h)² - h², and the constant moves across to r².
        // A zero centre coordinate is left out ("x^2", not "(x - 0)^2").
        const sqX = h === 0 ? 'x^2' : `(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2`;
        const sqY = k === 0 ? 'y^2' : `(y ${k < 0 ? '+' : '-'} ${Math.abs(k)})^2`;
        const sq = `${sqX} + ${sqY} = ${r * r}`;
        if (rng() < 0.5) {
            return { clue: `Find the {{concept:centre}} of the circle $${eqn}$ (complete the square).`,
                answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
                worked: `Complete the square: $${sq}$, so the centre is $(${h}, ${k})$.` };
        }
        return { clue: `Find the {{concept:radius}} of the circle $${eqn}$ (complete the square).`,
            answer: String(r), answerDisplay: `$${r}$`,
            worked: `Complete the square: $${sq}$, so $r = \\sqrt{${r * r}} = ${r}$.` };
    }

    if (op === 'hyperbola' && diff === 'Easy') {
        // one direct step: the vertical asymptote is where the denominator is zero
        const a = ri(rng, 1, 4), h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
        return { clue: rc(rng, [`State the {{concept:vertical asymptote}} of $y = \\dfrac{${a}}{x ${sgn(-h)}}$.`,
                `What is the equation of the vertical asymptote of $y = \\dfrac{${a}}{x ${sgn(-h)}}$?`,
                `Find the {{concept:vertical asymptote}} of $y = \\dfrac{${a}}{x ${sgn(-h)}}$.`]),
            answer: `x=${h}`, answerDisplay: `$x = ${h}$`,
            worked: `The denominator is zero at $x = ${h}$, so the vertical asymptote is $x = ${h}$.` };
    }
    if (op === 'hyperbola' && diff === 'Hard') {
        // reverse: a point on the curve fixes the unknown a (substitute, then solve)
        const d = rc(rng, [-3, -2, -1, 1, 2, 3]), q = ri(rng, 1, 4);
        const h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), k = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
        const a = d * q, x0 = h + d, y0 = q + k;
        const body = `\\dfrac{a}{x ${sgn(-h)}} ${sgn(k)}`, pt = `(${x0}, ${y0})`;
        return { clue: rc(rng, [`The curve $y = ${body}$ passes through $${pt}$. Find $a$.`,
                `Find $a$ if $y = ${body}$ passes through $${pt}$.`,
                `The point $${pt}$ lies on $y = ${body}$. Find the value of $a$.`,
                `Given that $y = ${body}$ passes through $${pt}$, find $a$.`]),
            answer: String(a), answerDisplay: `$a = ${a}$`,
            worked: `Substitute $(${x0}, ${y0})$: $${y0} ${sgn(-k)} = \\dfrac{a}{${d}}$, so $a = ${q} \\times (${d}) = ${a}$.` };
    }
    // hyperbola y = a/(x − h) + k: asymptotes x = h, y = k
    const a = ri(rng, 1, 6), h = ri(rng, -4, 4), k = ri(rng, -4, 4);
    const wantV = rng() < 0.5;
    // A zero shift is left out ("y = 6/(x - 2)", not "+ 0"), and so is a zero h ("1/x").
    const denom = h === 0 ? 'x' : `x ${sgn(-h)}`;
    const body = `\\dfrac{${a}}{${denom}}${k === 0 ? '' : ` ${sgn(k)}`}`;
    return { clue: `State the {{concept:${wantV ? 'vertical' : 'horizontal'} asymptote}} of $y = ${body}$.`,
        answer: wantV ? `x=${h}` : `y=${k}`,
        answerDisplay: wantV ? `$x = ${h}$` : `$y = ${k}$`,
        worked: wantV ? `Vertical asymptote where the denominator is zero: $x = ${h}$.` : `Horizontal asymptote at the vertical shift: $y = ${k}$.`,
    };   // no graph: its labelled asymptotes are the answer
}
