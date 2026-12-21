// generators/exam/trigonometry.js — exam-style Trigonometry variants (see ./index.js).
// Right-angled triangle work from the Year 9 / 10 Core tasks: writing ratios, angles to the
// nearest minute, ladders and angles of depression, bearings, and (Path) 3D diagonals.

import { ri, rc, gcd, mcq, round, fixedHU } from '../genUtils.js';
import { nearHalf as onTie } from '../shared/number.js';
import { RAD } from '../shared/measurement.js';
import { firstOf } from '../shared/retry.js';

const DEG = 180 / Math.PI;
const PRIMITIVE = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37]];
// Side pronumerals: never h, b, o or a, which read as hypotenuse, base, opposite and adjacent.
const LETTERS = ['c', 'd', 'e', 'f', 'g', 'k', 'm', 'n', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z'];
const TOWNS = [['Bourke', 'Nyngan'], ['Dubbo', 'Cobar'], ['Gulgong', 'Mudgee'], ['Moree', 'Walgett']];
const pad2 = (n) => String(n).padStart(2, '0');
const pad3 = (n) => String(n).padStart(3, '0');
const frac = (n, d) => `\\frac{${n}}{${d}}`;
const squareFree = (n) => { for (let p = 2; p * p <= n; p++) if (n % (p * p) === 0) return false; return true; };

// sin θ = a/c with s = c² − a² squarefree, so cos θ = √s/c exactly and tan θ = a/√s.
const SURDS = [];
for (let c = 2; c <= 12; c++) for (let a = 1; a < c; a++) {
    const s = c * c - a * a;
    if (gcd(a, c) === 1 && s > 1 && squareFree(s)) SURDS.push({ a, c, s });
}

// Calls make() until it returns a question (it returns null on a tie or an out-of-range draw).
const attempt = firstOf(40);

// ── Write trig ratios (exclusive) ───────────────────────────────────────────

function trigRatios(rng, diff) {
    if (diff === 'Easy') return easyRatio(rng);
    if (diff === 'Medium') return mediumRatio(rng);
    return hardRatio(rng);
}

// Easy: the ratio of two labelled sides, from a diagram or from words.
function easyRatio(rng) {
    const [a, b, c] = rc(rng, PRIMITIVE);
    const k = ri(rng, 1, 3);
    const opp = a * k, adj = b * k, hyp = c * k;
    const which = rc(rng, ['sin', 'cos', 'tan']);
    const [num, den] = which === 'sin' ? [opp, hyp] : which === 'cos' ? [adj, hyp] : [opp, adj];
    const g = gcd(num, den);
    const n = num / g, d = den / g;
    const tex = `\\${which}\\theta`;
    const answerDisplay = `$${frac(n, d)}$`;
    const worked = `$${tex} = \\frac{${num}}{${den}} = ${frac(n, d)}$`;
    if (rng() < 0.5) {
        const clue = rc(rng, [
            `The angle marked ? is $\\theta$. Using the labelled sides, write $${tex}$ as a fraction in simplest form.`,
            `In the triangle, the angle marked ? is $\\theta$. Write $${tex}$ as a fraction in simplest form, using the labelled sides.`,
            `Using the labelled sides, find $${tex}$ as a fraction in simplest form. The angle marked ? is $\\theta$.`,
        ]);
        return { clue, answer: `${n}/${d}`, answerDisplay, worked,
            diagram: { type: 'right-triangle-trig', opp, adj, hyp, angle: null, missing: 'angle' } };
    }
    const sides = which === 'sin'
        ? `the side opposite $\\theta$ is $${opp}$ cm and the hypotenuse is $${hyp}$ cm`
        : which === 'cos'
            ? `the side adjacent to $\\theta$ is $${adj}$ cm and the hypotenuse is $${hyp}$ cm`
            : `the side opposite $\\theta$ is $${opp}$ cm and the side adjacent to $\\theta$ is $${adj}$ cm`;
    const clue = rc(rng, [
        `In a right-angled triangle, ${sides}. Write $${tex}$ as a fraction in simplest form.`,
        `Consider a right-angled triangle in which ${sides}. Find $${tex}$ as a fraction in simplest form.`,
    ]);
    return { clue, answer: `${n}/${d}`, answerDisplay, worked, diagram: null };
}

// Medium: pronumeral sides, which ratio equals opposite/hypotenuse (multiple choice).
function mediumRatio(rng) {
    let adjL, oppL, hypL;
    do {
        adjL = rc(rng, LETTERS); oppL = rc(rng, LETTERS); hypL = rc(rng, LETTERS);
    } while (new Set([adjL, oppL, hypL]).size < 3);
    const target = frac(oppL, hypL);
    const diagram = { type: 'right-triangle-trig', opp: oppL, adj: adjL, hyp: hypL, angle: null, missing: 'angle' };
    const labels = `the sides are labelled $${adjL}$, $${oppL}$ and $${hypL}$, where $${hypL}$ is the hypotenuse`;
    if (rng() < 0.5) {
        const stem = rc(rng, [
            `In the right-angled triangle, ${labels}, and the angle marked ? is $\\theta$. Which ratio equals $${target}$?`,
            `Consider a right-angled triangle in which ${labels}. The angle marked ? is $\\theta$. Which ratio equals $${target}$?`,
        ]);
        return { ...mcq(rng, stem, ['$\\sin\\theta$', '$\\cos\\theta$', '$\\tan\\theta$', `$${frac(adjL, oppL)}$`]),
            worked: `$\\sin\\theta = \\frac{${oppL}}{${hypL}}$ (opposite over hypotenuse)`, diagram };
    }
    // The other acute angle φ has ${oppL} as its adjacent side, so cos φ = ${oppL}/${hypL}.
    const stem = rc(rng, [
        `In the right-angled triangle, ${labels}, and the angle marked ? is $\\theta$. Let $\\varphi$ be the other acute angle. For $\\varphi$, which ratio equals $${target}$?`,
        `Consider a right-angled triangle in which ${labels}. The angle marked ? is $\\theta$, and $\\varphi$ is its other acute angle. Which ratio for $\\varphi$ equals $${target}$?`,
    ]);
    return { ...mcq(rng, stem, ['$\\cos\\varphi$', '$\\sin\\varphi$', '$\\tan\\varphi$', '$\\cos\\theta$']),
        worked: `$\\cos\\varphi = \\frac{${oppL}}{${hypL}}$ (adjacent over hypotenuse, for $\\varphi$)`, diagram };
}

// Hard: a ratio given, the other two found exactly, or a missing side found from a ratio.
function hardRatio(rng) {
    const r = rng();
    if (r < 0.4) {
        const [a, b, c] = rc(rng, PRIMITIVE);
        const clue = rc(rng, [
            `In a right-angled triangle, $\\sin\\theta = ${frac(a, c)}$, where $\\theta$ is acute. Find the exact values of $\\cos\\theta$ and $\\tan\\theta$.`,
            `Sketch a right-angled triangle with an acute angle $\\theta$ where $\\sin\\theta = ${frac(a, c)}$. Use Pythagoras to find $\\cos\\theta$ and $\\tan\\theta$ as fractions.`,
            `A right-angled triangle has an acute angle $\\theta$ with $\\sin\\theta = ${frac(a, c)}$. Work out the exact values of $\\cos\\theta$ and $\\tan\\theta$.`,
            `Given $\\sin\\theta = ${frac(a, c)}$ with $\\theta$ acute, find $\\cos\\theta$ and $\\tan\\theta$ as exact fractions.`,
        ]);
        return {
            clue, answer: `${b}/${c}, ${a}/${b}`,
            answerDisplay: `$\\cos\\theta = ${frac(b, c)}$, $\\tan\\theta = ${frac(a, b)}$`,
            worked: `Pythagoras gives the adjacent side $\\sqrt{${c}^2 - ${a}^2} = ${b}$, so $\\cos\\theta = ${frac(b, c)}$ and $\\tan\\theta = ${frac(a, b)}$`,
            diagram: null,
        };
    }
    if (r < 0.7) {
        const { a, c, s } = rc(rng, SURDS);
        const cosTex = frac(`\\sqrt{${s}}`, c);
        const tanTex = a === 1 ? frac(`\\sqrt{${s}}`, s) : frac(`${a}\\sqrt{${s}}`, s);
        const tanPlain = a === 1 ? `√${s}/${s}` : `${a}√${s}/${s}`;
        const clue = rc(rng, [
            `In a right-angled triangle, $\\sin\\theta = ${frac(a, c)}$, where $\\theta$ is acute. Find the exact values of $\\cos\\theta$ and $\\tan\\theta$, leaving surds in simplest form.`,
            `An acute angle $\\theta$ satisfies $\\sin\\theta = ${frac(a, c)}$. Find $\\cos\\theta$ and $\\tan\\theta$ exactly, using Pythagoras.`,
            `In a right-angled triangle, $\\sin\\theta = ${frac(a, c)}$ with $\\theta$ acute. Give $\\cos\\theta$ and $\\tan\\theta$ exactly, with surds simplified.`,
            `Where $\\theta$ is acute and $\\sin\\theta = ${frac(a, c)}$, find the exact value of $\\cos\\theta$ and of $\\tan\\theta$, leaving surds in simplest form.`,
        ]);
        return {
            clue, answer: `√${s}/${c}, ${tanPlain}`,
            answerDisplay: `$\\cos\\theta = ${cosTex}$, $\\tan\\theta = ${tanTex}$`,
            worked: `Pythagoras gives the adjacent side $\\sqrt{${c}^2 - ${a}^2} = \\sqrt{${s}}$, so $\\cos\\theta = ${cosTex}$ and $\\tan\\theta = ${tanTex}$`,
            diagram: null,
        };
    }
    // A ratio and the length of one side given: use the ratio to find the missing side exactly.
    const [a, b, c] = rc(rng, PRIMITIVE);
    const k = ri(rng, 2, 6);
    const which = rc(rng, ['sin', 'cos', 'tan']);
    let ratioTex, givenWord, givenLen, findWord, ans;
    if (which === 'sin') { ratioTex = frac(a, c); givenWord = 'hypotenuse'; givenLen = c * k; findWord = 'opposite'; ans = a * k; }
    else if (which === 'cos') { ratioTex = frac(b, c); givenWord = 'hypotenuse'; givenLen = c * k; findWord = 'adjacent'; ans = b * k; }
    else { ratioTex = frac(a, b); givenWord = 'adjacent'; givenLen = b * k; findWord = 'opposite'; ans = a * k; }
    const clue = rc(rng, [
        `In a right-angled triangle, $\\${which}\\theta = ${ratioTex}$ and the ${givenWord} side is $${givenLen}$ cm. Find the length of the ${findWord} side.`,
        `A right-angled triangle has $\\${which}\\theta = ${ratioTex}$ with ${givenWord} side $${givenLen}$ cm. Use the ratio to find the ${findWord} side.`,
        `In a right triangle, the ratio $\\${which}\\theta = ${ratioTex}$ holds. The ${givenWord} side is $${givenLen}$ cm. Calculate the length of the ${findWord} side.`,
        `A right-angled triangle has $\\${which}\\theta = ${ratioTex}$, and the ${givenWord} side is $${givenLen}$ cm. Find the ${findWord} side exactly, using the ratio.`,
    ]);
    return {
        clue, answer: String(ans), answerDisplay: `${ans} cm`,
        worked: `$\\text{${findWord}} = ${givenLen} \\times ${ratioTex} = ${ans}$ cm`,
        diagram: null,
    };
}

// ── Angles ──────────────────────────────────────────────────────────────────

// Decimal degrees to {d, m} whole minutes, or null on a rounding tie.
function toDM(deg) {
    if (onTie(deg * 60)) return null;
    const total = Math.round(deg * 60);
    return { d: Math.floor(total / 60), m: total % 60 };
}

// find-angle: Easy = all three sides given, to 1 d.p. Medium = two legs, nearest minute.
// Hard = joined right triangles: AC from Pythagoras, then cos ∠BAC, nearest minute (two steps).
function findAngleDM(rng, diff) {
    if (diff === 'Easy') return attempt(() => angleThreeSides(rng));
    if (diff === 'Medium') return attempt(() => legsAngle(rng));
    if (diff === 'Hard') return attempt(() => joinedAngle(rng));
    return null;
}

// Easy (8A S1): sides 5, 12, 13 (scaled) given; find the angle opposite the 12 side to 1 d.p.
function angleThreeSides(rng) {
    const [a, b, c] = rc(rng, PRIMITIVE);
    const k = ri(rng, 1, 5);
    const adj = a * k, opp = b * k, hyp = c * k;
    const th = Math.atan2(opp, adj) * DEG;
    if (onTie(th * 10)) return null;
    const v = fixedHU(round(th, 1), 1);
    const clue = rc(rng, [
        `A right-angled triangle has sides $${adj}$ cm, $${opp}$ cm and $${hyp}$ cm, where $${hyp}$ cm is the hypotenuse. Find the angle $\\theta$ opposite the $${opp}$ cm side, correct to 1 decimal place.`,
        `The sides of a right-angled triangle are $${adj}$ cm, $${opp}$ cm and $${hyp}$ cm, the longest being the hypotenuse. Find the angle $\\theta$ between the $${adj}$ cm side and the hypotenuse, correct to 1 decimal place.`,
        `A right triangle has legs $${adj}$ cm and $${opp}$ cm, and hypotenuse $${hyp}$ cm. Find the angle $\\theta$ opposite the $${opp}$ cm side, to 1 decimal place.`,
    ]);
    return {
        clue, answer: `${v}°`, answerDisplay: `$\\theta = ${v}$°`,
        worked: `$\\tan\\theta = \\frac{${opp}}{${adj}} \\Rightarrow \\theta \\approx ${v}$°`,
        diagram: { type: 'right-triangle-trig', opp, adj, hyp, angle: null, missing: 'angle' },
    };
}

// Medium: two legs given, tan, nearest minute.
function legsAngle(rng) {
    const o = ri(rng, 2, 30), a = ri(rng, 2, 30);
    const th = Math.atan2(o, a) * DEG;
    const dm = toDM(th);
    if (!dm || th < 8 || th > 82) return null;
    const clue = rc(rng, [
        `A right-angled triangle has opposite side $${o}$ cm and adjacent side $${a}$ cm. Find the angle $\\theta$ opposite the $${o}$ cm side, to the nearest minute.`,
        `Find the angle $\\theta$, to the nearest minute, in a right-angled triangle with opposite $${o}$ cm and adjacent $${a}$ cm.`,
        `A right triangle has legs $${o}$ cm and $${a}$ cm, with $\\theta$ opposite the $${o}$ cm leg. Calculate $\\theta$ in degrees and minutes, to the nearest minute.`,
    ]);
    return {
        clue, answer: `${dm.d}°${pad2(dm.m)}′`,
        answerDisplay: `$\\theta = ${dm.d}$°$${pad2(dm.m)}$′`,
        worked: `$\\tan\\theta = \\frac{${o}}{${a}} \\Rightarrow \\theta \\approx ${dm.d}$°$${pad2(dm.m)}$′`,
        diagram: { type: 'right-triangle-trig', opp: o, adj: a, hyp: null, angle: null, missing: 'angle' },
    };
}

// Hard (8A S4, joined triangles): ABCD has right angles at B and D, so AC is common to both
// right triangles. AC = √(AD² + DC²) from triangle ADC, then cos∠BAC = AB / AC (nearest minute).
function joinedAngle(rng) {
    const [a, b, c] = rc(rng, PRIMITIVE);
    const k = ri(rng, 1, 3);
    const AD = a * k, DC = b * k, AC = c * k;
    const AB = ri(rng, 1, AC - 1);
    const th = Math.acos(AB / AC) * DEG;
    if (th < 15 || th > 75) return null;
    const dm = toDM(th);
    if (!dm) return null;
    const clue = rc(rng, [
        `In quadrilateral $ABCD$, the angles $\\angle ABC$ and $\\angle ADC$ are right angles, with $AD = ${AD}$ cm, $DC = ${DC}$ cm and $AB = ${AB}$ cm. Find $\\angle BAC$ to the nearest minute.`,
        `$ABCD$ is a quadrilateral with right angles at $B$ and $D$. The sides are $AD = ${AD}$ cm, $DC = ${DC}$ cm and $AB = ${AB}$ cm. Calculate $\\angle BAC$ to the nearest minute.`,
    ]);
    return {
        clue, answer: `${dm.d}°${pad2(dm.m)}′`,
        answerDisplay: `$\\angle BAC = ${dm.d}$°$${pad2(dm.m)}$′`,
        worked: `$AC = \\sqrt{${AD}^2 + ${DC}^2} = ${AC}$ cm, so $\\cos\\angle BAC = \\frac{${AB}}{${AC}} \\Rightarrow \\angle BAC \\approx ${dm.d}$°$${pad2(dm.m)}$′`,
        // Without a figure the reader has to guess where B and D lie; AC is not labelled (it is the first step).
        diagram: { type: 'joined-right-triangles', AD, DC, AB, AC, unit: 'cm' },
    };
}

// ── Sides with an angle given in degrees and minutes ────────────────────────

function findSideDM(rng, diff) {
    if (diff === 'Medium') return rng() < 0.5 ? attempt(() => kiteHeight(rng)) : attempt(() => rearrangeMC(rng));
    if (diff === 'Hard') return attempt(() => ladderFoot(rng));
    return null;
}

// Medium: height = L sin θ.
function kiteHeight(rng) {
    const L = ri(rng, 30, 120), D = ri(rng, 20, 70), M = ri(rng, 1, 59);
    const h = L * Math.sin((D + M / 60) * RAD);
    if (onTie(h * 10)) return null;
    const hv = fixedHU(round(h, 1), 1);
    const clue = rc(rng, [
        `A kite is flown on a $${L}$ m string that makes an angle of $${D}$°$${pad2(M)}$′ with the ground. Find the height of the kite above the ground (to 1 d.p.).`,
        `A kite string is $${L}$ m long and makes an angle of $${D}$°$${pad2(M)}$′ with the ground. How high is the kite above the ground (to 1 d.p.)?`,
    ]);
    return { clue, answer: hv, answerDisplay: `${hv} m`,
        worked: `$h = ${L}\\sin(${D}°${pad2(M)}′) \\approx ${hv}$ m`, diagram: null };
}

// Medium, multiple choice (8A S3): which rearrangement of sin A = opposite / hypotenuse gives x.
// Distractors: multiplying instead of dividing, inverting the fraction, and using cos.
function rearrangeMC(rng) {
    const A = ri(rng, 20, 70);
    if (A === 45) return null;                       // sin 45° = cos 45°: two options would agree
    const L = ri(rng, 2, 30);                        // opposite side in cm (whole, so the options need no rounding)
    const Ls = String(L);
    const stem = rc(rng, [
        `In a right-angled triangle, $\\sin ${A}° = \\frac{${Ls}}{x}$, where $x$ is the hypotenuse in cm. Which expression correctly gives $x$?`,
        `The equation $\\sin ${A}° = \\frac{${Ls}}{x}$ comes from a right-angled triangle with hypotenuse $x$ cm. Which rearrangement is correct?`,
        `Solve $\\sin ${A}° = \\frac{${Ls}}{x}$ for $x$, where $x$ is the hypotenuse in cm. Which option is correct?`,
        `A right-angled triangle has hypotenuse $x$ cm and $\\sin ${A}° = \\frac{${Ls}}{x}$. Which rearrangement makes $x$ the subject?`,
        `Rearrange $\\sin ${A}° = \\frac{${Ls}}{x}$ to make $x$ the subject. Which option is correct?`,
    ]);
    const q = mcq(rng, stem, [
        `$x = ${Ls} \\div \\sin ${A}°$`,
        `$x = ${Ls} \\times \\sin ${A}°$`,
        `$x = \\sin ${A}° \\div ${Ls}$`,
        `$x = ${Ls} \\div \\cos ${A}°$`,
    ]);
    return { ...q, worked: `$\\sin ${A}° = \\frac{${Ls}}{x}$, so $x = \\frac{${Ls}}{\\sin ${A}°}$ (opposite over sine)`, diagram: null };
}

// Hard: adjacent = L cos θ (the foot of a ladder, from the wall).
function ladderFoot(rng) {
    const L = ri(rng, 5, 15), D = ri(rng, 35, 80), M = ri(rng, 1, 59);
    const w = L * Math.cos((D + M / 60) * RAD);
    if (onTie(w * 10)) return null;
    const wv = fixedHU(round(w, 1), 1);
    const clue = rc(rng, [
        `A ladder $${L}$ m long leans against a vertical wall and makes an angle of $${D}$°$${pad2(M)}$′ with the ground. How far is the foot of the ladder from the wall (to 1 d.p.)?`,
        `The foot of a $${L}$ m ladder rests on level ground at an angle of $${D}$°$${pad2(M)}$′ to the ground. Find the distance from the foot of the ladder to the wall (to 1 d.p.).`,
    ]);
    return { clue, answer: wv, answerDisplay: `${wv} m`,
        worked: `$d = ${L}\\cos(${D}°${pad2(M)}′) \\approx ${wv}$ m`, diagram: null };
}

// ── Applications: ladders, pipes, depression ────────────────────────────────

function applications(rng, diff) {
    if (diff === 'Medium') return rng() < 0.5 ? attempt(() => ladderWall(rng)) : attempt(() => slopingPipe(rng));
    if (diff === 'Hard') return rng() < 0.5 ? attempt(() => depressionDistance(rng)) : attempt(() => lighthouseSail(rng));
    return null;
}

// Medium: the angle between the ladder and the WALL (at the top): tan ψ = foot / height.
// Realistic ladders: the top is at least 1.75 times the foot's distance out from the wall, so the
// ladder makes at least about 60° with the ground and the foot is nearer the wall than the top.
function ladderWall(rng) {
    const d = ri(rng, 2, 10);
    const h = ri(rng, Math.ceil(1.75 * d), 25);
    const psi = Math.atan2(d, h) * DEG;
    if (psi < 5 || onTie(psi)) return null;
    const deg = Math.round(psi);
    const clue = rc(rng, [
        `A ladder rests against a vertical wall. Its foot is $${d}$ m from the wall and its top touches the wall $${h}$ m above the ground. Find the angle the ladder makes with the wall, to the nearest degree.`,
        `The foot of a ladder is $${d}$ m from a vertical wall, and the ladder reaches $${h}$ m up the wall. Calculate the angle between the ladder and the wall (nearest degree).`,
    ]);
    return { clue, answer: `${deg}°`, answerDisplay: `${deg}°`,
        worked: `$\\tan\\theta = \\frac{${d}}{${h}} \\Rightarrow \\theta \\approx ${deg}°$ (the angle at the top, between the ladder and the wall)`,
        diagram: null };
}

// Medium (8B S1): a pipe of L mm at a small angle of depression α; the drop between its ends is
// L sin α, to the nearest mm.
function slopingPipe(rng) {
    const L = ri(rng, 20, 60) * 250;                 // 5000 to 15000 mm
    const al = ri(rng, 1, 8);
    const drop = L * Math.sin(al * RAD);
    if (onTie(drop)) return null;
    const dInt = Math.round(drop);
    const clue = rc(rng, [
        `A pipe $${L}$ mm long slopes downwards at $${al}$° to the horizontal. How much lower is one end than the other, to the nearest mm?`,
        `A drainage pipe is $${L}$ mm long and is laid at a depression of $${al}$° from the horizontal. Find the vertical difference in height between its two ends, to the nearest mm.`,
        `A $${L}$ mm pipe runs straight down a slope at $${al}$° below the horizontal. How much deeper is its lower end than its upper end, to the nearest mm?`,
    ]);
    return { clue, answer: String(dInt), answerDisplay: `${dInt} mm`,
        worked: `$h = ${L}\\sin ${al}° \\approx ${dInt}$ mm`, diagram: null };
}

// Hard: one angle of depression from the top of a tower: distance = h / tan α (nearest metre).
// 45° is excluded (the distance would equal the tower's height), and so is any answer that
// equals the given height.
function depressionDistance(rng) {
    const h = ri(rng, 20, 120), al = ri(rng, 12, 60);
    if (al === 45) return null;
    const dex = h / Math.tan(al * RAD);
    if (onTie(dex) || dex < 20) return null;
    const dInt = Math.round(dex);
    if (dInt === h) return null;
    const clue = rc(rng, [
        `From the top of a $${h}$ m tower, the angle of depression to a boat is $${al}$°. How far is the boat from the base of the tower, to the nearest metre?`,
        `A $${h}$ m tower stands on level ground. From its top, a boat is seen at an angle of depression of $${al}$°. Find the horizontal distance from the base of the tower to the boat (nearest metre).`,
    ]);
    return {
        clue, answer: String(dInt), answerDisplay: `${dInt} m`,
        worked: `$d = \\frac{${h}}{\\tan ${al}°} \\approx ${dInt}$ m`,
        // The diagram's distance label is the answer itself (the geometry is only drawn to scale).
        diagram: { type: 'scene', kind: 'depression', height: h, dist: dInt, angle: al, missing: 'dist' },
    };
}

// Hard (8B S4, two depressions): from the top of a lighthouse of height h, a boat is at depression
// a1; it sails straight in until the depression is a2 (> a1). Distance sailed = h cot a1 − h cot a2.
function lighthouseSail(rng) {
    const h = ri(rng, 40, 200);
    const a1 = ri(rng, 10, 40), a2 = a1 + ri(rng, 5, 20);
    const dist = h / Math.tan(a1 * RAD) - h / Math.tan(a2 * RAD);
    if (onTie(dist * 10) || dist < 10) return null;
    const dv = fixedHU(round(dist, 1), 1);
    const clue = rc(rng, [
        `The top of a lighthouse is $${h}$ m above sea level. The angle of depression to a boat is $${a1}$°. The boat then sails straight towards the lighthouse until the angle of depression is $${a2}$°. How far does the boat sail, to 1 decimal place?`,
        `From the top of a $${h}$ m lighthouse, a boat is seen at an angle of depression of $${a1}$°. The boat sails directly towards the base until the angle of depression is $${a2}$°. Find the distance the boat sails (to 1 d.p.).`,
        `A lighthouse stands $${h}$ m above the water. A boat's angle of depression from the top changes from $${a1}$° to $${a2}$° as it sails straight in. How far has the boat sailed, correct to 1 decimal place?`,
    ]);
    return {
        clue, answer: dv, answerDisplay: `${dv} m`,
        worked: `$d = \\frac{${h}}{\\tan ${a1}°} - \\frac{${h}}{\\tan ${a2}°} \\approx ${dv}$ m`,
        diagram: null,
    };
}

// ── Bearings ────────────────────────────────────────────────────────────────

function bearings(rng, diff) {
    if (diff === 'Easy') return attempt(() => southMC(rng));
    if (diff === 'Medium') return rng() < 0.5 ? attempt(() => bearingComponent(rng)) : attempt(() => backBearing(rng));
    if (diff === 'Hard') return attempt(() => bearingCardinal(rng));
    return null;
}

// Easy, multiple choice (8B S3): a leg on a bearing θ between 90°T and 180°T is south-east. Its
// south component is d cos(180° − θ). Distractors: sin, tan and ÷cos.
function southMC(rng) {
    const d = ri(rng, 20, 300);
    const th = ri(rng, 100, 170);
    const A = 180 - th;                              // angle between the bearing and the south line
    if (A === 45) return null;                       // cos 45° = sin 45°: two options would agree
    const stem = rc(rng, [
        `A ship sails $${d}$ km on a bearing of $${pad3(th)}$°T from a harbour. Which expression gives how far south of the harbour the ship is?`,
        `A plane flies $${d}$ km on a bearing of $${pad3(th)}$°T from an airport. Which expression gives its distance south of the airport?`,
        `A car drives $${d}$ km on a bearing of $${pad3(th)}$°T from a town. Which expression gives how far south of the town it is?`,
        `From a starting point, a ship sails $${d}$ km on a bearing of $${pad3(th)}$°T. Which expression gives how far south of the start it is?`,
        `A plane flies $${d}$ km on a true bearing of $${pad3(th)}$°T. Which expression gives how far south of its starting point it ends up?`,
    ]);
    const q = mcq(rng, stem, [
        `$${d} \\cos ${A}°$`,
        `$${d} \\sin ${A}°$`,
        `$${d} \\tan ${A}°$`,
        `$${d} \\div \\cos ${A}°$`,
    ]);
    return {
        ...q,
        worked: `south $= ${d}\\cos(180°-${th}°) = ${d}\\cos ${A}°$`,
        diagram: { type: 'bearing', legs: [{ bearing: th, dist: d }], names: ['Start', 'End'], ask: 'south' },
    };
}

// Medium: travel d km on a true bearing θ; how far east/west (or north/south).
function bearingComponent(rng) {
    const d = ri(rng, 2, 30) * 10;
    const th = rc(rng, [40, 55, 65, 75, 110, 125, 140, 155, 200, 215, 235, 250, 290, 305, 320, 340]);
    const ask = rng() < 0.5 ? 'east' : 'north';
    const comp = ask === 'east' ? d * Math.sin(th * RAD) : d * Math.cos(th * RAD);
    const v = Math.abs(comp);
    if (onTie(v * 10)) return null;
    const vv = fixedHU(round(v, 1), 1);
    const dir = ask === 'east' ? (comp > 0 ? 'east' : 'west') : (comp > 0 ? 'north' : 'south');
    const clue = ask === 'east'
        ? rc(rng, [
            `A plane flies $${d}$ km on a bearing of $${pad3(th)}$°T from its starting point. How far east or west of the starting point is it? Give the distance to 1 decimal place and the direction.`,
            `A ship sails $${d}$ km on a bearing of $${pad3(th)}$°T from a harbour. Find how far east or west of the harbour the ship is. Give the distance to 1 decimal place and the direction.`,
        ])
        : rc(rng, [
            `A plane flies $${d}$ km on a bearing of $${pad3(th)}$°T from its starting point. How far north or south of the starting point is it? Give the distance to 1 decimal place and the direction.`,
            `A ship sails $${d}$ km on a bearing of $${pad3(th)}$°T from a harbour. Find how far north or south of the harbour the ship is. Give the distance to 1 decimal place and the direction.`,
        ]);
    return {
        clue, answer: vv, answerDisplay: `${vv} km ${dir}`,
        worked: `$${d} \\times |${ask === 'east' ? '\\sin' : '\\cos'}(${th}°)| \\approx ${vv}$ km ${dir}`,
        // The diagram draws the component asked for; its direction is the answer's compass point.
        diagram: { type: 'bearing', legs: [{ bearing: th, dist: d }], names: ['Start', 'End'], ask: dir },
    };
}

// Medium (8B S2, reverse bearing): the back bearing is θ + 180° (or θ − 180°).
function backBearing(rng) {
    const [from, to] = rc(rng, TOWNS);
    const th = ri(rng, 5, 355);
    if (th % 90 === 0) return null;
    const rev = th < 180 ? th + 180 : th - 180;
    const clue = rc(rng, [
        `${to} is on a true bearing of $${pad3(th)}$°T from ${from}. Find the true bearing of ${from} from ${to}.`,
        `From ${from}, ${to} lies on a bearing of $${pad3(th)}$°T. What is the bearing of ${from} from ${to}?`,
        `The true bearing of ${to} from ${from} is $${pad3(th)}$°T. Find the true bearing of ${from} from ${to}.`,
        `A surveyor at ${from} sights ${to} on a bearing of $${pad3(th)}$°T. Find the bearing of ${from} as seen from ${to}.`,
    ]);
    return {
        clue, answer: `${pad3(rev)}°T`, answerDisplay: `$${pad3(rev)}$°T`,
        worked: `$${th} ${th < 180 ? '+' : '-'} 180 = ${rev}$, so the bearing of ${from} from ${to} is $${pad3(rev)}$°T`,
        diagram: { type: 'bearing', legs: [{ bearing: th }], names: [from, to], back: true },
    };
}

// Hard: a north/south leg then an east/west leg (a right angle). Distance (Pythagoras) and
// true bearing from the start. Each leg is kept within what the traveller could cover.
const TRAVELLERS = [
    { who: 'hiker', verb: 'walks', cap: 40 },
    { who: 'cyclist', verb: 'rides', cap: 120 },
    { who: 'car', verb: 'drives', cap: 500 },
    { who: 'ship', verb: 'sails', cap: 600 },
    { who: 'plane', verb: 'flies', cap: 2000 },
];

function bearingCardinal(rng) {
    const t = rc(rng, TRAVELLERS);
    const [a, b, c] = rc(rng, PRIMITIVE.filter(([p, q]) => Math.max(p, q) <= t.cap));
    const k = ri(rng, 1, Math.floor(t.cap / Math.max(a, b)));
    const [dN, dE] = rng() < 0.5 ? [a * k, b * k] : [b * k, a * k];
    const b1 = rng() < 0.5 ? 0 : 180;
    const b2 = rng() < 0.5 ? 90 : 270;
    const E = dE * Math.sin(b2 * RAD), N = dN * Math.cos(b1 * RAD);
    const brg = (Math.atan2(E, N) * DEG + 360) % 360;
    if (onTie(brg)) return null;
    const bi = Math.round(brg);
    const dist = c * k;
    const clue = rc(rng, [
        `A ${t.who} ${t.verb} $${dN}$ km on a bearing of $${pad3(b1)}$°T, then ${t.verb} $${dE}$ km on a bearing of $${pad3(b2)}$°T. Find the straight-line distance from the start to the ${t.who} (nearest km), and its true bearing from the start (nearest degree).`,
        `A ${t.who} ${t.verb} $${dN}$ km on a bearing of $${pad3(b1)}$°T and then $${dE}$ km on a bearing of $${pad3(b2)}$°T. How far is the ${t.who} from the starting point (nearest km), and what is its bearing from the start (nearest degree)?`,
    ]);
    return {
        clue, answer: String(dist), answerDisplay: `$${dist}$ km, bearing $${pad3(bi)}$°T`,
        worked: `$d = \\sqrt{${dN}^2 + ${dE}^2} = ${dist}$ km; $\\tan\\alpha = \\frac{${dE}}{${dN}}$, so the bearing is $${pad3(bi)}$°T`,
        diagram: { type: 'bearing', legs: [{ bearing: b1, dist: dN }, { bearing: b2, dist: dE }], names: ['Start', 'B', 'Finish'], closing: true },
    };
}

// ── 3D diagonals (Path, Medium, 8A S2: reverse from an exact surd) ──────────

function spaceDiagonal(rng, diff) {
    if (diff !== 'Medium') return null;
    return rng() < 0.5 ? attempt(() => cubeEdge(rng)) : attempt(() => cuboidHeight(rng));
}

// The space diagonal of a cube of edge s is s√3, so the edge is the diagonal divided by √3.
function cubeEdge(rng) {
    const s = ri(rng, 2, 20);
    const clue = rc(rng, [
        `A cube has a space diagonal of $${s}\\sqrt{3}$ cm. Find the edge length of the cube, in cm.`,
        `The space diagonal of a cube is $${s}\\sqrt{3}$ cm long. Find the length of one edge of the cube.`,
        `A cube's space diagonal, joining two opposite vertices through the interior, is exactly $${s}\\sqrt{3}$ cm. What is its edge length?`,
    ]);
    return { clue, answer: String(s), answerDisplay: `${s} cm`,
        worked: `$s = \\frac{${s}\\sqrt{3}}{\\sqrt{3}} = ${s}$ cm (the diagonal is $s\\sqrt{3}$)`, diagram: null };
}

// Cuboid with base a × b and height h: the space diagonal is √(a² + b² + h²). Given the exact
// diagonal √N, find h. N is kept non-square so the diagonal stays a surd.
function cuboidHeight(rng) {
    const a = ri(rng, 1, 9), b = ri(rng, 1, 9), h = ri(rng, 1, 12);
    const N = a * a + b * b + h * h;
    if (Number.isInteger(Math.sqrt(N))) return null;
    const clue = rc(rng, [
        `A cuboid has a rectangular base $${a}$ cm by $${b}$ cm and height $h$ cm. Its space diagonal is $\\sqrt{${N}}$ cm. Find the height $h$, in cm.`,
        `A rectangular box has a base measuring $${a}$ cm by $${b}$ cm. Its height is $h$ cm, and its space diagonal is exactly $\\sqrt{${N}}$ cm. Find $h$.`,
        `The space diagonal of a cuboid with base $${a}$ cm by $${b}$ cm and height $h$ cm is $\\sqrt{${N}}$ cm. Calculate $h$.`,
    ]);
    return { clue, answer: String(h), answerDisplay: `${h} cm`,
        worked: `$h^2 = ${N} - ${a}^2 - ${b}^2 = ${h * h}$, so $h = ${h}$ cm`, diagram: null };
}

// ── Registry ────────────────────────────────────────────────────────────────

export const EXAM_OPS = {
    'Trigonometry': {
        'trig-ratios':  { fn: (rng, diff) => trigRatios(rng, diff), exclusive: true },
        'find-angle':   { fn: (rng, diff) => findAngleDM(rng, diff), exclusive: false },
        'find-side':    { fn: (rng, diff) => findSideDM(rng, diff), exclusive: false },
        'applications': { fn: (rng, diff) => applications(rng, diff), exclusive: false },
        'bearings':     { fn: (rng, diff) => bearings(rng, diff), exclusive: false },
        'trig-3d':      { fn: (rng, diff) => spaceDiagonal(rng, diff), exclusive: false },
    },
};
