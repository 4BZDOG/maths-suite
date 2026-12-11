// generators/exam/equations.js — exam-style variants (see ./index.js for the contract).
// Year 9 Path question styles, spec sections 5A (linear and fractional equations) and 5B
// (formulas, inequalities and simultaneous equations), plus the 5A alternate / co-interior
// angle questions with algebraic expressions (Geometry and Properties of Geometrical Figures).
// Every template chooses its answer first and builds the question from it, so answers are exact.
import { ri, rc, lcm, mcq, money, pickName } from '../genUtils.js';

const sgn = (rng) => (rng() < 0.5 ? -1 : 1);
const SIGN = (c) => (c < 0 ? '-' : '+');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// "add 5 to both sides" / "subtract 6 from both sides", undoing a constant b on the left.
const undoTxt = (b) => (b < 0 ? `add $${-b}$ to both sides` : `subtract $${b}$ from both sides`);

// Signed polynomial text from [{ c, v }] (v '' = constant). A coefficient of 1 is hidden.
function polyTex(terms) {
    let out = '';
    for (const { c, v } of terms) {
        if (c === 0) continue;
        const mag = Math.abs(c);
        const body = v === '' ? `${mag}` : (mag === 1 ? v : `${mag}${v}`);
        out += out === '' ? (c < 0 ? `-${body}` : body) : (c < 0 ? ` - ${body}` : ` + ${body}`);
    }
    return out;
}
// Coefficient text: n·v, or n alone when v is ''.
function numTex(n, v) {
    const m = Math.abs(n);
    const body = v === '' ? String(m) : m === 1 ? v : `${m}${v}`;
    return (n < 0 ? '-' : '') + body;
}
// Dollar amount in cents → "$\$35.45" as written inside a clue's maths span.
const costTex = (cents) => `$\\$${money(cents / 100)}$`;

// ---- 5A S1: both sides, Easy (Direct fluency) ---------------------------------------------
const BOTH_VERBS = ['Solve:', 'Solve for $x$:', 'Find $x$:', 'Determine $x$:', 'Solve the equation:', 'Find the value of $x$:'];
// ax + b = cx + d with the solution x0 chosen first (negative solutions included).
function _genBothSidesEasy(rng, diff) {
    if (diff !== 'Easy') return null;
    for (let t = 0; t < 200; t++) {
        const x0 = sgn(rng) * ri(rng, 1, 9);
        const a = ri(rng, 2, 9), c = ri(rng, 1, 9);
        if (a === c) continue;
        const b = sgn(rng) * ri(rng, 1, 9);
        const d = (a - c) * x0 + b;
        if (d === 0 || Math.abs(d) > 40) continue;
        const k = a - c;
        const last = k === 1 ? `$x = ${x0}$` : `$${numTex(k, 'x')} = ${d - b}$, so $x = ${x0}$`;
        return { clue: `${rc(rng, BOTH_VERBS)}\n$${polyTex([{ c: a, v: 'x' }, { c: b, v: '' }])} = ${polyTex([{ c, v: 'x' }, { c: d, v: '' }])}$`,
            answer: String(x0), answerDisplay: `$x = ${x0}$`,
            worked: `Subtract $${c}x$ from both sides: $${numTex(k, 'x')} ${SIGN(b)} ${Math.abs(b)} = ${d}$, then ${undoTxt(b)}: ${last}` };
    }
    return null;
}

// ---- 5A S1: two-step (Direct fluency) -----------------------------------------------------
const TWO_STEP_VERBS = ['Solve:', 'Find $x$:', 'Solve for $x$:', 'Determine the value of $x$:', 'Calculate $x$:', 'Solve the equation:'];
// Easy: ax ± b = c with a positive whole solution (integer coefficient, no fraction).
// Hard: x/a ± b = c with a negative solution (the fraction form, which was Easy in review).
function _genTwoStepEasy(rng, diff) {
    if (diff === 'Hard') {
        const b = sgn(rng) * ri(rng, 1, 9), a = ri(rng, 2, 6), k = -ri(rng, 1, 9);
        const x0 = a * k, c = k + b;
        return { clue: `${rc(rng, TWO_STEP_VERBS)}\n$\\frac{x}{${a}} ${SIGN(b)} ${Math.abs(b)} = ${c}$`,
            answer: String(x0), answerDisplay: `$x = ${x0}$`,
            worked: `${cap(undoTxt(b))}: $\\frac{x}{${a}} = ${k}$, so $x = ${a} \\times ${k} = ${x0}$` };
    }
    if (diff !== 'Easy') return null;
    const b = sgn(rng) * ri(rng, 1, 9);
    const a = ri(rng, 2, 9), x0 = ri(rng, 1, 9), c = a * x0 + b;
    return { clue: `${rc(rng, TWO_STEP_VERBS)}\n$${a}x ${SIGN(b)} ${Math.abs(b)} = ${c}$`,
        answer: String(x0), answerDisplay: `$x = ${x0}$`,
        worked: `${cap(undoTxt(b))}: $${a}x = ${c - b}$, so $x = ${c - b} \\div ${a} = ${x0}$` };
}

// ---- 5A S2 and 5B S2: substitution and formula reverse, Medium -----------------------------
// (a) 5A: x = x0 solves (p·x − k)/d = r; find the constant k.
function _reverseFindK(rng) {
    for (let t = 0; t < 200; t++) {
        const p = ri(rng, 1, 5), d = ri(rng, 2, 5), x0 = ri(rng, 2, 12), r = ri(rng, 2, 9);
        const k = p * x0 - d * r;
        if (k <= 0 || k > 30) continue;
        const eq = `\\frac{${p === 1 ? '' : p}x - k}{${d}} = ${r}`;
        const wordings = [
            `The solution of $${eq}$ is $x = ${x0}$. Find the value of $k$.`,
            `If $x = ${x0}$ solves $${eq}$, find $k$.`,
            `Given that $x = ${x0}$ satisfies $${eq}$, find the value of the constant $k$.`,
            `The equation $${eq}$ has the solution $x = ${x0}$. Find $k$.`,
            `Find $k$ so that $x = ${x0}$ is the solution of $${eq}$.`,
            `Find $k$, given that $x = ${x0}$ is the solution of $${eq}$.`,
        ];
        return { clue: rc(rng, wordings), answer: String(k), answerDisplay: `$k = ${k}$`,
            worked: `Substitute $x = ${x0}$: $\\frac{${p * x0} - k}{${d}} = ${r}$, so $${p * x0} - k = ${d * r}$ and $k = ${k}$` };
    }
    return null;
}
// (b) 5B: trapezium area A = ½(a + b)h, find h. The sides, height and area are whole numbers.
function _trapeziumHeight(rng) {
    for (let t = 0; t < 200; t++) {
        const h = ri(rng, 4, 20), a = ri(rng, 4, 26), b = ri(rng, 4, 26);
        if (a === b || (a + b) % 2 !== 0) continue;
        const s = (a + b) / 2, A = s * h;
        if (A > 999) continue;
        const wordings = [
            `A trapezium has parallel sides of $${a}$ cm and $${b}$ cm and area $${A}$ cm². Use $A = \\frac{1}{2}(a + b)h$ to find its height.`,
            `The area of a trapezium is $${A}$ cm². Its parallel sides are $${a}$ cm and $${b}$ cm. Find the perpendicular height, using $A = \\frac{1}{2}(a + b)h$.`,
            `Using $A = \\frac{1}{2}(a + b)h$, find $h$ for a trapezium with $a = ${a}$ cm, $b = ${b}$ cm and $A = ${A}$ cm².`,
            `A trapezium has area $${A}$ cm², with parallel sides $${a}$ cm and $${b}$ cm. Find the height.`,
            `Use $A = \\frac{1}{2}(a + b)h$ to find the height $h$ of a trapezium with $a = ${a}$ cm, $b = ${b}$ cm and $A = ${A}$ cm².`,
            `Given $A = \\frac{1}{2}(a + b)h$, find $h$ when $A = ${A}$ cm², $a = ${a}$ cm and $b = ${b}$ cm.`,
        ];
        return { clue: rc(rng, wordings), answer: String(h), answerDisplay: `$h = ${h}$ cm`,
            worked: `$${A} = \\frac{1}{2}(${a} + ${b})h$, so $${A} = ${s}h$ and $h = ${h}$ cm` };
    }
    return null;
}
// (c) 5B: v = u + at, find a.
function _vutFindA(rng) {
    for (let t = 0; t < 200; t++) {
        const u = ri(rng, 0, 15), tt = ri(rng, 2, 8), a = ri(rng, 2, 9), v = u + a * tt;
        if (v > 200) continue;
        const wordings = [
            `The formula $v = u + at$ relates $v$, $u$, $a$ and $t$. Find $a$ when $u = ${u}$, $t = ${tt}$ and $v = ${v}$.`,
            `Use $v = u + at$ to find $a$ when $u = ${u}$, $t = ${tt}$ and $v = ${v}$.`,
            `Given $v = u + at$, find the value of $a$ if $v = ${v}$, $u = ${u}$ and $t = ${tt}$.`,
            `A formula is $v = u + at$. Find $a$ when $v = ${v}$, $u = ${u}$ and $t = ${tt}$.`,
            `Find $a$ in $v = u + at$, given $u = ${u}$, $t = ${tt}$ and $v = ${v}$.`,
            `If $v = u + at$, $u = ${u}$, $t = ${tt}$ and $v = ${v}$, find $a$.`,
        ];
        return { clue: rc(rng, wordings), answer: String(a), answerDisplay: `$a = ${a}$`,
            worked: `Substitute: $${v} = ${u} + ${tt}a$, so $${tt}a = ${v - u}$ and $a = ${a}$` };
    }
    return null;
}
function _genSubstitutionSolve(rng, diff) {
    if (diff !== 'Medium') return null;
    const f = ri(rng, 0, 2);
    if (f === 0) return _reverseFindK(rng);
    if (f === 1) return _trapeziumHeight(rng);
    return _vutFindA(rng);
}

// ---- 5A S4: two fractions with a subtraction, Hard ----------------------------------------
const FRAC_PRONUMERALS = ['x', 'a', 'm', 'n', 't', 'y'];
// (p1 x + b1)/d1 − (p2 x + b2)/d2 = V with an integer solution x0; V is a non-zero whole number.
function _genFractionsTwoSided(rng, diff) {
    if (diff !== 'Hard') return null;
    const v = rc(rng, FRAC_PRONUMERALS);
    const verbs = ['Solve:', 'Solve the equation:', `Find $${v}$:`, `Determine $${v}$:`, `Solve for $${v}$:`, `Calculate $${v}$:`];
    for (let t = 0; t < 400; t++) {
        const x0 = sgn(rng) * ri(rng, 1, 10);
        const d1 = ri(rng, 2, 6), d2 = ri(rng, 2, 6);
        if (d1 === d2) continue;
        const p1 = ri(rng, 1, 5), p2 = ri(rng, 1, 5);
        if (p1 * d2 - p2 * d1 === 0) continue;
        const b1 = sgn(rng) * ri(rng, 1, 9), b2 = sgn(rng) * ri(rng, 1, 9);
        const num = (p1 * x0 + b1) * d2 - (p2 * x0 + b2) * d1, den = d1 * d2;
        if (num % den !== 0) continue;
        const V = num / den;
        if (V === 0 || Math.abs(V) > 30) continue;
        // Multiply by L: A(p1 x + b1) - B(p2 x + b2) = L·V, so K x = R, with R = K x0.
        const L = lcm(d1, d2), A = L / d1, B = L / d2;
        const K = A * p1 - B * p2, R = L * V - A * b1 + B * b2;
        const inner1 = polyTex([{ c: p1, v }, { c: b1, v: '' }]);
        const inner2 = polyTex([{ c: p2, v }, { c: b2, v: '' }]);
        const middle = K === 1 ? `so $${v} = ${x0}$` : `so $${numTex(K, v)} = ${R}$ and $${v} = ${x0}$`;
        return { clue: `${rc(rng, verbs)}\n$\\frac{${inner1}}{${d1}} - \\frac{${inner2}}{${d2}} = ${V}$`,
            answer: String(x0), answerDisplay: `$${v} = ${x0}$`,
            worked: `Multiply by $${L}$: $${A === 1 ? '' : A}(${inner1}) - ${B === 1 ? '' : B}(${inner2}) = ${L * V}$, ${middle}` };
    }
    return null;
}

// ---- 5B S1: linear inequalities, Medium (Path) --------------------------------------------
const RELS = [
    { tex: '\\geq', ch: '≥', flip: { tex: '\\leq', ch: '≤' } },
    { tex: '\\leq', ch: '≤', flip: { tex: '\\geq', ch: '≥' } },
    { tex: '>', ch: '>', flip: { tex: '<', ch: '<' } },
    { tex: '<', ch: '<', flip: { tex: '>', ch: '>' } },
];
const INEQ_VERBS = ['Solve the inequality:', 'Solve:', 'Solve for $x$:', 'Find the values of $x$ that satisfy:',
    'Determine the solution of:', 'Solve and state the range of $x$:'];
function _genInequalityPath(rng, diff) {
    if (diff !== 'Medium') return null;
    const x0 = ri(rng, -6, 9), rel = rc(rng, RELS), verb = rc(rng, INEQ_VERBS);
    if (rng() < 0.5) {
        // c − a·x REL d, with d = c − a·x0. Dividing by −a reverses the inequality.
        const a = ri(rng, 2, 5), c = ri(rng, 1, 9), d = c - a * x0;
        return { clue: `${verb}\n$${c} - ${a}x ${rel.tex} ${d}$`,
            answer: `x${rel.flip.ch}${x0}`, answerDisplay: `$x ${rel.flip.tex} ${x0}$`,
            worked: `Subtract $${c}$: $-${a}x ${rel.tex} ${d - c}$, then divide by $-${a}$ and reverse the sign: $x ${rel.flip.tex} ${x0}$` };
    }
    // a·x + b REL d, with d = a·x0 + b. Dividing by a positive number keeps the sign.
    const a = ri(rng, 2, 6), b = sgn(rng) * ri(rng, 1, 12), d = a * x0 + b;
    return { clue: `${verb}\n$${a}x ${SIGN(b)} ${Math.abs(b)} ${rel.tex} ${d}$`,
        answer: `x${rel.ch}${x0}`, answerDisplay: `$x ${rel.tex} ${x0}$`,
        worked: `${cap(undoTxt(b))}: $${a}x ${rel.tex} ${d - b}$, then divide by $${a}$: $x ${rel.tex} ${x0}$` };
}

// ---- 5B S3: change of subject, multiple choice, Medium (Path) -----------------------------
// Each family gives the stem formula, the correct rearrangement and three distractors taken
// from the usual mistakes (forgetting a factor, rooting the wrong part, dividing one term only).
// The printed clue writes ½ as 0.5 and divisions with a slash: a stacked fraction on a
// multiple-choice line does not lay out in the PDF. The worked line uses \frac.
const SUBJECT_FAMILIES = [
    { correct: '2(s - ut)/t^2', wrong: ['(s - ut)/(2t^2)', '(2s - ut)/t^2', '\\sqrt{2(s - ut)/t}'],
        stems: ['Make $a$ the subject of $s = ut + 0.5at^2$. Which is correct?',
            'Rearrange $s = ut + 0.5at^2$ to make $a$ the subject. Which is correct?',
            'Change the subject of $s = ut + 0.5at^2$ to $a$. Which is correct?'],
        worked: '$s - ut = \\frac{1}{2}at^2$, so $2(s - ut) = at^2$ and $a = \\frac{2(s - ut)}{t^2}$' },
    { correct: '\\sqrt{2E/m}', wrong: ['2E/m', '\\sqrt{E/(2m)}', '\\sqrt{2Em}'],
        stems: ['Make $v$ the subject of $E = 0.5mv^2$. Which is correct?',
            'Rearrange $E = 0.5mv^2$ to make $v$ the subject. Which is correct?',
            'Change the subject of $E = 0.5mv^2$ to $v$. Which is correct?'],
        worked: '$E = \\frac{1}{2}mv^2$, so $v^2 = \\frac{2E}{m}$ and $v = \\sqrt{\\frac{2E}{m}}$' },
    { correct: '(v - u)/a', wrong: ['v/a - u', 'a(v - u)', '(v + u)/a'],
        stems: ['Make $t$ the subject of $v = u + at$. Which is correct?',
            'Rearrange $v = u + at$ to make $t$ the subject. Which is correct?',
            'Change the subject of $v = u + at$ to $t$. Which is correct?'],
        worked: '$v - u = at$, so $t = \\frac{v - u}{a}$' },
];
function _genChangeSubjectMC(rng, diff) {
    if (diff !== 'Medium') return null;
    const fam = rc(rng, SUBJECT_FAMILIES);
    const q = mcq(rng, rc(rng, fam.stems), [fam.correct, ...fam.wrong].map(o => `$${o}$`));
    return { clue: q.clue, answer: q.answer, answerDisplay: q.answerDisplay, worked: fam.worked };
}

// ---- 5B S4: simultaneous equations in context (money), Hard (Path) ------------------------
// x is the price of a punnet of strawberries, y of blueberries (the simultaneous-equation key
// format "x=…,y=…"): p1·x + q1·y = T1 and p2·x + q2·y = T2, with prices in whole cents. Cents
// never end in 0, so every price prints to 2 d.p. without losing a digit.
const punnets = (n, fruit) => `$${n}$ punnet${n === 1 ? '' : 's'} of ${fruit}`;
const SIM_FRAMES = [
    (n, p1, q1, T1, p2, q2, T2) => `${n} buys ${punnets(p1, 'strawberries')} and ${punnets(q1, 'blueberries')} for ${T1}. `
        + `The next week, ${punnets(p2, 'strawberries')} and ${punnets(q2, 'blueberries')} cost ${T2}.`,
    (n, p1, q1, T1, p2, q2, T2) => `A café orders ${punnets(p1, 'strawberries')} and ${punnets(q1, 'blueberries')} for ${T1}. `
        + `Its second order is ${punnets(p2, 'strawberries')} and ${punnets(q2, 'blueberries')}, costing ${T2}.`,
    (n, p1, q1, T1, p2, q2, T2) => `At a market, ${punnets(p1, 'strawberries')} and ${punnets(q1, 'blueberries')} cost ${T1}, `
        + `while ${punnets(p2, 'strawberries')} and ${punnets(q2, 'blueberries')} cost ${T2}.`,
    (n, p1, q1, T1, p2, q2, T2) => `${n} spends ${T1} on ${punnets(p1, 'strawberries')} and ${punnets(q1, 'blueberries')}. `
        + `Later, ${n} spends ${T2} on ${punnets(p2, 'strawberries')} and ${punnets(q2, 'blueberries')}.`,
];
const SIM_ENDINGS = ['Let $x$ be the price of one punnet of strawberries and $y$ the price of one punnet of blueberries. Solve for $x$ and $y$.',
    'Find $x$ and $y$, the prices of one punnet of strawberries and one punnet of blueberries.'];
function _genSimultaneousMoney(rng, diff) {
    if (diff !== 'Hard') return null;
    for (let t = 0; t < 400; t++) {
        const sc = ri(rng, 50, 999), bc = ri(rng, 50, 999);          // cents, neither ends in 0
        if (sc % 10 === 0 || bc % 10 === 0) continue;
        const p1 = ri(rng, 1, 9), q1 = ri(rng, 1, 9), p2 = ri(rng, 1, 9), q2 = ri(rng, 1, 9);
        const det = p1 * q2 - p2 * q1;
        if (det === 0) continue;
        const T1 = p1 * sc + q1 * bc, T2 = p2 * sc + q2 * bc;       // cents, exact
        if (T1 > 50000 || T2 > 50000) continue;
        const frame = rc(rng, SIM_FRAMES);
        const clue = `${frame(pickName(rng), p1, q1, costTex(T1), p2, q2, costTex(T2))} ${rc(rng, SIM_ENDINGS)}`;
        // Eliminate y: multiply by q2 and q1 and subtract, giving det·x = T1·q2 − T2·q1 (in dollars).
        const rhs = (T1 * q2 - T2 * q1) / 100;
        const xD = money(sc / 100), yD = money(bc / 100);
        return { clue, answer: `x=${xD},y=${yD}`,
            answerDisplay: `$x = ${xD},\\ y = ${yD}$`,
            // Equal y coefficients: subtract the equations as given, no multiplying.
            worked: (q1 === q2
                ? `The $y$ terms match, so subtract the equations: $${numTex(p1 - p2, 'x')} = ${money((T1 - T2) / 100)}$, `
                : `Multiply by $${q2}$ and $${q1}$ to eliminate $y$, then subtract: $${numTex(det, 'x')} = ${money(rhs)}$, `)
                + (q1 === q2 && p1 - p2 === 1 ? `then substitute to get $y = ${yD}$` : `so $x = ${xD}$ and $y = ${yD}$`) };
    }
    return null;
}

// ---- 5A S3: alternate and co-interior angles with algebraic expressions -------------------
// Parallel lines, the two angles written as expressions in the pronumeral v.
// Medium: alternate angles are equal (multiple choice for v).
// Hard: co-interior angles sum to 180 (find the size of one of the angles).
function _linExpr(p, v, c) {
    return polyTex([{ c: p, v }, { c, v: '' }]);
}
// Three wrong values for a multiple-choice alternate-angle question, from the usual slips.
function _alternateDistractors(y0, p, q, c1, c2) {
    const pool = [];
    const add = (x) => { if (Number.isInteger(x) && x > 0 && x !== y0 && !pool.includes(x)) pool.push(x); };
    add((c1 + c2) / (p + q));      // adds instead of equating
    add((c1 - c2) / (p - q));      // sign slip
    add((c2 - c1) / (p + q));      // wrong denominator
    for (let k = 1; pool.length < 3 && k <= 6; k++) { add(y0 + k); add(y0 - k); }
    return pool.slice(0, 3);
}
function _genAlternateAlgebra(rng) {
    const v = rc(rng, ['x', 'y', 'a', 'm', 't']);
    for (let t = 0; t < 300; t++) {
        const y0 = ri(rng, 4, 20), p = ri(rng, 1, 8), q = ri(rng, 1, 8);
        if (p === q) continue;
        const c1 = ri(rng, 3, 35), c2 = c1 + (p - q) * y0;          // p·y0 + c1 = q·y0 + c2
        if (c2 < 3 || c2 > 60) continue;
        const A = p * y0 + c1;
        if (A < 15 || A > 160) continue;
        const wrong = _alternateDistractors(y0, p, q, c1, c2);
        if (wrong.length < 3) continue;
        // Each angle is written in brackets unless it is the factored form 5(y + 9).
        const e1 = `(${_linExpr(p, v, c1)})`;
        const factored = q > 1 && c2 % q === 0 && rng() < 0.5;
        const e2 = factored ? `${q}(${v} ${SIGN(c2 / q)} ${Math.abs(c2 / q)})` : `(${_linExpr(q, v, c2)})`;
        const wordings = [
            `Two parallel lines are cut by a transversal. The alternate angles are $${e1}$° and $${e2}$°. Find the value of $${v}$.`,
            `A transversal cuts two parallel lines. The alternate angles shown are $${e1}$° and $${e2}$°. Find $${v}$.`,
            `Parallel lines are crossed by a transversal, forming alternate angles of $${e1}$° and $${e2}$°. Find the value of $${v}$.`,
            `On parallel lines cut by a transversal, the alternate angles are $${e1}$° and $${e2}$°. Solve for $${v}$.`,
            `Two alternate angles formed by parallel lines and a transversal measure $${e1}$° and $${e2}$°. Find $${v}$.`,
            `Parallel lines and a transversal form alternate angles $${e1}$° and $${e2}$°. Find the value of $${v}$.`,
        ];
        const q2 = mcq(rng, rc(rng, wordings), [`$${y0}$`, ...wrong.map(w => `$${w}$`)]);
        const solve = Math.abs(p - q) === 1 ? `so $${v} = ${y0}$` : `so $${numTex(p - q, v)} = ${c2 - c1}$ and $${v} = ${y0}$`;
        return { clue: q2.clue, answer: q2.answer, answerDisplay: q2.answerDisplay,
            worked: `Alternate angles are equal: $${_linExpr(p, v, c1)} = ${_linExpr(q, v, c2)}$, ${solve}`,
            diagram: { type: 'parallel-transversal', a: A, angleType: 'alternate', labels: [`${e1}°`, `${e2}°`] } };
    }
    return null;
}
function _genCoInteriorAlgebra(rng) {
    const v = rc(rng, ['x', 'y', 'a', 'm', 't']);
    for (let t = 0; t < 300; t++) {
        const x0 = ri(rng, 6, 30), p = ri(rng, 1, 6), q = ri(rng, 1, 6), c1 = ri(rng, 5, 60);
        if (p === q) continue;                                       // the two expressions must differ
        const c2 = 180 - (p + q) * x0 - c1;                          // p·x0 + c1 + q·x0 + c2 = 180
        if (c2 < 5 || c2 > 120) continue;
        const A = p * x0 + c1;
        if (A < 10 || A > 170) continue;
        const e1 = `(${_linExpr(p, v, c1)})`, e2 = `(${_linExpr(q, v, c2)})`;
        const wordings = [
            `Two parallel lines are cut by a transversal. The co-interior angles are $${e1}$° and $${e2}$°. Find the size of the angle $${e1}$°.`,
            `A transversal cuts two parallel lines. The co-interior angles are $${e1}$° and $${e2}$°. Find the size of the angle $${e1}$°.`,
            `Parallel lines are cut by a transversal, giving co-interior angles $${e1}$° and $${e2}$°. Find the size of the angle $${e1}$°.`,
            `Co-interior angles between parallel lines are $${e1}$° and $${e2}$°. Find the size of the angle $${e1}$°.`,
            `On parallel lines cut by a transversal, the co-interior angles are $${e1}$° and $${e2}$°. Find the size of the angle $${e1}$°.`,
            `Two parallel lines are cut by a transversal, forming co-interior angles $${e1}$° and $${e2}$°. Calculate the size of the angle $${e1}$°.`,
        ];
        return { clue: rc(rng, wordings), answer: String(A), answerDisplay: `${A}°`,
            worked: `Co-interior angles sum to $180$°: $${numTex(p + q, v)} + ${c1 + c2} = 180$, so $${numTex(p + q, v)} = ${180 - c1 - c2}$ and $${v} = ${x0}$; the angle is $${p * x0} + ${c1} = ${A}$°`,
            diagram: { type: 'parallel-transversal', a: A, angleType: 'co-interior', labels: [`${e1}°`, `${e2}°`] } };
    }
    return null;
}
function _genAngleAlgebra(rng, diff) {
    if (diff === 'Medium') return _genAlternateAlgebra(rng);
    if (diff === 'Hard') return _genCoInteriorAlgebra(rng);
    return null;
}

export const EXAM_OPS = {
    'Equations': {
        'both-sides': { fn: _genBothSidesEasy, exclusive: false },
        'two-step': { fn: _genTwoStepEasy, exclusive: false },
        'substitution': { fn: _genSubstitutionSolve, exclusive: false },
        'fractions': { fn: _genFractionsTwoSided, exclusive: false },
        'inequalities': { fn: _genInequalityPath, exclusive: false },
        'change-subject': { fn: _genChangeSubjectMC, exclusive: false },
        'simultaneous': { fn: _genSimultaneousMoney, exclusive: false },
    },
    'Properties of Geometrical Figures': {
        'angles': { fn: _genAngleAlgebra, exclusive: false },
    },
    'Geometry': {
        'angles': { fn: _genAngleAlgebra, exclusive: false },
    },
};
