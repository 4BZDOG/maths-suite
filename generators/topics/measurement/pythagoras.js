// =============================================================
// generators/topics/measurement/pythagoras.js
// Pythagoras' Theorem: identify, hypotenuse, short side and triads.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3d).
// =============================================================

import { fixedHU, par, rc, ri } from '../../genUtils.js';
import { EASY_TRIPLES } from '../../shared/measurement.js';
import { pickOp } from '../../shared/opPicker.js';

// ---- Pythagoras' Theorem ----
// A fresh integer triple every call (Euclid's formula) instead of a fixed list
// of 8, plus several question families across 4 sub-ops:
//   'identify'   — state the theorem, or name the hypotenuse from a diagram.
//   'hypotenuse' — find c (rectangle diagonal, distance between points,
//                  two-step perimeter, irrational/rounded). Easy also has a
//                  context-free "square, add, root" warm-up.
//   'short-side' — find a or b (applied ladder, two-step area).
//   'triads'     — verify whether 3 given side lengths satisfy a²+b²=c².
// Fixed triples (a, b, c), a < b < c, each checked as a²+b²=c². Easy uses the
// first 13 (c ≤ 35); Medium uses all of them. Each triple is a distinct question,
// so a page can fill 12 without repeating a question.
const TRIPLES = [...EASY_TRIPLES, [9, 40, 41], [11, 60, 61], [16, 63, 65], [20, 48, 52], [28, 45, 53]];

function _pythagTriple(rng, maxM) {
    // m > n > 0 → a = m²−n², b = 2mn, c = m²+n² is always a Pythagorean triple.
    for (let t = 0; t < 30; t++) {
        const m = ri(rng, 2, maxM), n = ri(rng, 1, m - 1);
        let a = m * m - n * n, b = 2 * m * n;
        const c = m * m + n * n;
        if (a > b) { const tmp = a; a = b; b = tmp; }
        if (a >= 3 && b !== a) return [a, b, c];
    }
    return [3, 4, 5];
}

// 'identify': state the theorem as an equation, or name the hypotenuse from
// a (genuine) right-triangle diagram. No difficulty tiering — both are
// introductory, conceptual checks appropriate at any level.
function _genPythagIdentify(rng, diff) {
    if (diff === 'Medium') {
        // Name the hypotenuse from the vertex letters: it is the side joining the two vertices
        // that are not at the right angle.
        const [p, q, r] = rc(rng, [['P', 'Q', 'R'], ['A', 'B', 'C'], ['D', 'E', 'F'], ['K', 'L', 'M'], ['X', 'Y', 'Z'], ['S', 'T', 'U']]);
        const verts = [p, q, r];
        const ri0 = ri(rng, 0, 2);
        const right = verts[ri0];
        const hyp = verts.filter((_, i) => i !== ri0).join('');
        const tri = verts.join('');
        const ph = rc(rng, [
            `In triangle $${tri}$, the right angle is at $${right}$. Name the hypotenuse.`,
            `Triangle $${tri}$ has a right angle at $${right}$. Name the hypotenuse using two vertex letters.`,
            `In $\\triangle ${tri}$, $\\angle ${right} = 90$°. Name the side that is the hypotenuse.`,
            `A right-angled triangle $${tri}$ has its right angle at $${right}$. Give the hypotenuse, using two of its vertex letters.`,
        ]);
        return { clue: ph,
            answer: hyp, answerDisplay: hyp, noWorking: true,
            worked: `The right angle is at $${right}$, so the hypotenuse is the side opposite it, $${hyp}$.` };
    }
    if (diff === 'Hard') {
        // Rearrange the theorem to make a different side the subject, then evaluate it with the
        // other two sides given (reverse of the usual use). Numeric, so each clue is distinct.
        const [a, b, c] = _pythagTriple(rng, 5);
        // Each entry: [prompt, the value asked for, the rearranged formula, worked line]. The bold
        // answer prints the formula AND the value, because "make b² the subject, then find b" asks for both.
        const [ph, ans, formula, work, subj] = rc(rng, [
            [`Rearrange Pythagoras' theorem to make $a^2$ the subject, then find $a$ when $b = ${b}$ and $c = ${c}$.`, a,
                `a^2 = c^2 - b^2`, `$a^2 = c^2 - b^2 = ${c * c} - ${b * b} = ${a * a}$, so $a = ${a}$`, 'a'],
            [`Rearrange Pythagoras' theorem to make $b^2$ the subject, then find $b$ when $a = ${a}$ and $c = ${c}$.`, b,
                `b^2 = c^2 - a^2`, `$b^2 = c^2 - a^2 = ${c * c} - ${a * a} = ${b * b}$, so $b = ${b}$`, 'b'],
            [`Rearrange Pythagoras' theorem to make $c^2$ the subject, then find $c$ when $a = ${a}$ and $b = ${b}$.`, c,
                `c^2 = a^2 + b^2`, `$c^2 = a^2 + b^2 = ${a * a} + ${b * b} = ${c * c}$, so $c = ${c}$`, 'c'],
            [`Make $b$ the subject of Pythagoras' theorem, with $c$ the hypotenuse, then find $b$ when $a = ${a}$ and $c = ${c}$.`, b,
                `b = \\sqrt{c^2 - a^2}`, `$b = \\sqrt{c^2 - a^2} = \\sqrt{${c * c} - ${a * a}} = ${b}$`, 'b'],
            [`Make $a$ the subject of Pythagoras' theorem, with $c$ the hypotenuse, then find $a$ when $b = ${b}$ and $c = ${c}$.`, a,
                `a = \\sqrt{c^2 - b^2}`, `$a = \\sqrt{c^2 - b^2} = \\sqrt{${c * c} - ${b * b}} = ${a}$`, 'a'],
            [`Make $c$ the subject of Pythagoras' theorem, then find $c$ when $a = ${a}$ and $b = ${b}$.`, c,
                `c = \\sqrt{a^2 + b^2}`, `$c = \\sqrt{a^2 + b^2} = \\sqrt{${a * a} + ${b * b}} = ${c}$`, 'c'],
            [`Using Pythagoras' theorem, find $a$ when $b = ${b}$ and $c = ${c}$, rearranging to make $a^2$ the subject first.`, a,
                `a^2 = c^2 - b^2`, `$a^2 = c^2 - b^2 = ${c * c} - ${b * b} = ${a * a}$, so $a = ${a}$`, 'a'],
            [`Using Pythagoras' theorem, find $b$ when $a = ${a}$ and $c = ${c}$, rearranging to make $b^2$ the subject first.`, b,
                `b^2 = c^2 - a^2`, `$b^2 = c^2 - a^2 = ${c * c} - ${a * a} = ${b * b}$, so $b = ${b}$`, 'b'],
            [`Using Pythagoras' theorem, find $c$ when $a = ${a}$ and $b = ${b}$, rearranging to make $c^2$ the subject first.`, c,
                `c^2 = a^2 + b^2`, `$c^2 = a^2 + b^2 = ${a * a} + ${b * b} = ${c * c}$, so $c = ${c}$`, 'c'],
            [`Using Pythagoras' theorem with $c$ as the hypotenuse, make $b$ the subject, then find $b$ when $a = ${a}$ and $c = ${c}$.`, b,
                `b = \\sqrt{c^2 - a^2}`, `$b = \\sqrt{c^2 - a^2} = \\sqrt{${c * c} - ${a * a}} = ${b}$`, 'b'],
            [`Using Pythagoras' theorem with $c$ as the hypotenuse, make $a$ the subject, then find $a$ when $b = ${b}$ and $c = ${c}$.`, a,
                `a = \\sqrt{c^2 - b^2}`, `$a = \\sqrt{c^2 - b^2} = \\sqrt{${c * c} - ${b * b}} = ${a}$`, 'a'],
            [`Using Pythagoras' theorem, make $c$ the subject, then find $c$ when $a = ${a}$ and $b = ${b}$.`, c,
                `c = \\sqrt{a^2 + b^2}`, `$c = \\sqrt{a^2 + b^2} = \\sqrt{${a * a} + ${b * b}} = ${c}$`, 'c'],
        ]);
        // Both parts in the bold answer: the rearranged formula, then the value asked for.
        return { clue: ph, answer: String(ans), answerDisplay: `$${formula}$; $${subj} = ${ans}$`, worked: work };
    }
    if (rng() < 0.5) {
        const eqClue = rc(rng, [
            `State Pythagoras' theorem as an equation, using $a$ and $b$ for the two shorter sides and $c$ for the hypotenuse.`,
            `State Pythagoras' theorem using $a$ and $b$ for the shorter sides and $c$ for the hypotenuse.`,
            `State Pythagoras' theorem as an equation, where $c$ is the hypotenuse and $a$ and $b$ are the two shorter sides.`,
            `State Pythagoras' theorem in algebraic form, using $a$ and $b$ for the shorter sides and $c$ for the hypotenuse.`,
            `Write Pythagoras' theorem as an equation, with $c$ as the hypotenuse and $a$ and $b$ as the other two sides.`,
            `What is the equation of Pythagoras' theorem? Use $a$ and $b$ for the shorter sides and $c$ for the longest side.`,
        ]);
        return { clue: eqClue,
            answer: 'a²+b²=c²', answerDisplay: '$a^2 + b^2 = c^2$',
            worked: `Pythagoras' theorem: $a^2 + b^2 = c^2$.` };
    }
    // The triangle clue states its side lengths so each wording is a distinct question.
    const [a, b, c] = rc(rng, EASY_TRIPLES);
    const hypClue = rc(rng, [
        `The right-angled triangle shown has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. Which side is the hypotenuse?`,
        `A right-angled triangle has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. Which side is the hypotenuse?`,
        `Look at the right-angled triangle with sides $${a}$ cm, $${b}$ cm and $${c}$ cm. Which side is the hypotenuse?`,
        `Sides of $${a}$ cm, $${b}$ cm and $${c}$ cm form a right-angled triangle. Which side is the hypotenuse?`,
        `In a right-angled triangle with side lengths $${a}$ cm, $${b}$ cm and $${c}$ cm, which side is the hypotenuse?`,
        `Which side of this right-angled triangle, with sides $${a}$ cm, $${b}$ cm and $${c}$ cm, is the hypotenuse?`,
    ]);
    return { clue: hypClue,
        answer: `${c} cm`, answerDisplay: `$${c}$ cm (the hypotenuse)`,
        worked: `The hypotenuse is the longest side — the one opposite the right angle.`,
        diagram: { type: 'right-triangle', a, b, c, missing: null } };
}

// 'triads': verify a²+b²=c² for 3 given side lengths. Roughly half the time
// perturb c so a genuine "No" case exists too — always computed live, never
// assumed, so a wrong perturbation can never silently produce a false "Yes".
// No diagram: a right-angle diagram would visually assert the very fact
// (is this a right triangle?) the question asks the student to determine.
function _isTriangle(a, b, c) {
    const [p, q, r] = [a, b, c].sort((x, y) => x - y);
    return p + q > r;   // equal to the longest side means a flat line, not a triangle
}

function _genPythagTriad(rng, diff) {
    if (diff === 'Hard') {
        // Decimal side lengths in a context: scale a triple by a tenth-multiplier, so the check
        // needs the extra step of squaring decimals. Integers in tenths keep the test exact.
        const [a0, b0, c0] = _pythagTriple(rng, 4);
        const s = ri(rng, 1, 9);
        let A = a0 * s, B = b0 * s, C = c0 * s;
        if (rng() < 0.5) C += 1;                       // a 0.1 m near miss
        const f = (t) => fixedHU((t / 10), 1);
        const isTriad = A * A + B * B === C * C;
        const x = f(A), y = f(B), z = f(C);
        const triadClue = rc(rng, [
            `A builder checks a corner of a frame. The sides of the triangle are $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$. Using Pythagoras' theorem, is the corner a right angle?`,
            `A carpenter measures a triangular brace with sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$. Does it contain a right angle? Use Pythagoras' theorem.`,
            `A triangular garden bed has sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$. Check with Pythagoras' theorem whether one of its angles is a right angle.`,
            `Test whether a triangle with side lengths $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$, is right-angled, using Pythagoras' theorem.`,
            `A carpenter tests a triangle with sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$. Is it right-angled, according to Pythagoras' theorem?`,
            `Use Pythagoras' theorem to decide whether a triangle with side lengths $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$, has a right angle.`,
            `Check whether the sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$, of a triangle form a right-angled triangle by Pythagoras' theorem.`,
            `Does a triangle with sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$, have a right angle? Use Pythagoras' theorem to check.`,
            `A surveyor records sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$, for a triangle. Is it right-angled, by Pythagoras' theorem?`,
            `Use Pythagoras' theorem to test a triangle with sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$, for a right angle.`,
            `A gardener has a triangular plot with sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$. Does Pythagoras' theorem show a right angle?`,
            `Decide, with Pythagoras' theorem, whether a triangle with sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$, is right-angled.`,
        ]);
        const sq = (t) => fixedHU((t * t / 100), 2);
        return { clue: triadClue,
            answer: isTriad ? 'Yes' : 'No', answerDisplay: isTriad ? 'Yes' : 'No',
            worked: `$${x}^2 + ${y}^2 = ${fixedHU(((A * A + B * B) / 100), 2)}$ and $${z}^2 = ${sq(C)}$ — ${isTriad ? 'equal, so the corner is a right angle.' : 'not equal, so the corner is not a right angle.'}` };
    }

    // Easy: small triples, longest side last. Medium: the same check, but the three sides are
    // listed in a shuffled order, so the longest side has to be identified before comparing.
    let a, b, c;
    if (diff === 'Easy') {
        // Easy: sides at most 15. Half the time a Pythagorean triple, otherwise a near miss
        // with fresh whole numbers, so each question has its own sides.
        if (rng() < 0.5) [a, b, c] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]);
        else {
            // A near miss must still be a triangle (see _isTriangle), so redraw until it is.
            do { a = ri(rng, 3, 12); b = ri(rng, a + 1, 13); c = ri(rng, b + 1, 15); } while (!_isTriangle(a, b, c));
        }
    } else {
        [a, b, c] = _pythagTriple(rng, 5);
        // The +1 / +2 near miss keeps a triangle: (3, 4, 5) + 2 would be the flat 3, 4, 7.
        if (rng() < 0.5) { const bump = ri(rng, 1, 2); c += _isTriangle(a, b, c + bump) ? bump : 1; }
    }
    let sides = [a, b, c];
    if (diff === 'Medium') {
        for (let i = sides.length - 1; i > 0; i--) { const j = ri(rng, 0, i); [sides[i], sides[j]] = [sides[j], sides[i]]; }
    }
    const [s1, s2, s3] = sides;
    const [m1, m2, m3] = [a, b, c].sort((p, q) => p - q);       // independent of the listing order
    const isTriad = m1 * m1 + m2 * m2 === m3 * m3;
    const triadClue = rc(rng, [
        `Determine whether a triangle with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ satisfies Pythagoras' theorem (i.e. is $(${s1}, ${s2}, ${s3})$ a Pythagorean triad?).`,
        `Decide whether a triangle with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ is right-angled, using Pythagoras' theorem (i.e. is $(${s1}, ${s2}, ${s3})$ a Pythagorean triad?).`,
        `A triangle has sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$. Use Pythagoras' theorem to check whether it is right-angled (i.e. is $(${s1}, ${s2}, ${s3})$ a Pythagorean triad?).`,
        `Show whether the sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ form a right-angled triangle by checking if $(${s1}, ${s2}, ${s3})$ is a Pythagorean triad.`,
        `Check whether a triangle with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ satisfies Pythagoras' theorem: is $(${s1}, ${s2}, ${s3})$ a Pythagorean triad?`,
        `Is a triangle with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ right-angled? Justify your answer with Pythagoras' theorem, using $(${s1}, ${s2}, ${s3})$.`,
        `Does Pythagoras' theorem hold for sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$? Decide by checking whether $(${s1}, ${s2}, ${s3})$ is a Pythagorean triad.`,
        `Find out whether a triangle with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ is right-angled. Check whether $(${s1}, ${s2}, ${s3})$ is a Pythagorean triad.`,
        `Does a triangle with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ contain a right angle? Answer by testing $(${s1}, ${s2}, ${s3})$ against Pythagoras' theorem.`,
        `Could a triangle with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ be right-angled? Test $(${s1}, ${s2}, ${s3})$ with Pythagoras' theorem.`,
        `Decide, using Pythagoras' theorem, whether the triangle with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ is right-angled: is $(${s1}, ${s2}, ${s3})$ a Pythagorean triad?`,
        `Working with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$, decide whether the triangle is right-angled. Use Pythagoras' theorem and the triad $(${s1}, ${s2}, ${s3})$.`,
    ]);
    return { clue: triadClue,
        answer: isTriad ? 'Yes' : 'No', answerDisplay: isTriad ? 'Yes' : 'No',
        worked: `$${m1}^2 + ${m2}^2 = ${m1 * m1 + m2 * m2}$ and $${m3}^2 = ${m3 * m3}$ — ${isTriad ? 'equal, so it is a Pythagorean triad.' : 'not equal, so it is not a Pythagorean triad.'}` };
}

// Two numbers whose squares sum to a non-perfect-square, for the rounded
// "square, add, root" warm-up. Retries a bounded number of times rather than
// recursing, since a fallback pair is always available.
function _pythagRoundedPair(rng) {
    for (let t = 0; t < 20; t++) {
        const a = ri(rng, 2, 10), b = ri(rng, 2, 10);
        const root = Math.sqrt(a * a + b * b);
        if (!Number.isInteger(root)) return [a, b, root];
    }
    return [2, 3, Math.sqrt(13)];
}

// 'hypotenuse': find the hypotenuse, c = √(a²+b²). Easy also includes a
// context-free "square, add, root" warm-up (half exact, half needing
// rounding) before the triangle-context version.
function _genPythagHypotenuse(rng, diff) {
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            // Pure computation warm-up: no triangle framing, just the arithmetic
            // that finding a hypotenuse boils down to.
            if (rng() < 0.5) {
                const [a, b, c] = _pythagTriple(rng, 3);
                const ph = rc(rng, [
                    `Calculate $\\sqrt{${a}^2 + ${b}^2}$.`,
                    `Find the value of $\\sqrt{${a}^2 + ${b}^2}$.`,
                    `Square $${a}$ and $${b}$, add the results, then find the square root.`,
                ]);
                return { clue: ph, answer: String(c), answerDisplay: `${c}`,
                    worked: `$\\sqrt{${a}^2+${b}^2} = \\sqrt{${a * a + b * b}} = ${c}$` };
            }
            const [a, b, root] = _pythagRoundedPair(rng);
            const r = Math.round(root * 10) / 10;
            const ph = rc(rng, [
                `Calculate $\\sqrt{${a}^2 + ${b}^2}$, correct to 1 decimal place.`,
                `Find the value of $\\sqrt{${a}^2 + ${b}^2}$, correct to 1 decimal place.`,
                `Square $${a}$ and $${b}$, add the results, then find the square root, correct to 1 decimal place.`,
            ]);
            return { clue: ph, answer: String(r), answerDisplay: `${r}`,
                worked: `$\\sqrt{${a}^2+${b}^2} = \\sqrt{${a * a + b * b}} \\approx ${r}$` };
        }
        const [a, b, c] = _pythagTriple(rng, 3);
        return { clue: `Find the hypotenuse of a right-angled triangle with the two shorter sides $${a}\\text{ cm}$ and $${b}\\text{ cm}$.`,
            answer: String(c), answerDisplay: `$${c}\\text{ cm}$`,
            worked: `$c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}} = ${c}\\text{ cm}$`,
            diagram: { type: 'right-triangle', a, b, c, missing: 'c' } };
    }

    if (diff === 'Medium') {
        const [a, b, c] = _pythagTriple(rng, 4);
        const fam = ri(rng, 0, 2);
        if (fam === 0) {
            return { clue: `Find the hypotenuse of a right-angled triangle with the two shorter sides $${a}\\text{ cm}$ and $${b}\\text{ cm}$.`,
                answer: String(c), answerDisplay: `$${c}\\text{ cm}$`,
                worked: `$c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}} = ${c}\\text{ cm}$`,
                diagram: { type: 'right-triangle', a, b, c, missing: 'c' } };
        }
        if (fam === 1) {
            return { clue: `A rectangle is $${a}\\text{ cm}$ long and $${b}\\text{ cm}$ wide. Find the length of its diagonal.`,
                answer: String(c), answerDisplay: `$${c}\\text{ cm}$`,
                worked: `$d = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}} = ${c}\\text{ cm}$`,
                diagram: { type: 'right-triangle', a, b, c, missing: 'c' } };
        }
        // distance between two grid points whose offsets are the triple legs
        const x1 = ri(rng, -4, 2), y1 = ri(rng, -4, 2);
        const x2 = x1 + a, y2 = y1 + b;
        return { clue: `Use Pythagoras' theorem to find the distance between the points $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
            answer: String(c), answerDisplay: `$${c}$ units`,
            worked: `$d = \\sqrt{(${x2} - ${par(x1)})^2 + (${y2} - ${par(y1)})^2} = \\sqrt{${a}^2 + ${b}^2} = ${c}$`,
            diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true } };
    }

    // Hard: two-step perimeter, distance (larger offsets), irrational (rounded).
    const [a, b, c] = _pythagTriple(rng, 5);
    const fam = ri(rng, 0, 2);
    if (fam === 0) {
        const P = a + b + c;
        const ph = rc(rng, [
            `A right-angled triangle has shorter sides $${a}\\text{ cm}$ and $${b}\\text{ cm}$. Find its perimeter.`,
            `The two shorter sides of a right-angled triangle are $${a}\\text{ cm}$ and $${b}\\text{ cm}$. Calculate the perimeter.`,
        ]);
        return { clue: ph,
            answer: String(P), answerDisplay: `$${P}\\text{ cm}$`,
            worked: `$c = \\sqrt{${a}^2 + ${b}^2} = ${c}$, so $P = ${a} + ${b} + ${c} = ${P}\\text{ cm}$`,
            diagram: { type: 'right-triangle', a, b, c, missing: 'c' } };
    }
    if (fam === 1) {
        const x1 = ri(rng, -5, 1), y1 = ri(rng, -5, 1);
        const x2 = x1 + a, y2 = y1 + b;
        return { clue: `Use Pythagoras' theorem to find the distance between the points $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
            answer: String(c), answerDisplay: `$${c}$ units`,
            worked: `$d = \\sqrt{(${x2} - ${par(x1)})^2 + (${y2} - ${par(y1)})^2} = \\sqrt{${a}^2 + ${b}^2} = ${c}$`,
            diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true } };
    }
    // irrational hypotenuse, rounded to 1 dp
    const ia = ri(rng, 4, 12), ib = ri(rng, 4, 14);
    const hr = Math.round(Math.sqrt(ia * ia + ib * ib) * 10) / 10;
    const phIrr = rc(rng, [
        `A right-angled triangle has the two shorter sides $${ia}\\text{ cm}$ and $${ib}\\text{ cm}$. Find the hypotenuse, correct to 1 decimal place.`,
        `Two shorter sides of a right-angled triangle measure $${ia}\\text{ cm}$ and $${ib}\\text{ cm}$. Calculate the hypotenuse, correct to 1 decimal place.`,
    ]);
    return { clue: phIrr,
        answer: String(hr), answerDisplay: `$${hr}\\text{ cm}$`,
        worked: `$c = \\sqrt{${ia}^2 + ${ib}^2} = \\sqrt{${ia * ia + ib * ib}} \\approx ${hr}\\text{ cm}$`,
        diagram: { type: 'right-triangle', a: ia, b: ib, c: hr, missing: 'c' } };
}

// 'short-side': find a leg, b = √(c²-a²).
// Wordings for the Easy / Medium leg question: hypotenuse c, given shorter side a.
function _pythagLegClue(rng, a, c) {
    return rc(rng, [
        `A right-angled triangle has hypotenuse $${c}\\text{ cm}$ and one shorter side $${a}\\text{ cm}$. Find the length of the other side.`,
        `A right-angled triangle has a hypotenuse of $${c}\\text{ cm}$ and a shorter side of $${a}\\text{ cm}$. Find the length of the third side.`,
        `The hypotenuse of a right-angled triangle is $${c}\\text{ cm}$ and one of the shorter sides is $${a}\\text{ cm}$. Calculate the length of the other shorter side.`,
        `A right-angled triangle has hypotenuse $${c}\\text{ cm}$. One shorter side measures $${a}\\text{ cm}$. Find the length of the remaining side.`,
        `Find the missing shorter side of a right-angled triangle with hypotenuse $${c}\\text{ cm}$ and another shorter side of $${a}\\text{ cm}$.`,
        `A right-angled triangle has a hypotenuse of $${c}\\text{ cm}$. One shorter side is $${a}\\text{ cm}$. What is the length of the other shorter side?`,
        `Given a right-angled triangle with hypotenuse $${c}\\text{ cm}$ and a shorter side of $${a}\\text{ cm}$, find the other shorter side.`,
        `Find the unknown shorter side of a right-angled triangle whose hypotenuse is $${c}\\text{ cm}$ and whose other shorter side is $${a}\\text{ cm}$.`,
        `The hypotenuse of a right-angled triangle is $${c}\\text{ cm}$. A shorter side is $${a}\\text{ cm}$. Work out the other shorter side.`,
        `A right-angled triangle with a hypotenuse of $${c}\\text{ cm}$ has one shorter side of $${a}\\text{ cm}$. How long is its other shorter side?`,
        `In a right-angled triangle, the hypotenuse is $${c}\\text{ cm}$ and a shorter side is $${a}\\text{ cm}$. Find the other shorter side.`,
        `Using Pythagoras' theorem, find the shorter side of a right-angled triangle whose hypotenuse is $${c}\\text{ cm}$ and whose other shorter side is $${a}\\text{ cm}$.`,
    ]);
}

function _genPythagShortSide(rng, diff) {
    if (diff === 'Easy') {
        // Small Pythagorean triples (c at most 35), so Easy has enough distinct questions.
        const [a, b, c] = rc(rng, EASY_TRIPLES);
        return { clue: _pythagLegClue(rng, a, c),
            answer: String(b), answerDisplay: `$${b}\\text{ cm}$`,
            worked: `$b = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} = ${b}\\text{ cm}$`,
            diagram: { type: 'right-triangle', a, b, c, missing: 'b' } };
    }

    if (diff === 'Medium') {
        const [a, b, c] = rc(rng, TRIPLES);
        return { clue: _pythagLegClue(rng, a, c),
            answer: String(b), answerDisplay: `$${b}\\text{ cm}$`,
            worked: `$b = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} = ${b}\\text{ cm}$`,
            diagram: { type: 'right-triangle', a, b, c, missing: 'b' } };
    }

    // Hard: applied ladder problem, or a two-step area problem.
    const [a, b, c] = _pythagTriple(rng, 5);
    if (rng() < 0.5) {
        const ladderClue = rc(rng, [
            `A $${c}\\text{ m}$ ladder leans against a wall with its base $${a}\\text{ m}$ from the wall. How high up the wall does it reach?`,
            `A $${c}\\text{ m}$ ladder is placed against a wall, with its foot $${a}\\text{ m}$ from the base of the wall. How high up the wall does the top of the ladder reach?`,
            `The top of a $${c}\\text{ m}$ ladder rests against a vertical wall. The bottom of the ladder is $${a}\\text{ m}$ from the wall. How high up the wall is the top of the ladder?`,
            `A $${c}\\text{ m}$ ladder leans against a wall. Its base is $${a}\\text{ m}$ away from the wall. Find the height the ladder reaches up the wall.`,
            `A ladder $${c}\\text{ m}$ long rests against a wall, with its foot $${a}\\text{ m}$ from the wall. What height up the wall does it reach?`,
            `A ladder of length $${c}\\text{ m}$ is propped against a wall, $${a}\\text{ m}$ out from the base. Find how high up the wall it reaches.`,
        ]);
        return { clue: ladderClue,
            answer: String(b), answerDisplay: `$${b}\\text{ m}$`,
            worked: `$h = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} = ${b}\\text{ m}$`,
            diagram: { type: 'right-triangle', a, b, c, missing: 'b' } };
    }
    const A = a * b / 2;
    const areaClue = rc(rng, [
        `A right-angled triangle has hypotenuse $${c}\\text{ cm}$ and one shorter side $${a}\\text{ cm}$. Find its area.`,
        `A right-angled triangle has a hypotenuse of $${c}\\text{ cm}$ and a shorter side of $${a}\\text{ cm}$. Calculate its area.`,
        `Find the area of a right-angled triangle with hypotenuse $${c}\\text{ cm}$ and one shorter side $${a}\\text{ cm}$.`,
        `The hypotenuse of a right-angled triangle is $${c}\\text{ cm}$ and one shorter side is $${a}\\text{ cm}$. Determine the area of the triangle.`,
        `Work out the area of a right-angled triangle whose hypotenuse is $${c}\\text{ cm}$ and whose shorter side is $${a}\\text{ cm}$.`,
        `A right-angled triangle has a shorter side of $${a}\\text{ cm}$ and a hypotenuse of $${c}\\text{ cm}$. What is its area?`,
    ]);
    return { clue: areaClue,
        answer: String(A), answerDisplay: `$${A}\\text{ cm}^2$`,
        worked: `$b = \\sqrt{${c}^2 - ${a}^2} = ${b}$, so $A = \\tfrac{1}{2}\\times${a}\\times${b} = ${A}\\text{ cm}^2$`,
        diagram: { type: 'right-triangle', a, b, c, missing: 'b' } };
}

export function genPythagoras(rng, diff, allowedOps) {
    const wantIdentify   = allowedOps.includes('identify');
    const wantHypotenuse = allowedOps.includes('hypotenuse');
    const wantShortSide  = allowedOps.includes('short-side');
    const wantTriads     = allowedOps.includes('triads');
    if (!wantIdentify && !wantHypotenuse && !wantShortSide && !wantTriads) return null;

    const families = [];
    if (wantIdentify)   families.push('identify');
    if (wantHypotenuse) families.push('hypotenuse');
    if (wantShortSide)  families.push('short-side');
    if (wantTriads)      families.push('triads');
    const family = pickOp(rng, families);

    if (family === 'identify')    return _genPythagIdentify(rng, diff);
    if (family === 'triads')      return _genPythagTriad(rng, diff);
    if (family === 'hypotenuse')  return _genPythagHypotenuse(rng, diff);
    return _genPythagShortSide(rng, diff);
}
