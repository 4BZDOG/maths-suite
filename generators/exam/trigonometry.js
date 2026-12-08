// generators/exam/trigonometry.js — exam-style Trigonometry variants (see ./index.js).
// Right-angled triangle work from the Year 9 / 10 Core tasks: writing ratios, angles to the
// nearest minute, ladders and angles of depression, and bearings from two legs.

import { ri, rc, gcd, mcq, round } from '../genUtils.js';

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const PRIMITIVE = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37]];
const LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'k', 'm', 'n', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z'];
const pad2 = (n) => String(n).padStart(2, '0');
const pad3 = (n) => String(n).padStart(3, '0');
const frac = (n, d) => `\\frac{${n}}{${d}}`;
// A value within 0.02 of a half-unit could round either way under float error: skip it.
const onTie = (x) => Math.abs(x - Math.floor(x) - 0.5) < 0.02;
const squareFree = (n) => { for (let p = 2; p * p <= n; p++) if (n % (p * p) === 0) return false; return true; };

// sin θ = a/c with s = c² − a² squarefree, so cos θ = √s/c exactly and tan θ = a/√s.
const SURDS = [];
for (let c = 2; c <= 12; c++) for (let a = 1; a < c; a++) {
    const s = c * c - a * a;
    if (gcd(a, c) === 1 && s > 1 && squareFree(s)) SURDS.push({ a, c, s });
}

// Calls make() until it returns a question (it returns null on a tie or an out-of-range draw).
function attempt(make, tries = 40) {
    for (let t = 0; t < tries; t++) { const q = make(); if (q) return q; }
    return null;
}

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
    ]);
    return {
        clue, answer: String(ans), answerDisplay: `${ans} cm`,
        worked: `$\\text{${findWord}} = ${givenLen} \\times ${ratioTex} = ${ans}$ cm`,
        diagram: null,
    };
}

// ── Angles to the nearest minute ────────────────────────────────────────────

// Decimal degrees to {d, m} whole minutes, or null on a rounding tie.
function toDM(deg) {
    if (onTie(deg * 60)) return null;
    const total = Math.round(deg * 60);
    return { d: Math.floor(total / 60), m: total % 60 };
}

// find-angle (Medium): two legs given, tan. Hard: a shadow, sun's elevation.
function findAngleDM(rng, diff) {
    if (diff === 'Medium') return attempt(() => legsAngle(rng));
    if (diff === 'Hard') return attempt(() => shadowAngle(rng));
    return null;
}

function legsAngle(rng) {
    const o = ri(rng, 2, 30), a = ri(rng, 2, 30);
    const th = Math.atan2(o, a) * DEG;
    const dm = toDM(th);
    if (!dm || th < 8 || th > 82) return null;
    const clue = rc(rng, [
        `A right-angled triangle has opposite side $${o}$ cm and adjacent side $${a}$ cm. Find the angle $\\theta$ opposite the $${o}$ cm side, to the nearest minute.`,
        `Find the angle $\\theta$, to the nearest minute, in a right-angled triangle with opposite $${o}$ cm and adjacent $${a}$ cm.`,
        `A right triangle has legs $${o}$ cm and $${a}$ cm, with $\\theta$ opposite the $${o}$ cm leg. Calculate $\\theta$ in degrees and minutes.`,
    ]);
    return {
        clue, answer: `${dm.d}°${pad2(dm.m)}′`,
        answerDisplay: `$\\theta = ${dm.d}$°$${pad2(dm.m)}$′`,
        worked: `$\\tan\\theta = \\frac{${o}}{${a}} \\Rightarrow \\theta = ${dm.d}$°$${pad2(dm.m)}$′`,
        diagram: { type: 'right-triangle-trig', opp: o, adj: a, hyp: null, angle: null, missing: 'angle' },
    };
}

function shadowAngle(rng) {
    const h = ri(rng, 2, 30), s = ri(rng, 2, 30);
    const th = Math.atan2(h, s) * DEG;
    const dm = toDM(th);
    if (!dm || th < 8 || th > 82) return null;
    return {
        clue: `A $${h}$ m pole casts a shadow $${s}$ m long on level ground. Find the angle of elevation of the sun, $\\theta$, to the nearest minute.`,
        answer: `${dm.d}°${pad2(dm.m)}′`,
        answerDisplay: `$\\theta = ${dm.d}$°$${pad2(dm.m)}$′`,
        worked: `$\\tan\\theta = \\frac{${h}}{${s}} \\Rightarrow \\theta = ${dm.d}$°$${pad2(dm.m)}$′`,
        diagram: { type: 'right-triangle-trig', opp: h, adj: s, hyp: null, angle: null, missing: 'angle' },
    };
}

// ── Sides with an angle given in degrees and minutes ────────────────────────

function findSideDM(rng, diff) {
    if (diff === 'Medium') return attempt(() => kiteHeight(rng));
    if (diff === 'Hard') return attempt(() => ladderFoot(rng));
    return null;
}

// Medium: height = L sin θ.
function kiteHeight(rng) {
    const L = ri(rng, 30, 120), D = ri(rng, 20, 70), M = ri(rng, 1, 59);
    const h = L * Math.sin((D + M / 60) * RAD);
    if (onTie(h * 10)) return null;
    const hv = round(h, 1).toFixed(1);
    const clue = rc(rng, [
        `A kite is flown on a $${L}$ m string that makes an angle of $${D}$°$${pad2(M)}$′ with the ground. Find the height of the kite above the ground (to 1 d.p.).`,
        `A kite string is $${L}$ m long and makes an angle of $${D}$°$${pad2(M)}$′ with the ground. How high is the kite above the ground (to 1 d.p.)?`,
    ]);
    return { clue, answer: hv, answerDisplay: `${hv} m`,
        worked: `$h = ${L}\\sin(${D}°${pad2(M)}′) = ${hv}$ m`, diagram: null };
}

// Hard: adjacent = L cos θ (the foot of a ladder, from the wall).
function ladderFoot(rng) {
    const L = ri(rng, 5, 15), D = ri(rng, 35, 80), M = ri(rng, 1, 59);
    const w = L * Math.cos((D + M / 60) * RAD);
    if (onTie(w * 10)) return null;
    const wv = round(w, 1).toFixed(1);
    const clue = rc(rng, [
        `A ladder $${L}$ m long leans against a vertical wall and makes an angle of $${D}$°$${pad2(M)}$′ with the ground. How far is the foot of the ladder from the wall (to 1 d.p.)?`,
        `The foot of a $${L}$ m ladder rests on level ground at an angle of $${D}$°$${pad2(M)}$′ to the ground. Find the distance from the foot of the ladder to the wall (to 1 d.p.).`,
    ]);
    return { clue, answer: wv, answerDisplay: `${wv} m`,
        worked: `$d = ${L}\\cos(${D}°${pad2(M)}′) = ${wv}$ m`, diagram: null };
}

// ── Applications: ladder against a wall, angle of depression ────────────────

function applications(rng, diff) {
    if (diff === 'Medium') return attempt(() => ladderWall(rng));
    if (diff === 'Hard') return attempt(() => depressionDistance(rng));
    return null;
}

// Medium: the angle between the ladder and the WALL (at the top): tan θ = foot / height.
function ladderWall(rng) {
    const d = ri(rng, 2, 15), h = ri(rng, 3, 25);
    const psi = Math.atan2(d, h) * DEG;
    if (psi < 8 || psi > 82 || onTie(psi)) return null;
    const deg = Math.round(psi);
    const clue = rc(rng, [
        `A ladder rests against a vertical wall. Its foot is $${d}$ m from the wall and its top touches the wall $${h}$ m above the ground. Find the angle the ladder makes with the wall, to the nearest degree.`,
        `The foot of a ladder is $${d}$ m from a vertical wall, and the ladder reaches $${h}$ m up the wall. Calculate the angle between the ladder and the wall (nearest degree).`,
    ]);
    return { clue, answer: `${deg}°`, answerDisplay: `${deg}°`,
        worked: `$\\tan\\theta = \\frac{${d}}{${h}} \\Rightarrow \\theta = ${deg}°$ (the angle at the top, between the ladder and the wall)`,
        diagram: null };
}

// Hard: one angle of depression from the top of a tower: distance = h / tan α (nearest metre).
function depressionDistance(rng) {
    const h = ri(rng, 20, 120), al = ri(rng, 12, 45);
    const dex = h / Math.tan(al * RAD);
    if (onTie(dex) || dex < 20) return null;
    const dInt = Math.round(dex);
    const clue = rc(rng, [
        `From the top of a $${h}$ m tower, the angle of depression to a boat is $${al}$°. How far is the boat from the base of the tower, to the nearest metre?`,
        `A $${h}$ m tower stands on level ground. From its top, a boat is seen at an angle of depression of $${al}$°. Find the horizontal distance from the base of the tower to the boat (nearest metre).`,
    ]);
    return {
        clue, answer: String(dInt), answerDisplay: `${dInt} m`,
        worked: `$d = \\frac{${h}}{\\tan ${al}°} = ${dInt}$ m`,
        // The diagram's distance label is the answer itself (the geometry is only drawn to scale).
        diagram: { type: 'scene', kind: 'depression', height: h, dist: dInt, angle: al, missing: 'dist' },
    };
}

// ── Bearings ────────────────────────────────────────────────────────────────

function bearings(rng, diff) {
    if (diff === 'Medium') return attempt(() => bearingComponent(rng));
    if (diff === 'Hard') return attempt(() => bearingCardinal(rng));
    return null;
}

// Medium: travel d km on a true bearing θ; how far east/west (or north/south).
function bearingComponent(rng) {
    const d = ri(rng, 2, 30) * 10;
    const th = rc(rng, [40, 55, 65, 75, 110, 125, 140, 155, 200, 215, 235, 250, 290, 305, 320, 340]);
    const ask = rng() < 0.5 ? 'east' : 'north';
    const comp = ask === 'east' ? d * Math.sin(th * RAD) : d * Math.cos(th * RAD);
    const v = Math.abs(comp);
    if (onTie(v * 10)) return null;
    const vv = round(v, 1).toFixed(1);
    const dir = ask === 'east' ? (comp > 0 ? 'east' : 'west') : (comp > 0 ? 'north' : 'south');
    const clue = ask === 'east'
        ? rc(rng, [
            `A plane flies $${d}$ km on a bearing of $${pad3(th)}$°T from its starting point. How far east or west of the starting point is it? Give the distance to 1 decimal place and the direction.`,
            `A yacht sails $${d}$ km on a bearing of $${pad3(th)}$°T from a harbour. Find how far east or west of the harbour the yacht is. Give the distance to 1 decimal place and the direction.`,
        ])
        : rc(rng, [
            `A plane flies $${d}$ km on a bearing of $${pad3(th)}$°T from its starting point. How far north or south of the starting point is it? Give the distance to 1 decimal place and the direction.`,
            `A yacht sails $${d}$ km on a bearing of $${pad3(th)}$°T from a harbour. Find how far north or south of the harbour the yacht is. Give the distance to 1 decimal place and the direction.`,
        ]);
    return {
        clue, answer: vv, answerDisplay: `${vv} km ${dir}`,
        worked: `$${d} \\times ${ask === 'east' ? '\\sin' : '\\cos'}(${th}°) = ${vv}$ km ${dir}`,
        diagram: { type: 'bearing', legs: [{ bearing: th, dist: d }], names: ['Start', 'End'], ask },
    };
}

// Hard: a north/south leg then an east/west leg (a right angle). Distance (Pythagoras) and
// true bearing from the start. The answer field holds the exact distance; the bearing is
// printed in answerDisplay and the worked line.
function bearingCardinal(rng) {
    const [a, b, c] = rc(rng, PRIMITIVE);
    const k = ri(rng, 10, 50);
    const [dN, dE] = rng() < 0.5 ? [a * k, b * k] : [b * k, a * k];
    const b1 = rng() < 0.5 ? 0 : 180;
    const b2 = rng() < 0.5 ? 90 : 270;
    const E = dE * Math.sin(b2 * RAD), N = dN * Math.cos(b1 * RAD);
    const brg = (Math.atan2(E, N) * DEG + 360) % 360;
    if (onTie(brg)) return null;
    const bi = Math.round(brg);
    const dist = c * k;
    const clue = rc(rng, [
        `A ship sails $${dN}$ km on a bearing of $${pad3(b1)}$°T, then sails $${dE}$ km on a bearing of $${pad3(b2)}$°T. Find the straight-line distance from the start to the ship (nearest km), and its true bearing from the start (nearest degree).`,
        `A hiker walks $${dN}$ km on a bearing of $${pad3(b1)}$°T and then $${dE}$ km on a bearing of $${pad3(b2)}$°T. Find how far the hiker is from the starting point (nearest km) and the bearing of the hiker from the start (nearest degree).`,
    ]);
    return {
        clue, answer: String(dist), answerDisplay: `$${dist}$ km, bearing $${pad3(bi)}$°T`,
        worked: `$d = \\sqrt{${dN}^2 + ${dE}^2} = ${dist}$ km; $\\tan\\alpha = \\frac{${dE}}{${dN}}$, so the bearing is $${pad3(bi)}$°T`,
        diagram: { type: 'bearing', legs: [{ bearing: b1, dist: dN }, { bearing: b2, dist: dE }], names: ['Start', 'B', 'Finish'], closing: true },
    };
}

// ── Registry ────────────────────────────────────────────────────────────────

export const EXAM_OPS = {
    'Trigonometry': {
        'trig-ratios':  { fn: (rng, diff) => trigRatios(rng, diff), exclusive: true },
        'find-angle':   { fn: (rng, diff) => findAngleDM(rng, diff), exclusive: false },
        'find-side':    { fn: (rng, diff) => findSideDM(rng, diff), exclusive: false },
        'applications': { fn: (rng, diff) => applications(rng, diff), exclusive: false },
        'bearings':     { fn: (rng, diff) => bearings(rng, diff), exclusive: false },
    },
};
