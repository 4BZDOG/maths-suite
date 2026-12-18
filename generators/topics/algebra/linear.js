// =============================================================
// generators/topics/algebra/linear.js
// Linear Relationships: gradient, intercepts, line equations, parallel
// and perpendicular lines.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3e).
// =============================================================

import { eqChain, gcd, lcm, par, rc, ri, simplify } from '../../genUtils.js';
import { _linEqStr } from '../../shared/algebra.js';
import { _surd, _surdStr } from '../../shared/surds.js';
import { RETRY, retry } from '../../shared/retry.js';
import { pickOp } from '../../shared/opPicker.js';

// ---- Linear relationships: line-equation formatting helpers ----
// Signed rational n/d as LaTeX, e.g. (-3, 4) → "-\frac{3}{4}".
function _ltxFrac(n, d) {
    const s = simplify(n, d);
    const sg = (s.n < 0) !== (s.d < 0) ? '-' : '';
    const an = Math.abs(s.n), ad = Math.abs(s.d);
    return ad === 1 ? `${sg}${an}` : `${sg}\\frac{${an}}{${ad}}`;
}

// y = (mn/md)x + (cn/cd) as LaTeX (constant omitted when zero).
function _lineTex(mn, md, cn, cd = 1) {
    const m = simplify(mn, md), c = simplify(cn, cd);
    const mTxt = m.d === 1 && Math.abs(m.n) === 1 ? (m.n < 0 ? '-' : '') : _ltxFrac(m.n, m.d);
    const cTxt = c.n === 0 ? '' : ` ${c.n < 0 ? '-' : '+'} ${_ltxFrac(Math.abs(c.n), c.d)}`;
    return `y = ${mTxt}x${cTxt}`;
}

// Plain-text answer key form with an integer intercept: y=(-3/4)x+2, y=2x-5.
function _linePlain(mn, md, c) {
    const m = simplify(mn, md);
    const mTxt = m.d === 1 ? (m.n === 1 ? '' : m.n === -1 ? '-' : String(m.n)) : `(${m.n}/${m.d})`;
    return `y=${mTxt}x${c === 0 ? '' : (c > 0 ? '+' : '-') + Math.abs(c)}`;
}

// Ax + By + C = 0 with integer coefficients ("1x" / "1y" never printed).
function _generalForm(A, B, C, normalise = false) {
    if (normalise) {
        const g = gcd(gcd(Math.abs(A), Math.abs(B)), Math.abs(C)) || 1;
        A /= g; B /= g; C /= g;
        if (A < 0 || (A === 0 && B < 0)) { A = -A; B = -B; C = -C; }
    }
    const cx = (k, v) => (Math.abs(k) === 1 ? '' : String(Math.abs(k))) + v;
    const tex = `${A < 0 ? '-' : ''}${cx(A, 'x')} ${B < 0 ? '-' : '+'} ${cx(B, 'y')}${C === 0 ? '' : ` ${C < 0 ? '-' : '+'} ${Math.abs(C)}`} = 0`;
    return { A, B, C, tex, plain: tex.replace(/ /g, '') };
}

// Equation of a line, Core (MA5-LIN-C-02): horizontal y = c, vertical x = k and
// y = mx + c. Point-gradient and two-point forms are Path (equation-from-gp) and are not used.
function _genLineEquation(rng, diff) {
    if (diff === 'Easy') {
        const kind = rc(rng, ['horiz', 'vert', 'classify', 'grad']);
        const x = ri(rng, -6, 6), y = ri(rng, -6, 6);
        if (kind === 'horiz') {
            return { clue: rc(rng, [
                `Find the equation of the horizontal line through $(${x}, ${y})$.`,
                `Write the equation of the line through $(${x}, ${y})$ that is parallel to the $x$-axis.`,
            ]), answer: `y=${y}`, answerDisplay: `$y = ${y}$`,
                worked: `A horizontal line keeps the same $y$-value, so $y = ${y}$` };
        }
        if (kind === 'vert') {
            return { clue: rc(rng, [
                `Find the equation of the vertical line through $(${x}, ${y})$.`,
                `Write the equation of the line through $(${x}, ${y})$ that is parallel to the $y$-axis.`,
            ]), answer: `x=${x}`, answerDisplay: `$x = ${x}$`,
                worked: `A vertical line keeps the same $x$-value, so $x = ${x}$` };
        }
        if (kind === 'classify') {
            const horiz = rng() < 0.5;
            const k = ri(rng, -6, 6);
            const eq = horiz ? `y = ${k}` : `x = ${k}`;
            return { clue: rc(rng, [
                `Is the line $${eq}$ horizontal or vertical?`,
                `State whether $${eq}$ is a horizontal or a vertical line.`,
            ]), answer: horiz ? 'horizontal' : 'vertical', answerDisplay: horiz ? 'horizontal' : 'vertical',
                noWorking: true, worked: horiz ? '$y = c$ has no $x$ term, so the line is horizontal'
                              : '$x = k$ has no $y$ term, so the line is vertical' };
        }
        // gradient of a horizontal line (0) or a vertical line (undefined)
        if (rng() < 0.5) {
            return { clue: rc(rng, [
                `What is the gradient of the line $y = ${y}$?`,
                `Find the gradient of the horizontal line $y = ${y}$.`,
            ]), answer: '0', answerDisplay: '$m = 0$',
                noWorking: true, worked: 'A horizontal line has no rise, so $m = 0$' };
        }
        return { clue: rc(rng, [
            `What is the gradient of the line $x = ${x}$?`,
            `Find the gradient of the vertical line $x = ${x}$.`,
        ]), answer: 'undefined', answerDisplay: '$\\text{undefined}$',
            noWorking: true, worked: 'A vertical line has no run, so its gradient is not defined' };
    }

    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // write y = mx + c from a gradient (integer or fraction) and a y-intercept
            const [n, d] = rc(rng, [[1, 1], [-1, 1], [2, 1], [-2, 1], [3, 1], [-3, 1], [1, 2], [-1, 2], [3, 2], [-3, 2],
                                    [1, 3], [-1, 3], [2, 3], [-2, 3], [1, 4], [-1, 4], [3, 4], [-3, 4]]);
            const c = ri(rng, -6, 6);
            const gTxt = _ltxFrac(n, d);
            const tex = _lineTex(n, d, c);
            return { clue: rc(rng, [
                `A line has gradient $${gTxt}$ and $y$-intercept $${c}$. Write its equation in the form $y = mx + c$.`,
                `Find the equation of the line with gradient $${gTxt}$ and $y$-intercept $${c}$.`,
                `Write the equation of the straight line with gradient $${gTxt}$ that crosses the $y$-axis at $(0, ${c})$.`,
            ]), answer: _linePlain(n, d, c), answerDisplay: `$${tex}$`,
                worked: `$m = ${gTxt}$ and $c = ${c}$, so $${tex}$` };
        }
        // state m and c from y = c ± kx
        const k = rc(rng, [1, 2, 3, 4, 5, 6]);
        const c = rc(rng, [-7, -5, -4, -3, -2, -1, 2, 3, 4, 5, 6, 7]);
        const minus = rng() < 0.5;
        const m = minus ? -k : k;
        const kTxt = k === 1 ? '' : String(k);
        const eq = `y = ${c} ${minus ? '-' : '+'} ${kTxt}x`;
        const mStr = m === 1 ? '' : m === -1 ? '-' : String(m);
        return { clue: rc(rng, [
            `State the gradient and the $y$-intercept of $${eq}$.`,
            `For the line $${eq}$, write down the gradient $m$ and the $y$-intercept $c$.`,
            `Identify $m$ and $c$ in the equation $${eq}$.`,
        ]), answer: `m=${m}, c=${c}`, answerDisplay: `$m = ${m}$, $c = ${c}$`,
            worked: `Rewrite as $y = ${mStr}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}$: gradient $${m}$, $y$-intercept $${c}$` };
    }

    // Hard: from a graph (number plane, one plotted point on the y-axis) or from a description.
    const [n, d] = rc(rng, [[1, 1], [-1, 1], [2, 1], [-2, 1], [3, 1], [-3, 1], [1, 2], [-1, 2], [3, 2], [-3, 2],
                            [2, 3], [-2, 3], [1, 3], [-1, 3]]);
    const c = rc(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    const cy = c + n;
    const gTxt = _ltxFrac(n, d);
    const tex = _lineTex(n, d, c);
    const ans = _linePlain(n, d, c);
    if (rng() < 0.5) {
        return { clue: rc(rng, [
            `The diagram shows a straight line through two marked points, one of which lies on the $y$-axis. Find the equation of the line in the form $y = mx + c$.`,
            `Use the graph to find the equation of the line. Give your answer in the form $y = mx + c$.`,
            `A straight line passes through the two plotted points. Write its equation in the form $y = mx + c$.`,
        ]), answer: ans, answerDisplay: `$${tex}$`,
            worked: `$y$-intercept $c = ${c}$; rise $${n}$ over run $${d}$ gives $m = ${gTxt}$, so $${tex}$`,
            diagram: { type: 'number-plane', pts: [[0, c], [d, cy]], line: true, essential: true } };
    }
    return { clue: rc(rng, [
        `A line passes through $(0, ${c})$ and $(${d}, ${cy})$. Find its equation in the form $y = mx + c$.`,
        `Find the equation of the straight line that passes through $(0, ${c})$ and $(${d}, ${cy})$.`,
        `The line joins $(0, ${c})$ to $(${d}, ${cy})$. Write its equation as $y = mx + c$.`,
    ]), answer: ans, answerDisplay: `$${tex}$`,
        worked: `$c = ${c}$ from $(0, ${c})$; gradient $= \\frac{${cy} - (${c})}{${d} - 0} = ${gTxt}$, so $${tex}$` };
}

// Parallel / perpendicular lines (MA5-LIN-C-02). Each difficulty uses its own templates.
// Easy: parallel through a point (one step: same gradient, then c).
// Medium: perpendicular from a given gradient (negative reciprocal, then c).
// Hard: the perpendicular needs an extra step first: its gradient from two points,
// from general form ax + by + c = 0, or through the intersection of two lines.
function _genParallelPerp(rng, diff) {
    return retry(() => _genParallelPerpOnce(rng, diff), 100);
}

function _genParallelPerpOnce(rng, diff) {
    if (diff === 'Easy') {
        const x1 = ri(rng, -5, 5), y1 = ri(rng, -8, 8);
        const m = ri(rng, 1, 4) * (rng() < 0.5 ? 1 : -1);
        const c0 = ri(rng, -6, 6);
        const c = y1 - m * x1;
        const { full } = _linEqStr(m, c0);
        const { full: ansFull } = _linEqStr(m, c);
        const pt = `$(${x1}, ${y1})$`, given = `$y = ${full}$`;
        const clue = rc(rng, [
            `Find the equation of the line {{concept:parallel}} to ${given} that passes through ${pt}. Give your answer as $y = mx + c$.`,
            `A line passes through ${pt} and is {{concept:parallel}} to ${given}. Find its equation in the form $y = mx + c$.`,
            `Find the equation of the line through ${pt} that is {{concept:parallel}} to ${given}. Write it as $y = mx + c$.`,
            `Write, as $y = mx + c$, the line through ${pt} with the same gradient as ${given}.`,
        ]);
        return {
            clue,
            answer: `y=${ansFull}`, answerDisplay: `$y = ${ansFull}$`,
            worked: `Parallel ⇒ same gradient $${m}$. $c = ${y1} - (${m})(${x1}) = ${c}$, so $y = ${ansFull}$.`,
        };
    }

    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // gradient given as a fraction; perpendicular gradient is the integer p
            const p = ri(rng, 2, 4) * (rng() < 0.5 ? 1 : -1);
            const givenGrad = p < 0 ? `\\frac{1}{${-p}}` : `-\\frac{1}{${p}}`;
            const x1 = ri(rng, -5, 5), y1 = ri(rng, -8, 8);
            const c = y1 - p * x1;
            const { full: ansFull } = _linEqStr(p, c);
            const pt = `$(${x1}, ${y1})$`, g = `$${givenGrad}$`;
            const clue = rc(rng, [
                `A line has gradient ${g}. Find the equation of the line {{concept:perpendicular}} to it that passes through ${pt}, as $y = mx + c$.`,
                `Find the line {{concept:perpendicular}} to a line of gradient ${g} that passes through ${pt}. Give it as $y = mx + c$.`,
            ]);
            return {
                clue,
                answer: `y=${ansFull}`, answerDisplay: `$y = ${ansFull}$`,
                worked: `Perpendicular gradient $= ${p}$. $c = ${y1} - (${p})(${x1}) = ${c}$, so $y = ${ansFull}$.`,
            };
        }
        // given gradient is an integer m, so the perpendicular gradient is -1/m; x1 = m·k keeps c integer
        const m = ri(rng, 2, 4) * (rng() < 0.5 ? 1 : -1);
        const k = ri(rng, -3, 3) || 1, x1 = m * k, y1 = ri(rng, -8, 8);
        const c0 = ri(rng, -6, 6);
        const C = y1 + k;                       // c = y1 - (-1/m)(x1) = y1 + k
        const pn = m < 0 ? 1 : -1, pd = Math.abs(m);   // perpendicular gradient pn/pd = -1/m
        const { full } = _linEqStr(m, c0);
        const pt = `$(${x1}, ${y1})$`;
        const clue = rc(rng, [
            `Find the equation of the line {{concept:perpendicular}} to $y = ${full}$ that passes through ${pt}. Give your answer as $y = mx + c$.`,
            `A line through ${pt} is {{concept:perpendicular}} to $y = ${full}$. Find its equation in the form $y = mx + c$.`,
        ]);
        return {
            clue,
            answer: `${_linePlain(pn, pd, C)}`, answerDisplay: `$${_lineTex(pn, pd, C)}$`,
            worked: `Gradient of the given line $= ${m}$, so the perpendicular gradient is $${_ltxFrac(pn, pd)}$; $c = ${y1} - (${_ltxFrac(pn, pd)})(${x1}) = ${C}$, so $${_lineTex(pn, pd, C)}$.`,
        };
    }

    // Hard
    const t = ri(rng, 0, 2);
    if (t === 0) {
        // perpendicular to the line through two points: gradient dy/dx = -1/M
        const M = rc(rng, [-3, -2, -1, 1, 2, 3]), s = rc(rng, [1, 2]);
        const dy = s, dx = -M * s;
        const x1 = ri(rng, -5, 2), y1 = ri(rng, -6, 6);
        const x2 = x1 + dx, y2 = y1 + dy;
        const x3 = ri(rng, -5, 5), y3 = ri(rng, -6, 6);
        const C = y3 - M * x3;
        const { full } = _linEqStr(M, C);
        const pts = `$(${x1}, ${y1})$ and $(${x2}, ${y2})$`, through = `$(${x3}, ${y3})$`;
        const clue = rc(rng, [
            `Find the equation of the line {{concept:perpendicular}} to the line through ${pts} that passes through ${through}. Give your answer as $y = mx + c$.`,
            `The line through ${pts} is drawn. Find the equation, as $y = mx + c$, of the line through ${through} that is {{concept:perpendicular}} to it.`,
        ]);
        return {
            clue,
            answer: `y=${full}`, answerDisplay: `$y = ${full}$`,
            worked: `Gradient of the given line $= \\frac{${y2} - (${y1})}{${x2} - (${x1})} = ${_ltxFrac(dy, dx)}$, so the perpendicular gradient is $${M}$; $c = ${y3} - (${M})(${x3}) = ${C}$, so $y = ${full}$.`,
        };
    }
    if (t === 1) {
        // perpendicular to a line in general form a x + (aM) y + c0 = 0, gradient -1/M
        const M = rc(rng, [-3, -2, -1, 1, 2, 3]), a = rc(rng, [1, 2, 3]);
        const c0 = ri(rng, -9, 9) || 4;
        const x1 = ri(rng, -5, 5), y1 = ri(rng, -8, 8);
        const C = y1 - M * x1;
        const { full } = _linEqStr(M, C);
        const g = _generalForm(a, a * M, c0);
        const pt = `$(${x1}, ${y1})$`;
        const clue = rc(rng, [
            `Find the equation of the line {{concept:perpendicular}} to $${g.tex}$ that passes through ${pt}. Give your answer as $y = mx + c$.`,
            `The line $${g.tex}$ is given. Find the equation of the line through ${pt} that is {{concept:perpendicular}} to it, as $y = mx + c$.`,
        ]);
        return {
            clue,
            answer: `y=${full}`, answerDisplay: `$y = ${full}$`,
            worked: `Gradient of $${g.tex}$ is $${_ltxFrac(-a, a * M)}$, so the perpendicular gradient is $${M}$; $c = ${y1} - (${M})(${x1}) = ${C}$, so $y = ${full}$.`,
        };
    }
    // perpendicular to y = m1 x + c1 through the intersection with y = m2 x + c2
    const m1 = rc(rng, [-2, -1, 1, 2]);
    const m2 = rc(rng, [-3, -2, -1, 1, 2, 3].filter(v => v !== m1));
    const k = ri(rng, -3, 3), X = m1 * k, Y = ri(rng, -6, 6);
    const c1 = Y - m1 * X, c2 = Y - m2 * X;
    if (Math.abs(c1) > 12 || Math.abs(c2) > 12 || c1 === 0 || c2 === 0) return RETRY;
    const C = Y + k;                          // perpendicular gradient -1/m1 through (X, Y): c = Y + X/m1
    const pn = m1 < 0 ? 1 : -1, pd = Math.abs(m1);
    const f1 = _linEqStr(m1, c1).full, f2 = _linEqStr(m2, c2).full;
    const clue = rc(rng, [
        `Line $L_1$ has equation $y = ${f1}$ and line $L_2$ has equation $y = ${f2}$. Find the equation of the line {{concept:perpendicular}} to $L_1$ that passes through the point where $L_1$ and $L_2$ intersect. Give your answer as $y = mx + c$.`,
        `The lines $y = ${f1}$ and $y = ${f2}$ meet at a point. Find the equation, as $y = mx + c$, of the line through that point that is {{concept:perpendicular}} to $y = ${f1}$.`,
    ]);
    return {
        clue,
        answer: `${_linePlain(pn, pd, C)}`, answerDisplay: `$${_lineTex(pn, pd, C)}$`,
        worked: `Equate $${f1} = ${f2}$ to get $x = ${X}$, then $y = ${Y}$; the perpendicular gradient is $${_ltxFrac(pn, pd)}$, so $c = ${Y}${k === 0 ? '' : ` ${k < 0 ? '-' : '+'} ${Math.abs(k)}`} = ${C}$, giving $${_lineTex(pn, pd, C)}$.`,
    };
}

export function genLinear(rng, diff, allowedOps) {
    return retry(() => genLinearOnce(rng, diff, allowedOps), 100);
}

function genLinearOnce(rng, diff, allowedOps) {
    const OPS = ['plot-line', 'pattern-rule', 'gradient-two-points', 'midpoint', 'intercepts',
                 'distance', 'line-equation', 'equation-from-gp', 'parallel-perp', 'general-form'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);

    if (op === 'parallel-perp') return _genParallelPerp(rng, diff);
    if (op === 'line-equation') return _genLineEquation(rng, diff);

    // ---- general form Ax + By + C = 0 (MA5-LIN-C-01) ----
    // Easy: y = mx + c → general form; Medium: intercepts / rearrange to y = mx + c;
    // Hard: fractional and negative gradients in both directions.
    if (op === 'general-form') {
        if (diff === 'Easy') {
            const m = ri(rng, 1, 5), c = ri(rng, 1, 8) * (rng() < 0.5 ? 1 : -1);
            const g = _generalForm(m, -1, c);
            const { full } = _linEqStr(m, c);
            return { clue: rc(rng, [
                    `Rewrite $y = ${full}$ in the general form $ax + by + c = 0$.`,
                    `Write $y = ${full}$ in the form $ax + by + c = 0$.`,
                    `Express $y = ${full}$ in general form, $ax + by + c = 0$.`,
                    `Change $y = ${full}$ to the form $ax + by + c = 0$, using integer coefficients.`,
                    `Write the line $y = ${full}$ in general form, $ax + by + c = 0$.`,
                    `Rearrange $y = ${full}$ into the form $ax + by + c = 0$.`,
                    `Convert $y = ${full}$ to general form.`,
                    `Write the equation $y = ${full}$ with all terms on one side, in the form $ax + by + c = 0$.`,
                ]),
                answer: g.plain, answerDisplay: `$${g.tex}$`,
                worked: `Move every term to one side: $0 = ${m}x - y ${c < 0 ? '-' : '+'} ${Math.abs(c)}$, so $${g.tex}$.` };
        }
        if (diff === 'Medium') {
            if (rng() < 0.5) {
                let xInt = ri(rng, -6, 6); if (xInt === 0) xInt = 2;
                let yInt = ri(rng, -6, 6); if (yInt === 0) yInt = 3;
                // Line through (xInt,0) & (0,yInt): yInt·x + xInt·y − xInt·yInt = 0
                let A = yInt, B = xInt, C = -xInt * yInt;
                if (A < 0) { A = -A; B = -B; C = -C; }   // keep leading coeff positive
                const bSign = B < 0 ? `- ${-B}y` : `+ ${B}y`;
                const cSign = C < 0 ? `- ${-C}` : `+ ${C}`;
                const eqn = `${A}x ${bSign} ${cSign} = 0`;
                if (rng() < 0.5) {
                    return { clue: `Find the {{concept:x-intercept}} of the line $${eqn}$.`,
                        answer: String(xInt), answerDisplay: `$(${xInt}, 0)$`,
                        worked: `Set $y = 0$: $${A}x ${cSign} = 0 \\Rightarrow x = ${xInt}$.` };
                }
                return { clue: `Find the {{concept:y-intercept}} of the line $${eqn}$.`,
                    answer: String(yInt), answerDisplay: `$(0, ${yInt})$`,
                    worked: `Set $x = 0$: $${bSign} ${cSign} = 0 \\Rightarrow y = ${yInt}$.` };
            }
            // rearrange Ax ± y + C = 0 into y = mx + c (integer gradient, often negative)
            const A = ri(rng, 1, 6), B = rng() < 0.5 ? 1 : -1;
            const C = ri(rng, 1, 9) * (rng() < 0.5 ? 1 : -1);
            const g = _generalForm(A, B, C);
            const m = -A / B, c = -C / B;
            const { full } = _linEqStr(m, c);
            return { clue: `Rewrite $${g.tex}$ in the form $y = mx + c$.`,
                answer: `y=${_linEqStr(m, c).mStr}${_linEqStr(m, c).cStr.replace(/ /g, '')}`, answerDisplay: `$y = ${full}$`,
                worked: `Make $y$ the subject: $y = ${full}$.` };
        }
        // Hard
        if (rng() < 0.5) {
            // y = (p/q)x + c  (possibly fractional c) → integer general form
            let p = ri(rng, 1, 5) * (rng() < 0.5 ? 1 : -1), q = ri(rng, 2, 5);
            if (gcd(Math.abs(p), q) !== 1) p = p > 0 ? 1 : -1;
            const fracC = rng() < 0.4;
            const cd = fracC ? rc(rng, [2, 3, 4]) : 1;
            const cn = fracC ? rc(rng, [1, 3, 5].filter(v => v % cd !== 0)) * (rng() < 0.5 ? 1 : -1) : ri(rng, 1, 6) * (rng() < 0.5 ? 1 : -1);
            const L = lcm(q, cd);
            const g = _generalForm(p * L / q, -L, cn * L / cd, true);
            const tex = _lineTex(p, q, cn, cd);
            return { clue: `Rewrite $${tex}$ in the general form $ax + by + c = 0$, where $a$, $b$ and $c$ are integers and $a$ is positive.`,
                answer: g.plain, answerDisplay: `$${g.tex}$`,
                worked: `Multiply both sides by $${L}$ to clear the fractions, then collect all terms on one side: $${g.tex}$.` };
        }
        // general form with a fractional gradient → y = mx + c
        let p = ri(rng, 1, 7) * (rng() < 0.5 ? 1 : -1), q = ri(rng, 2, 5);
        if (gcd(Math.abs(p), q) !== 1) p = p > 0 ? 1 : -1;
        const c = ri(rng, 1, 6) * (rng() < 0.5 ? 1 : -1);
        const g = _generalForm(p, -q, q * c, true);       // p·x − q·y + q·c = 0
        return { clue: `Rewrite $${g.tex}$ in the form $y = mx + c$.`,
            answer: _linePlain(p, q, c), answerDisplay: `$${_lineTex(p, q, c)}$`,
            worked: `Make $y$ the subject: $${q}y = ${p}x ${c < 0 ? '-' : '+'} ${q * Math.abs(c)}$, so $${_lineTex(p, q, c)}$.` };
    }

    // ---- number-pattern rule  T = an + b  (MA4-LIN-C-01) ----
    if (op === 'pattern-rule') {
        const a = ri(rng, 2, diff === 'Easy' ? 4 : 6);            // common difference
        const b = diff === 'Easy' ? ri(rng, 0, 4) : ri(rng, -3, 6); // first-term offset
        const term = (n) => a * n + b;
        const fmtRule = (a === 1 ? 'n' : `${a}n`) + (b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${-b}`);
        const seq = [1, 2, 3, 4].map(term);
        // Easy: matchstick/toothpick context. Joined shapes share one side each time, so each new
        // shape adds (sides − 1) matchsticks and the first shape uses all its sides: T = (sides − 1)n + 1.
        // (Squares: 4, 7, 10, so T = 3n + 1.) The rule is fixed by the shape, not drawn at random.
        if (diff === 'Easy' && rng() < 0.5) {
            const [shape, sides] = rc(rng, [['squares', 4], ['triangles', 3], ['pentagons', 5], ['hexagons', 6], ['octagons', 8]]);
            const ma = sides - 1, mb = 1;
            const mTerm = (n) => ma * n + mb;
            const mRule = `${ma === 1 ? '' : ma}n + 1`;
            return {
                clue: rc(rng, [
                    `Joined ${shape} are made from matchsticks, each new shape sharing one side with the last. 1 shape uses $${mTerm(1)}$, 2 use $${mTerm(2)}$, 3 use $${mTerm(3)}$. Write a rule for the number of matchsticks $T$ for $n$ shapes.`,
                    `A row of ${shape} is built from matchsticks, each new one sharing a side with the previous one. Building $1$ uses $${mTerm(1)}$ matchsticks, $2$ use $${mTerm(2)}$ and $3$ use $${mTerm(3)}$. Find a rule for $T$, the number of matchsticks, in terms of $n$, the number of ${shape}.`,
                    `Matchsticks are used to make ${shape} in a line, where neighbouring shapes share one side. With $1$ shape there are $${mTerm(1)}$ matchsticks, with $2$ there are $${mTerm(2)}$, and with $3$ there are $${mTerm(3)}$. Give a rule for $T$ in terms of $n$.`,
                    `Linked ${shape} are built from matchsticks, sharing one side between neighbours. One shape uses $${mTerm(1)}$ matchsticks, two use $${mTerm(2)}$ and three use $${mTerm(3)}$. Write a rule for the number of matchsticks $T$ for $n$ shapes.`,
                    `How many matchsticks are needed for $n$ ${shape} joined in a row, if each new shape shares one side with the last? One shape needs $${mTerm(1)}$, two need $${mTerm(2)}$ and three need $${mTerm(3)}$. Find a rule for $T$.`,
                ]),
                answer: `T=${mRule}`,
                answerDisplay: `$T = ${mRule}$`,
                worked: `Each extra shape adds $${ma}$ matchsticks, so $T = ${mRule}$ (check: $n=1 \\Rightarrow ${mTerm(1)}$).`,
            };
        }
        if (diff === 'Hard') {
            // Hard works with the rule rather than just extending the pattern: which term
            // has a given value, is a value in the pattern (justify), the gap between two
            // terms, or a later term of the pattern.
            const seqTxt = `${seq[0]}, ${seq[1]}, ${seq[2]}, ${seq[3]}, \\dots`;
            const hv = ri(rng, 0, 3);
            if (hv === 0) {
                const k = ri(rng, 6, 20), V = term(k);
                return {
                    clue: rc(rng, [
                        `The $n$th term of a pattern is $T_n = ${fmtRule}$. Which term of the pattern has the value $${V}$?`,
                        `For the rule $T_n = ${fmtRule}$, find the position $n$ of the term whose value is $${V}$.`,
                        `A pattern has $n$th term $T_n = ${fmtRule}$. In which position does the value $${V}$ appear?`,
                        `Using $T_n = ${fmtRule}$, work out the value of $n$ that gives $T_n = ${V}$.`,
                    ]),
                    answer: String(k),
                    answerDisplay: `$n = ${k}$`,
                    worked: `$${V} = ${fmtRule}$, so $n = \\frac{${V - b}}{${a}} = ${k}$`,
                };
            }
            if (hv === 1) {
                const yes = rng() < 0.5;
                const V = yes ? term(ri(rng, 5, 15)) : (a >= 2 ? term(ri(rng, 5, 15)) + 1 : term(1) - 1);
                const isYes = yes || (V - b) / a >= 1 && Number.isInteger((V - b) / a);
                return {
                    clue: rc(rng, [
                        `Is $${V}$ a term of the pattern with $n$th term $T_n = ${fmtRule}$, for $n = 1, 2, 3, \\dots$? Answer {{constraint:Yes}} or {{constraint:No}}.`,
                        `Using $T_n = ${fmtRule}$ with $n = 1, 2, 3, \\dots$, could $${V}$ be a term of the pattern? Answer {{constraint:Yes}} or {{constraint:No}}.`,
                        `Does the rule $T_n = ${fmtRule}$ produce the value $${V}$ for some whole number $n \\geq 1$? Answer {{constraint:Yes}} or {{constraint:No}}.`,
                        `Can $${V}$ be written as $T_n = ${fmtRule}$ for a whole number $n \\geq 1$? Answer {{constraint:Yes}} or {{constraint:No}}.`,
                    ]),
                    answer: isYes ? 'Yes' : 'No',
                    answerDisplay: isYes ? 'Yes' : 'No',
                    worked: `$${V} = ${fmtRule}$ gives $n = \\frac{${V - b}}{${a}}$, which ${isYes ? 'is a whole number of at least $1$, so Yes' : 'is not a whole number of at least $1$, so No'}`,
                };
            }
            if (hv === 2) {
                const p = ri(rng, 8, 20), q = ri(rng, 2, 7);
                return {
                    clue: rc(rng, [
                        `For the pattern $${seqTxt}$, find the difference between the term in position $${p}$ and the term in position $${q}$.`,
                        `In the pattern $${seqTxt}$, how much larger is the term in position $${p}$ than the term in position $${q}$?`,
                        `In the pattern $${seqTxt}$, by how much does the term in position $${p}$ exceed the term in position $${q}$?`,
                        `Find $T_{${p}} - T_{${q}}$ for the pattern $${seqTxt}$.`,
                    ]),
                    answer: String(a * (p - q)),
                    answerDisplay: `$${a * (p - q)}$`,
                    worked: `Common difference $= ${a}$, so $(T_{${p}} - T_{${q}}) = ${a} \\times (${p} - ${q}) = ${a * (p - q)}$`,
                };
            }
            const n = ri(rng, 8, 20);
            return {
                clue: rc(rng, [
                    `The pattern $${seqTxt}$ continues in the same way. What is term number $${n}$?`,
                    `The pattern $${seqTxt}$ carries on in the same way. Find the term in position $${n}$.`,
                    `Continuing the pattern $${seqTxt}$, what is the value of term $${n}$?`,
                ]),
                answer: String(term(n)),
                answerDisplay: `$${term(n)}$`,
                worked: `Rule: $T_n = ${fmtRule}$. $T_{${n}} = ${a} \\times ${n}${b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${-b}`} = ${term(n)}$`,
            };
        }
        // Medium: the same sequence form, under lead-in sentences that Easy does not use. Easy's bare
        // wordings take most of the shapes Medium could draw, so these keep a Medium set full while
        // the no-repeat rule applies. The sequence tail stays in the form the tests parse.
        if (diff === 'Medium' && rng() < 0.5) {
            const seqTail = `$${seq[0]}, ${seq[1]}, ${seq[2]}, ${seq[3]}, \\dots$`;
            return {
                clue: rc(rng, [
                    `The first four terms of a pattern are ${seqTail}. Write a rule for the $n$th term.`,
                    `Here are the first four terms of a number pattern: ${seqTail}. Give a formula for the $n$th term.`,
                    `A number pattern begins ${seqTail}. Find a rule for the term in position $n$.`,
                    `The pattern ${seqTail} has its first term in position $1$. Write an expression for the term in position $n$.`,
                    `The terms in positions $1$ to $4$ of a pattern are ${seqTail}. Find a rule for the $n$th term.`,
                    `Continue the pattern ${seqTail} by finding a rule for its $n$th term.`,
                    `Write down a rule for the term in position $n$ of the pattern ${seqTail}.`,
                ]),
                answer: `T=${fmtRule}`,
                answerDisplay: `$T_n = ${fmtRule}$`,
                worked: `Common difference $= ${a}$, so $${eqChain('T_n', `${a}n${b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${-b}`}`, fmtRule)}$`,
            };
        }
        return {
            clue: `${rc(rng, ['Write a rule for the $n$th term of the pattern', 'Find a rule for the $n$th term of the pattern',
                'Give a formula for the $n$th term of the pattern', 'Find the rule for the $n$th term of the number pattern', 'Find an expression for the $n$th term of the sequence', 'Write an expression for the $n$th term of this pattern', 'Give a formula for the $n$th term of this number pattern', 'Find the rule for the $n$th term of this sequence', 'Find a formula for the $n$th term of this pattern'])} $${seq[0]}, ${seq[1]}, ${seq[2]}, ${seq[3]}, \\dots$`,
            answer: `T=${fmtRule}`,
            answerDisplay: `$T_n = ${fmtRule}$`,
            worked: `Common difference $= ${a}$, so $${eqChain('T_n', `${a}n${b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${-b}`}`, fmtRule)}$`,
        };
    }

    // Hard uses only the worded and reverse forms below, not the shared diagram sentences.
    if (op === 'plot-line' && diff !== 'Hard' && rng() < 0.45) {
        // Read a straight line drawn on a number plane (data lives in the graph).
        const mAbs = diff === 'Easy' ? ri(rng, 1, 2) : ri(rng, 1, 3);
        const m = diff === 'Easy' ? mAbs : mAbs * (rng() < 0.4 ? -1 : 1);
        const c = ri(rng, -3, 3);
        const k = Math.abs(m) >= 3 ? 1 : ri(rng, 1, 2);
        const line = { m, c };
        const win = { xMin: -5, xMax: 6, yMin: -8, yMax: 8 };
        const ptA = [0, c], ptB = [k, m * k + c];
        const kind = diff === 'Easy' ? rc(rng, ['gradient', 'intercept', 'read']) : rc(rng, ['gradient', 'intercept', 'read', 'equation']);
        const { full } = _linEqStr(m, c);
        if (kind === 'gradient') {
            return { clue: rc(rng, ['Find the {{concept:gradient}} of the line shown.', 'What is the {{concept:gradient}} of the straight line drawn on the number plane?']),
                answer: String(m), answerDisplay: `$${m}$`,
                worked: `Rise over run between $(${ptA}) $ and $(${ptB})$: $\\frac{${ptB[1] - ptA[1]}}{${k}} = ${m}$`,
                diagram: { type: 'line-graph', essential: true, ...win, lines: [line], points: [[ptA[0], ptA[1], 'coords'], [ptB[0], ptB[1], 'coords']] } };
        }
        if (kind === 'intercept') {
            return { clue: rc(rng, ['State the {{concept:y-intercept}} of the line shown.', 'Where does the line cross the $y$-axis? Give the $y$-intercept.']),
                answer: String(c), answerDisplay: `$${c}$`, worked: `The line crosses the $y$-axis at $y = ${c}$.`,
                diagram: { type: 'line-graph', essential: true, ...win, lines: [line], points: [] } };
        }
        if (kind === 'read') {
            // Only an x whose point lies inside the drawn window (y from -8 to 8);
            // x = 1 always qualifies, since |m| <= 3 and |c| <= 3.
            const xr = rc(rng, [1, 2, 3].filter(x => Math.abs(m * x + c) <= 7)), yr = m * xr + c;
            return { clue: `Use the graph to find the value of $y$ when $x = ${xr}$.`,
                answer: String(yr), answerDisplay: `$y = ${yr}$`, worked: `Reading ${yr < 0 ? 'down' : 'up'} from $x = ${xr}$ to the line gives $y = ${yr}$.`,
                diagram: { type: 'line-graph', essential: true, ...win, lines: [line], points: [[xr, yr, undefined]] } };
        }
        return { clue: 'Write the equation of the line shown in the form $y = mx + c$.',
            answer: `y=${full}`, answerDisplay: `$y = ${full}$`,
            worked: `Gradient $m = ${m}$, $y$-intercept $c = ${c}$, so $y = ${full}$.`,
            diagram: { type: 'line-graph', essential: true, ...win, lines: [line], points: [[ptA[0], ptA[1], 'coords'], [ptB[0], ptB[1], 'coords']] } };
    }

    if (op === 'plot-line') {
        if (diff === 'Easy') {
            const m = ri(rng, 1, 3);
            const c = ri(rng, 0, 6);
            const x = ri(rng, 1, 5);
            const y = m * x + c;
            const { cStr, full } = _linEqStr(m, c);
            return {
                clue: rc(rng, [
                    `Find $y$ when $x = ${x}$ for $y = ${full}$.`,
                    `Substitute $x = ${x}$ into $y = ${full}$ to find $y$.`,
                    `For the line $y = ${full}$, what is $y$ when $x = ${x}$?`,
                    `Work out the value of $y$ when $x = ${x}$ on the line $y = ${full}$.`,
                ]),
                answer: String(y),
                answerDisplay: `$y = ${y}$`,
                worked: `$y = ${m}(${x})${cStr} = ${y}$`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 1);
            const m = ri(rng, 1, 5) * (rng() < 0.4 ? -1 : 1);
            const c = ri(rng, -8, 8);
            const { cStr, full } = _linEqStr(m, c);
            if (type === 0) {
                const x = ri(rng, -4, 6);
                const y = m * x + c;
                return {
                    clue: `Find $y$ when $x = ${x}$ for $y = ${full}$.`,
                    answer: String(y),
                    answerDisplay: `$y = ${y}$`,
                    worked: `$y = ${m}(${x})${cStr} = ${y}$`,
                };
            }
            // Inverse: find x given y
            const ans = ri(rng, -3, 5);
            const y = m * ans + c;
            return {
                clue: `Find $x$ when $y = ${y}$ for $y = ${full}$.`,
                answer: String(ans),
                answerDisplay: `$x = ${ans}$`,
                worked: `$${y} = ${m}x${cStr}$, so $x = ${ans}$`,
            };
        }
        // Hard: does point lie on line?
        const type = ri(rng, 0, 1);
        const m = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
        const c = ri(rng, -10, 10);
        const { full, cStr } = _linEqStr(m, c);
        if (type === 0 && rng() < 0.5) {
            // Hard: a point with one coordinate missing, or the x-coordinate for a given height.
            const x = ri(rng, -5, 8);
            const y = m * x + c;
            if (rng() < 0.5) {
                return {
                    clue: rc(rng, [
                        `The point $(${x}, \\square)$ lies on the line $y = ${full}$. Find the missing $y$-coordinate.`,
                        `Find the missing $y$-coordinate of the point $(${x}, ?)$ that lies on $y = ${full}$.`,
                    ]),
                    answer: String(y),
                    answerDisplay: `$y = ${y}$`,
                    worked: `$y = ${m}(${x})${cStr} = ${y}$, so the point is $(${x}, ${y})$`,
                };
            }
            return {
                clue: rc(rng, [
                    `The line $y = ${full}$ passes through the point $(\\square, ${y})$. Find the missing $x$-coordinate.`,
                    `A point on $y = ${full}$ has $y$-coordinate $${y}$. Find its $x$-coordinate.`,
                ]),
                answer: String(x),
                answerDisplay: `$x = ${x}$`,
                worked: `$${y} = ${m}x${cStr}$, so $x = \\frac{${y - c}}{${m}} = ${x}$`,
            };
        }
        if (type === 0) {
            const x = ri(rng, -5, 8);
            const y = m * x + c;
            return {
                clue: `Find $y$ when $x = ${x}$ for $y = ${full}$.`,
                answer: String(y),
                answerDisplay: `$y = ${y}$`,
                worked: `$y = ${m}(${x})${c === 0 ? '' : (c < 0 ? ` - ${-c}` : ` + ${c}`)} = ${y}$`,
            };
        }
        // Check if point lies on line
        const px = ri(rng, -4, 6);
        const onLine = rng() < 0.5;
        const py = onLine ? (m * px + c) : (m * px + c + ri(rng, 1, 4));
        return {
            clue: `Check by substitution whether $(${px}, ${py})$ lies on $y = ${full}$. Justify, then state {{constraint:Yes}} or {{constraint:No}}.`,
            answer: onLine ? 'Yes' : 'No',
            answerDisplay: onLine ? 'Yes' : 'No',
            worked: `$y = ${m}(${px})${c === 0 ? '' : (c < 0 ? ` - ${-c}` : ` + ${c}`)} = ${m * px + c}$. Since $${m * px + c}$ ${onLine ? 'matches' : 'does not match'} $${py}$, the answer is ${onLine ? 'Yes' : 'No'}.`,
        };
    }

    if (op === 'gradient-two-points') {
        if (diff === 'Easy') {
            const x1 = ri(rng, -3, 5), y1 = ri(rng, -3, 5);
            const dx = ri(rng, 1, 4);
            const m = ri(rng, 1, 4);
            const x2 = x1 + dx, y2 = y1 + m * dx;
            return {
                clue: rc(rng, [
                    `Find the {{concept:gradient}} of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Calculate the {{concept:gradient}} of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Find the gradient of the line joining $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `A line passes through $(${x1}, ${y1})$ and $(${x2}, ${y2})$. Find its gradient.`,
                    `Work out the gradient of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Determine the gradient of the line passing through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `A straight line joins $(${x1}, ${y1})$ to $(${x2}, ${y2})$. Calculate its gradient.`,
                    `What is the gradient of the line joining $(${x1}, ${y1})$ and $(${x2}, ${y2})$?`,
                    `The points $(${x1}, ${y1})$ and $(${x2}, ${y2})$ lie on a straight line. What is its gradient?`,
                    `Use $(${x1}, ${y1})$ and $(${x2}, ${y2})$ to find the gradient of the line joining them.`,
                    `Rise over run: find the gradient of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Two points on a line are $(${x1}, ${y1})$ and $(${x2}, ${y2})$. Find the gradient of the line.`,
                    `The line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$ has what gradient?`,
                    `Find the gradient between the points $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `State the gradient of the line joining $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                ]),
                answer: String(m),
                answerDisplay: `$m = ${m}$`,
                worked: `$m = \\frac{${y2} - ${par(y1)}}{${x2} - ${par(x1)}} = \\frac{${y2 - y1}}{${dx}} = ${m}$`,
                diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true },
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 2);
            if (type <= 1) {
                const x1 = ri(rng, -6, 6), y1 = ri(rng, -6, 6);
                const dx = ri(rng, 1, 6);
                const m = ri(rng, -4, 4) || 1;
                const x2 = x1 + dx, y2 = y1 + m * dx;
                if (type === 0) {
                    return {
                        clue: `Find the {{concept:gradient}} of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                        answer: String(m),
                        answerDisplay: `$m = ${m}$`,
                        worked: `$m = \\frac{${y2} - ${par(y1)}}{${x2} - ${par(x1)}} = \\frac{${y2 - y1}}{${dx}} = ${m}$`,
                        diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true },
                    };
                }
                // Parallel: what gradient is parallel?
                return {
                    clue: `A line passes through $(${x1}, ${y1})$ and $(${x2}, ${y2})$. What is the gradient of any line {{concept:parallel}} to it?`,
                    answer: String(m),
                    answerDisplay: `$m = ${m}$`,
                    worked: `Gradient $= \\frac{${y2 - y1}}{${dx}} = ${m}$. Parallel lines have equal gradients.`,
                };
            }
            // Horizontal line (gradient 0)
            const y1 = ri(rng, -6, 6);
            const x1 = ri(rng, -5, 5), x2 = ri(rng, x1 + 1, x1 + 6);
            return {
                clue: `Find the {{concept:gradient}} of the line through $(${x1}, ${y1})$ and $(${x2}, ${y1})$.`,
                answer: '0',
                answerDisplay: `$m = 0$`,
                worked: `$m = \\frac{${y1} - ${par(y1)}}{${x2} - ${par(x1)}} = \\frac{0}{${x2 - x1}} = 0$`,
            };
        }
        // Hard: work backwards from the gradient to a missing coordinate, or find a
        // perpendicular gradient (the Medium gradient sentence is not used here).
        const hv = ri(rng, 0, 2);
        if (hv === 0 || hv === 1) {
            const x1 = ri(rng, -8, 8), y1 = ri(rng, -8, 8);
            const dx = ri(rng, 1, 6);
            const m = ri(rng, -5, 5) || -2;
            const x2 = x1 + dx, y2 = y1 + m * dx;
            if (hv === 0) {
                return {
                    clue: rc(rng, [
                        `A line with gradient $${m}$ passes through $(${x1}, ${y1})$ and $(${x2}, ?)$. Find the missing $y$-coordinate.`,
                        `The line through $(${x1}, ${y1})$ has gradient $${m}$. Find the $y$-value of its point with $x = ${x2}$.`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$y = ${y2}$`,
                    worked: `$m = \\frac{y - ${par(y1)}}{${x2} - ${par(x1)}} = ${m}$, so $y - ${par(y1)} = ${m * dx}$ and $y = ${y2}$`,
                };
            }
            return {
                clue: rc(rng, [
                    `A line with gradient $${m}$ passes through $(${x1}, ${y1})$ and $(?, ${y2})$. Find the missing $x$-coordinate.`,
                    `The line through $(${x1}, ${y1})$ has gradient $${m}$. Find the $x$-value of its point with $y = ${y2}$.`,
                ]),
                answer: String(x2),
                answerDisplay: `$x = ${x2}$`,
                worked: `$m = \\frac{${y2} - ${par(y1)}}{x - ${par(x1)}} = ${m}$, so $x - ${par(x1)} = ${dx}$ and $x = ${x2}$`,
            };
        }
        // Perpendicular gradient
        const x1 = ri(rng, -5, 5), y1 = ri(rng, -5, 5);
        const dx = ri(rng, 1, 4);
        const m = ri(rng, 1, 4) * (rng() < 0.5 ? -1 : 1);
        const x2 = x1 + dx, y2 = y1 + m * dx;
        const perpM = m === 1 ? -1 : m === -1 ? 1 : (Number.isInteger(-1 / m) ? -1 / m : null);
        if (perpM === null) {
            return {
                clue: `Find the {{concept:gradient}} of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                answer: String(m),
                answerDisplay: `$m = ${m}$`,
                worked: `$m = \\frac{${y2 - y1}}{${dx}} = ${m}$`,
            };
        }
        return {
            clue: `A line passes through $(${x1}, ${y1})$ and $(${x2}, ${y2})$. Find the gradient of a line {{concept:perpendicular}} to it.`,
            answer: String(perpM),
            answerDisplay: `$m = ${perpM}$`,
            worked: `Original gradient $= ${m}$. Perpendicular gradient $= -\\frac{1}{${m}} = ${perpM}$.`,
        };
    }

    if (op === 'midpoint') {
        // A zero coordinate is left out of the sum ("\frac{14}{2}", not "\frac{14 + 0}{2}").
        const zsum = (a, b) => [a, b].filter(v => v !== 0).join(' + ') || '0';
        if (diff === 'Easy') {
            const x1 = ri(rng, 0, 8) * 2, y1 = ri(rng, 0, 8) * 2;
            const x2 = ri(rng, 0, 8) * 2, y2 = ri(rng, 0, 8) * 2;
            if (x1 === x2 && y1 === y2) return RETRY;
            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
            return {
                clue: rc(rng, [
                    `Find the midpoint of the segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                    `Calculate the midpoint of the segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                    `Determine the coordinates of the midpoint of the segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                    `Find the midpoint of the line segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                    `Work out the midpoint of the segment joining $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `The points $(${x1}, ${y1})$ and $(${x2}, ${y2})$ are joined by a segment. Find its midpoint.`,
                    `Calculate the coordinates of the midpoint between $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Find the point halfway between $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                ]),
                answer: `(${mx},${my})`,
                answerDisplay: `$(${mx}, ${my})$`,
                worked: `$M = \\left(\\frac{${zsum(x1, x2)}}{2}, \\frac{${zsum(y1, y2)}}{2}\\right) = (${mx}, ${my})$`,
                diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true, mid: true },
            };
        }
        if (diff === 'Medium') {
            const x1 = ri(rng, -6, 6) * 2, y1 = ri(rng, -6, 6) * 2;
            const x2 = ri(rng, -6, 6) * 2, y2 = ri(rng, -6, 6) * 2;
            if (x1 === x2 && y1 === y2) return RETRY;
            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
            return {
                clue: `Find the midpoint of the segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                answer: `(${mx},${my})`,
                answerDisplay: `$(${mx}, ${my})$`,
                worked: `$M = \\left(\\frac{${zsum(x1, x2)}}{2}, \\frac{${zsum(y1, y2)}}{2}\\right) = (${mx}, ${my})$`,
                diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true, mid: true },
            };
        }
        // Hard: find the other endpoint given midpoint and one endpoint
        const ax = ri(rng, -6, 6), ay = ri(rng, -6, 6);
        const mx = ri(rng, -4, 4), my = ri(rng, -4, 4);
        const bx = 2 * mx - ax, by = 2 * my - ay;
        return {
            clue: `The midpoint of $AB$ is $(${mx}, ${my})$. If $A = (${ax}, ${ay})$, find $B$.`,
            answer: `(${bx},${by})`,
            answerDisplay: `$(${bx}, ${by})$`,
            worked: `$B_x = 2(${mx})${ax === 0 ? '' : ` - ${par(ax)}`} = ${bx}$, $B_y = 2(${my})${ay === 0 ? '' : ` - ${par(ay)}`} = ${by}$`,
        };
    }

    if (op === 'intercepts') {
        if (diff === 'Easy') {
            const m = ri(rng, 1, 4) * (rng() < 0.3 ? -1 : 1);
            const c = ri(rng, -6, 8);
            const { full } = _linEqStr(m, c);
            return {
                clue: rc(rng, [
                    `What is the {{concept:y-intercept}} of the line $y = ${full}$?`,
                    `Find the $y$-intercept of the line $y = ${full}$.`,
                    `The line $y = ${full}$ crosses the $y$-axis at what value of $y$?`,
                    `Write down the $y$-intercept of $y = ${full}$.`,
                ]),
                answer: String(c),
                answerDisplay: `$${c}$`,
                worked: `The y-intercept is the constant term: $c = ${c}$`,
            };
        }
        if (diff === 'Medium') {
            // x-intercept: 0 = mx + c → x = −c/m. Ensure integer answer.
            const m = rc(rng, [1, -1, 2, -2, 3, -3, 4, -4, 5]);
            const ans = ri(rng, -5, 5) || 1;
            const c = -m * ans;
            const { full } = _linEqStr(m, c);
            return {
                clue: rc(rng, [
                    `Find the {{concept:x-intercept}} of the line $y = ${full}$.`,
                    `The line $y = ${full}$ crosses the $x$-axis at what value of $x$?`,
                    `Find the value of $x$ where the line $y = ${full}$ meets the $x$-axis.`,
                    `Where does $y = ${full}$ cut the $x$-axis? Give the $x$-coordinate.`,
                ]),
                answer: String(ans),
                answerDisplay: `$x = ${ans}$`,
                worked: `Set $y = 0$: $0 = ${m}x + ${c > 0 ? c : `(${c})`}$, so $x = ${ans}$`,
            };
        }
        // Hard: both intercepts, area of triangle with axes
        const m = rc(rng, [1, -1, 2, -2, 3, -3, 4, -4]);
        const xInt = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
        const c = -m * xInt;
        const yInt = c;
        const area = Math.abs(xInt * yInt) / 2;
        const { full } = _linEqStr(m, c);
        return {
            clue: rc(rng, [
                `The line $y = ${full}$ forms a triangle with the coordinate axes. Find the {{concept:area}} of this triangle.`,
                `A line with equation $y = ${full}$ meets both axes. Find the {{concept:area}} of the triangle it makes with the coordinate axes.`,
                `The line $y = ${full}$ cuts the axes at two points. Calculate the {{concept:area}} of the triangle formed with the origin.`,
            ]),
            answer: String(area),
            answerDisplay: `$${area}$ square units`,
            worked: `x-intercept $= ${xInt}$, y-intercept $= ${yInt}$. Area $= \\frac{1}{2} \\times |${xInt}| \\times |${yInt}| = ${area}$`,
            diagram: { type: 'number-plane', pts: [[xInt, 0], [0, yInt]], line: true, tri: true },
        };
    }

    // ---- distance between two points (MA5-LIN-C-01) ----
    // Easy: horizontal / vertical segments; Medium: integer answers (Pythagorean triples);
    // Hard: irrational distances as a simplest surd or a decimal.
    if (op === 'distance') {
        const sgn = () => (rng() < 0.5 ? 1 : -1);
        let x1, y1, x2, y2, tail = '', answer, answerDisplay, worked;
        if (diff === 'Easy') {
            x1 = ri(rng, -6, 6); y1 = ri(rng, -6, 6);
            const len = ri(rng, 2, 9) * sgn();
            const horizontal = rng() < 0.5;
            x2 = horizontal ? x1 + len : x1; y2 = horizontal ? y1 : y1 + len;
            const d = Math.abs(len);
            answer = String(d); answerDisplay = `$d = ${d}$ units`;
            worked = horizontal
                ? `Both points have $y = ${y1}$, so $d = |${x2} - ${par(x1)}| = ${d}$`
                : `Both points have $x = ${x1}$, so $d = |${y2} - ${par(y1)}| = ${d}$`;
        } else if (diff === 'Medium') {
            const [a, b, c] = rc(rng, [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15]]);
            const [dx, dy] = rng() < 0.5 ? [a, b] : [b, a];
            x1 = ri(rng, -6, 6); y1 = ri(rng, -6, 6);
            x2 = x1 + dx * sgn(); y2 = y1 + dy * sgn();
            answer = String(c); answerDisplay = `$d = ${c}$ units`;
            worked = `$d = \\sqrt{(${x2} - ${par(x1)})^2 + (${y2} - ${par(y1)})^2} = \\sqrt{${dx * dx} + ${dy * dy}} = \\sqrt{${dx * dx + dy * dy}} = ${c}$`;
        } else {
            let dx, dy, n;
            do { dx = ri(rng, 1, 9); dy = ri(rng, 1, 9); n = dx * dx + dy * dy; } while (Number.isInteger(Math.sqrt(n)));
            x1 = ri(rng, -6, 6); y1 = ri(rng, -6, 6);
            x2 = x1 + dx * sgn(); y2 = y1 + dy * sgn();
            const sub = `\\sqrt{(${x2} - ${par(x1)})^2 + (${y2} - ${par(y1)})^2} = \\sqrt{${dx * dx} + ${dy * dy}} = \\sqrt{${n}}`;
            if (rng() < 0.6) {
                const { k, rad } = _surd(n);
                tail = ' Leave your answer in simplest surd form.';
                answer = k === 1 ? `√${rad}` : `${k}√${rad}`;
                answerDisplay = `$d = ${_surdStr(k, rad)}$ units`;
                worked = `$d = ${sub}${k === 1 ? '' : ` = ${_surdStr(k, rad)}`}$`;
            } else {
                const d = Math.round(Math.sqrt(n) * 10) / 10;
                tail = ' Give your answer correct to 1 decimal place.';
                answer = String(d); answerDisplay = `$d \\approx ${d}$ units`;
                worked = `$d = ${sub} \\approx ${d}$`;
            }
        }
        const ptsTxt = `$(${x1}, ${y1})$ and $(${x2}, ${y2})$`;
        return {
            clue: diff === 'Medium' ? rc(rng, [
                `Find the distance between ${ptsTxt}.`,
                `Calculate the distance between ${ptsTxt}.`,
                `What is the distance between ${ptsTxt}?`,
                `Work out the length of the line segment joining ${ptsTxt}.`,
                `Find the distance from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
            ]) : `Find the distance between ${ptsTxt}.${tail}`,
            answer, answerDisplay, worked,
            diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true },
        };
    }

    // ---- equation of a line from a gradient and a point (MA5-LIN-C-01) ----
    // Easy: y-intercept given; Medium: integer gradient and point; Hard: fractional gradient.
    if (diff === 'Easy') {
        const m = ri(rng, 1, 4) * (rng() < 0.5 ? -1 : 1), c = ri(rng, 1, 8) * (rng() < 0.5 ? -1 : 1);
        const { full } = _linEqStr(m, c);
        return {
            clue: rc(rng, [
                `Find the equation of the line with gradient $${m}$ and $y$-intercept $${c}$.`,
                `Write the equation of the line with gradient $${m}$ and $y$-intercept $${c}$.`,
                `Determine the equation of the line that has gradient $${m}$ and $y$-intercept $${c}$.`,
                `Find the equation of the straight line with gradient $${m}$ and $y$-intercept $${c}$.`,
                `A line has gradient $${m}$ and $y$-intercept $${c}$. Write its equation.`,
                `A line has gradient $${m}$ and crosses the $y$-axis at $${c}$. Find its equation.`,
                `A line has gradient $${m}$ and cuts the $y$-axis at $${c}$. Give its equation.`,
                `State the equation of the line with gradient $${m}$ and $y$-intercept $${c}$.`,
            ]),
            answer: _linePlain(m, 1, c), answerDisplay: `$y = ${full}$`,
            worked: `Use $y = mx + c$ with $m = ${m}$ and $c = ${c}$: $y = ${full}$`,
        };
    }
    if (diff === 'Hard') {
        // Fractional gradient p/q; x1 is a multiple of q so c is a whole number.
        // Four kinds: gradient stated, point-gradient form, perpendicular to a
        // given line, and gradient as a rise over a run.
        let p = ri(rng, 1, 7) * (rng() < 0.5 ? -1 : 1), q = ri(rng, 2, 4);
        if (gcd(Math.abs(p), q) !== 1) p = p > 0 ? 1 : -1;
        const k = ri(rng, 1, 3) * (rng() < 0.5 ? -1 : 1), x1 = q * k, y1 = ri(rng, -8, 8);
        const c = y1 - p * k;
        const mTex = _ltxFrac(p, q);
        const ans = { answer: _linePlain(p, q, c), answerDisplay: `$${_lineTex(p, q, c)}$` };
        const fromC = `$c = ${y1} - (${mTex})(${x1}) = ${y1} - ${par(p * k)} = ${c}$, so $${_lineTex(p, q, c)}$`;
        const v = rng();
        if (v < 0.4) {
            return { ...ans, worked: fromC, clue: rc(rng, [
                `Find the equation of the line with gradient $${mTex}$ passing through $(${x1}, ${y1})$. Give your answer in the form $y = mx + c$.`,
                `A line with gradient $${mTex}$ passes through $(${x1}, ${y1})$. Write its equation in the form $y = mx + c$.`,
                `The line through $(${x1}, ${y1})$ has gradient $${mTex}$. Find its equation in the form $y = mx + c$.`,
            ]) };
        }
        if (v < 0.6) {
            return { ...ans, clue: rc(rng, [
                `Use the point-gradient form to find the equation of the line with gradient $${mTex}$ through $(${x1}, ${y1})$. Write it in the form $y = mx + c$.`,
                `Using the point-gradient form, find the equation of the line through $(${x1}, ${y1})$ with gradient $${mTex}$. Give your answer as $y = mx + c$.`,
            ]), worked: `$${y1 === 0 ? 'y' : `y - ${par(y1)}`} = ${mTex}(x - ${par(x1)})$, so $y = ${mTex}x ${p * k < 0 ? '+' : '-'} ${Math.abs(p * k)}${y1 === 0 ? '' : ` ${y1 < 0 ? '-' : '+'} ${Math.abs(y1)}`}$, giving $${_lineTex(p, q, c)}$` };
        }
        if (v < 0.8) {
            // the given line has gradient -q/p, so p/q is perpendicular to it
            const k2 = ri(rng, -6, 6);
            const given = _lineTex(p > 0 ? -q : q, Math.abs(p), k2);
            const gTex = _ltxFrac(p > 0 ? -q : q, Math.abs(p));
            return { ...ans, clue: rc(rng, [
                `Find the equation of the line through $(${x1}, ${y1})$ that is {{concept:perpendicular}} to $${given}$. Give your answer in the form $y = mx + c$.`,
                `A line passes through $(${x1}, ${y1})$ and is {{concept:perpendicular}} to the line $${given}$. Find its equation in the form $y = mx + c$.`,
            ]), worked: `The given line has gradient $${gTex}$, so the perpendicular gradient is $${mTex}$. ${fromC}` };
        }
        const up = p > 0;
        return { ...ans, clue: rc(rng, [
            `A line passes through $(${x1}, ${y1})$ and ${up ? 'rises' : 'falls'} $${Math.abs(p)}$ units for every $${q}$ units it moves to the right. Find its equation in the form $y = mx + c$.`,
            `On a line through $(${x1}, ${y1})$, $y$ ${up ? 'increases' : 'decreases'} by $${Math.abs(p)}$ whenever $x$ increases by $${q}$. Find the equation of the line, as $y = mx + c$.`,
        ]), worked: `The gradient is $\\dfrac{\\text{rise}}{\\text{run}} = ${mTex}$. ${fromC}` };
    }
    // Medium: whole-number gradient, a point off the y-axis. Four kinds: gradient
    // stated, point-gradient form, parallel to a given line, and the change in y
    // for each step of 1 in x.
    const m = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
    const x1 = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1), y1 = ri(rng, -6, 6);
    const c = y1 - m * x1;
    const { full } = _linEqStr(m, c);
    const ans = { answer: _linePlain(m, 1, c), answerDisplay: `$y = ${full}$` };
    const pg = `$${y1 === 0 ? 'y' : `y - ${par(y1)}`} = ${m}(x - ${par(x1)})$, so $y = ${full}$`;
    const v = rng();
    if (v < 0.4) {
        return { ...ans, worked: pg, clue: rc(rng, [
            `Find the equation of the line with gradient $${m}$ passing through $(${x1}, ${y1})$.`,
            `A line with gradient $${m}$ passes through the point $(${x1}, ${y1})$. Find its equation.`,
            `Find the equation of the line through $(${x1}, ${y1})$ with gradient $${m}$.`,
            `Write the equation of the straight line that has gradient $${m}$ and passes through $(${x1}, ${y1})$.`,
        ]) };
    }
    if (v < 0.6) {
        return { ...ans, worked: pg, clue: rc(rng, [
            `Use the point-gradient form to find the equation of the line with gradient $${m}$ through $(${x1}, ${y1})$.`,
            `Starting from the point-gradient form, find the equation of the line through $(${x1}, ${y1})$ with gradient $${m}$.`,
        ]) };
    }
    if (v < 0.8) {
        let k2 = ri(rng, -8, 8);
        if (k2 === c) k2 += 3;
        const given = `y = ${_linEqStr(m, k2).full}`;
        return { ...ans, clue: rc(rng, [
            `Find the equation of the line through $(${x1}, ${y1})$ that is {{concept:parallel}} to $${given}$.`,
            `A line passes through $(${x1}, ${y1})$ and is {{concept:parallel}} to the line $${given}$. Find its equation.`,
        ]), worked: `Parallel lines have equal gradients, so $m = ${m}$. ${pg}` };
    }
    const up = m > 0;
    return { ...ans, clue: rc(rng, [
        `A line passes through $(${x1}, ${y1})$. Each time $x$ increases by $1$, $y$ ${up ? 'increases' : 'decreases'} by $${Math.abs(m)}$. Find the equation of the line.`,
        `On the line through $(${x1}, ${y1})$, each step of $1$ to the right makes $y$ ${up ? 'go up' : 'go down'} by $${Math.abs(m)}$. Find its equation.`,
    ]), worked: `The gradient is $${m}$. ${pg}` };
}
