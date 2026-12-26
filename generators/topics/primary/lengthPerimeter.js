// =============================================================
// generators/topics/primary/lengthPerimeter.js
// Length and perimeter for Stages 1 to 3: measuring with informal units and a ruler, comparing and
// converting lengths (cm and m in Stage 1, mm in Stage 2, km and decimals in Stage 3), and
// perimeter (Stages 2 and 3) by counting, adding sides and working back from a total, and halves,
// quarters and eighths of a length (Stage 1, written in fractionsPrimary.js). The focus
// area this answers: Geometric measure, in each stage.
// =============================================================

import { ri, rc } from '../../genUtils.js';
import { primaryGenerator, shuffled, andList, fmt } from '../../shared/primary.js';
import { blob, gridPerimeter } from '../../shared/primaryGrid.js';
import { fractionLength } from './fractionsPrimary.js';
import { position, angles } from './positionAngles.js';

const who = (rng) => rc(rng, ['Ava', 'Leo', 'Isla', 'Kai', 'Mia', 'Ravi', 'Zoe', 'Finn', 'Noor', 'Jack']);
const u = (name) => `\\text{ ${name}}`;
const len = (n, unit) => ({ answer: String(n), answerDisplay: `${fmtPlain(n)} ${unit}`, unit });
const fmtPlain = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');
// A decimal without float noise: 2.5000000001 → 2.5.
const dec = (x) => Math.round(x * 1000) / 1000;
const decTex = (x) => fmt(dec(x));

const ruler = (to, from, end, kind, mm = false) => ({ type: 'ruler', essential: true, to, mm, object: { from, to: end, kind } });
const clips = (n, kind = 'ribbon') => ({ type: 'ruler', essential: true, blocks: n, object: { kind } });
const OBJECTS = [['pencil', 'pencil'], ['ribbon', 'ribbon'], ['nail', 'nail'], ['crayon', 'pencil'], ['strip of paper', 'ribbon']];

// ─── Length ──────────────────────────────────────────────────────────────────
const lengthS1 = {
    Easy: [
        (rng) => { const [name, kind] = rc(rng, OBJECTS), n = ri(rng, 3, 14); return { clue: `How long is the ${name}?`, ...len(n, 'cm'), diagram: ruler(15, 0, n, kind), worked: `It starts at $0$ and ends at $${n}$: $${n}${u('cm')}$` }; },
        (rng) => { const n = ri(rng, 3, 9), [name, kind] = rc(rng, [['ribbon', 'ribbon'], ['pencil', 'pencil'], ['strip of paper', 'ribbon']]); return { clue: `How many paper clips long is the ${name}?`, answer: String(n), diagram: clips(n, kind), worked: `Count the paper clips laid end to end: $${n}$` }; },
        (rng) => { const [a, b] = shuffled(rng, [ri(rng, 12, 49), ri(rng, 51, 95)]); return { clue: `Which is longer: a $${a}${u('cm')}$ ribbon or a $${b}${u('cm')}$ ribbon?`, ...len(Math.max(a, b), 'cm'), answerDisplay: `The ${Math.max(a, b)} cm ribbon`, worked: `$${Math.max(a, b)} > ${Math.min(a, b)}$` }; },
        (rng) => { const [thing, unit] = rc(rng, [['a classroom', 'm'], ['a pencil', 'cm'], ['a swimming pool', 'm'], ['a book', 'cm'], ['a soccer field', 'm'], ['an ant', 'cm'], ['a bus', 'm'], ['a spoon', 'cm']]); return { clue: `Would you measure the length of ${thing} in centimetres or metres?`, answer: unit === 'm' ? 'Metres' : 'Centimetres', worked: unit === 'm' ? 'It is long, so metres make sense' : 'It is short, so centimetres make sense' }; },
        (rng) => { const ns = shuffled(rng, [ri(rng, 10, 30), ri(rng, 31, 60), ri(rng, 61, 99)]); return { clue: `Order these lengths from shortest to longest: $${ns.join('\\text{ cm},\\ ')}\\text{ cm}$.`, answer: [...ns].sort((a, b) => a - b).join(', '), answerDisplay: [...ns].sort((a, b) => a - b).map(n => `${n} cm`).join(', '), worked: `$${[...ns].sort((a, b) => a - b).join(' < ')}$` }; },
        (rng) => { const a = ri(rng, 10, 45), b = ri(rng, 10, 45); return { clue: `A $${a}${u('cm')}$ stick and a $${b}${u('cm')}$ stick are laid end to end. How long are they together?`, ...len(a + b, 'cm'), worked: `$${a} + ${b} = ${a + b}${u('cm')}$` }; },
    ],
    Medium: [
        (rng) => { const [name, kind] = rc(rng, OBJECTS), s = ri(rng, 1, 5), n = ri(rng, 3, 9); return { clue: `The ${name} does not start at $0$. How long is it?`, ...len(n, 'cm'), diagram: ruler(15, s, s + n, kind), worked: `It goes from $${s}$ to $${s + n}$: $${s + n} - ${s} = ${n}${u('cm')}$` }; },
        (rng) => { const a = ri(rng, 20, 90), b = ri(rng, 10, a - 3); return { clue: `Ribbon A is $${a}${u('cm')}$ long and ribbon B is $${b}${u('cm')}$ long. How much longer is ribbon A?`, ...len(a - b, 'cm'), worked: `$${a} - ${b} = ${a - b}${u('cm')}$` }; },
        (rng) => { const m = ri(rng, 2, 9); return { clue: `How many centimetres are in $${m}$ metres?`, ...len(100 * m, 'cm'), worked: `$1$ metre is $100${u('cm')}$, so $${m} \\times 100 = ${100 * m}${u('cm')}$` }; },
        (rng) => { const k = rc(rng, [2, 3, 5]), n = ri(rng, 3, 8); return { clue: `Each paper clip is $${k}${u('cm')}$ long. A ribbon is $${n}$ paper clips long. How long is the ribbon in centimetres?`, ...len(k * n, 'cm'), worked: `$${n}$ lots of $${k}${u('cm')}$: $${n} \\times ${k} = ${k * n}${u('cm')}$` }; },
        (rng) => { const a = 100 + ri(rng, 1, 9) * 10, b = ri(rng, 60, 99); return { clue: `Which is longer: $1$ metre and $${a - 100}$ centimetres, or $${b}$ centimetres?`, answer: '1 m', answerDisplay: `1 m ${a - 100} cm`, worked: `$1$ m $${a - 100}$ cm is $${a}${u('cm')}$, and $${a} > ${b}$` }; },
        (rng) => { const n = rc(rng, [20, 25, 50]); return { clue: `How many pieces $${n}${u('cm')}$ long can be cut from a $1$ metre ribbon?`, answer: String(100 / n), worked: `$100 \\div ${n} = ${100 / n}$` }; },
    ],
    Hard: [
        (rng) => { const k = rc(rng, [2, 4]); return { clue: `A $1$ metre ribbon is cut into $${k}$ equal pieces. How long is each piece in centimetres?`, ...len(100 / k, 'cm'), worked: `$100 \\div ${k} = ${100 / k}${u('cm')}$` }; },
        (rng) => { const a = ri(rng, 70, 99), b = 100 + ri(rng, 5, 40), p = who(rng), q = who(rng); if (p === q) return null; return { clue: `${p} jumped $${a}${u('cm')}$. ${q} jumped $1$ metre and $${b - 100}$ centimetres. Who jumped further, and by how much?`, answer: `${q}, ${b - a}`, answerDisplay: `${q}, by ${b - a} cm`, worked: `$1$ m $${b - 100}$ cm $= ${b}${u('cm')}$, and $${b} - ${a} = ${b - a}${u('cm')}$` }; },
        (rng) => { const s = ri(rng, 1, 4), n = ri(rng, 4, 9), p = who(rng); return { clue: `${p} measured a pencil and read $${s + n}${u('cm')}$ at its end, but the pencil started at the $${s}$ mark. How long is the pencil really?`, ...len(n, 'cm'), worked: `$${s + n} - ${s} = ${n}${u('cm')}$` }; },
        (rng) => { const m = ri(rng, 1, 3), c = ri(rng, 5, 95); return { clue: `A table is $${m}$ metre${m > 1 ? 's' : ''} and $${c}$ centimetres long. How long is it in centimetres?`, ...len(100 * m + c, 'cm'), worked: `$${m} \\times 100 + ${c} = ${100 * m + c}${u('cm')}$` }; },
        (rng) => { const a = ri(rng, 3, 8), b = ri(rng, a + 2, 13), [n1, k1] = rc(rng, [['pencil', 'pencil'], ['crayon', 'pencil']]); return { clue: `The ${n1} on the ruler is the first one. A second ${n1} is $${b}${u('cm')}$ long. How much longer is the second one?`, ...len(b - a, 'cm'), diagram: ruler(14, 0, a, k1), worked: `The first is $${a}${u('cm')}$: $${b} - ${a} = ${b - a}${u('cm')}$` }; },
        (rng) => { const ns = [ri(rng, 20, 45), ri(rng, 20, 45), ri(rng, 20, 45)], t = ns.reduce((s, x) => s + x, 0); return { clue: `Three ribbons are $${ns[0]}${u('cm')}$, $${ns[1]}${u('cm')}$ and $${ns[2]}${u('cm')}$ long. Is that more or less than $1$ metre altogether, and by how much?`, answer: `${t > 100 ? 'More' : 'Less'}, ${Math.abs(t - 100)}`, answerDisplay: t === 100 ? 'Exactly 1 m' : `${t > 100 ? 'More' : 'Less'}, by ${Math.abs(t - 100)} cm`, worked: `$${ns.join(' + ')} = ${t}${u('cm')}$, and $1$ m $= 100${u('cm')}$` }; },
    ],
};

const lengthS2 = {
    Easy: [
        (rng) => { const [name, kind] = rc(rng, OBJECTS), mm = ri(rng, 25, 95); if (mm % 10 === 0) return null; return { clue: `How long is the ${name}, in millimetres?`, ...len(mm, 'mm'), diagram: ruler(10, 0, mm / 10, kind, true), worked: `$${Math.floor(mm / 10)}$ cm and $${mm % 10}$ more millimetres: $${mm}${u('mm')}$` }; },
        (rng) => { const c = ri(rng, 2, 30); return { clue: `How many millimetres are in $${c}${u('cm')}$?`, ...len(10 * c, 'mm'), worked: `$1${u('cm')} = 10${u('mm')}$, so $${c} \\times 10 = ${10 * c}${u('mm')}$` }; },
        (rng) => { const m = ri(rng, 2, 15); return { clue: `How many centimetres are in $${m}${u('m')}$?`, ...len(100 * m, 'cm'), worked: `$1${u('m')} = 100${u('cm')}$, so $${m} \\times 100 = ${fmt(100 * m)}${u('cm')}$` }; },
        (rng) => { const [thing, unit] = rc(rng, [['a grain of rice', 'mm'], ['a pencil', 'cm'], ['a netball court', 'm'], ['an ant', 'mm'], ['a hand span', 'cm'], ['a corridor', 'm'], ['a fingernail', 'mm'], ['a shoe', 'cm']]); return { clue: `Which unit would you use to measure the length of ${thing}: millimetres, centimetres or metres?`, answer: { mm: 'Millimetres', cm: 'Centimetres', m: 'Metres' }[unit], worked: `${thing[0].toUpperCase() + thing.slice(1)} is best measured in ${{ mm: 'millimetres', cm: 'centimetres', m: 'metres' }[unit]}` }; },
        (rng) => { const mm = 10 * ri(rng, 2, 20); return { clue: `How many centimetres is $${mm}${u('mm')}$?`, ...len(mm / 10, 'cm'), worked: `$${mm} \\div 10 = ${mm / 10}${u('cm')}$` }; },
        (rng) => { const [name, kind] = rc(rng, OBJECTS), n = ri(rng, 4, 14); return { clue: `How long is the ${name} in centimetres?`, ...len(n, 'cm'), diagram: ruler(15, 0, n, kind), worked: `It ends at the $${n}$ mark: $${n}${u('cm')}$` }; },
    ],
    Medium: [
        (rng) => { const [name, kind] = rc(rng, OBJECTS), s = ri(rng, 1, 3), mm = ri(rng, 25, 65); if (mm % 10 === 0) return null; return { clue: `The ${name} does not start at $0$. How long is it, in millimetres?`, ...len(mm, 'mm'), diagram: ruler(10, s, s + mm / 10, kind, true), worked: `It runs from $${s * 10}${u('mm')}$ to $${s * 10 + mm}${u('mm')}$: $${mm}${u('mm')}$` }; },
        (rng) => { const m = ri(rng, 1, 9), c = ri(rng, 5, 95); return { clue: `Write $${m}${u('m')}$ $${c}${u('cm')}$ in centimetres.`, ...len(100 * m + c, 'cm'), worked: `$${m} \\times 100 + ${c} = ${100 * m + c}${u('cm')}$` }; },
        (rng) => { const c = ri(rng, 3, 12), mm = ri(rng, 1, 9); return { clue: `Write $${c}${u('cm')}$ $${mm}${u('mm')}$ in millimetres.`, ...len(10 * c + mm, 'mm'), worked: `$${c} \\times 10 + ${mm} = ${10 * c + mm}${u('mm')}$` }; },
        (rng) => { const vals = shuffled(rng, [[ri(rng, 120, 190), 'cm'], [ri(rng, 2, 3), 'm'], [10 * ri(rng, 100, 199) + ri(rng, 1, 9), 'mm']]); const inCm = ([v, un]) => (un === 'm' ? 100 * v : un === 'mm' ? v / 10 : v); const order = [...vals].sort((a, b) => inCm(a) - inCm(b)); if (new Set(vals.map(inCm)).size < 3) return null; return { clue: `Order from shortest to longest: ${andList(vals.map(([v, un]) => `$${fmt(v)}${u(un)}$`))}.`, answer: order.map(([v, un]) => `${v} ${un}`).join(', '), answerDisplay: order.map(([v, un]) => `${fmtPlain(v)} ${un}`).join(', '), worked: `In centimetres: ${order.map(x => `$${dec(inCm(x))}$`).join(', ')}` }; },
        (rng) => { const a = ri(rng, 120, 480), b = ri(rng, 40, a - 20), p = who(rng); return { clue: `${p}'s string is $${a}${u('cm')}$ long. ${p} cuts off $${b}${u('cm')}$. How much string is left?`, ...len(a - b, 'cm'), worked: `$${a} - ${b} = ${a - b}${u('cm')}$` }; },
        (rng) => { const k = rc(rng, [10, 20, 25, 50]), m = ri(rng, 2, 5); return { clue: `How many pieces $${k}${u('cm')}$ long can be cut from a $${m}$ metre rope?`, answer: String((100 * m) / k), worked: `$${m}${u('m')} = ${100 * m}${u('cm')}$, and $${100 * m} \\div ${k} = ${(100 * m) / k}$` }; },
    ],
    Hard: [
        (rng) => { const a = ri(rng, 3, 9), b = ri(rng, 3, 9), p = who(rng); if (a === b) return null; return { clue: `${p} has two lengths of ribbon: $${a}${u('cm')}$ $${b}${u('mm')}$ and $${b}${u('cm')}$ $${a}${u('mm')}$. What is their total length in millimetres?`, ...len(11 * (a + b), 'mm'), worked: `$${10 * a + b} + ${10 * b + a} = ${11 * (a + b)}${u('mm')}$` }; },
        (rng) => { const m = ri(rng, 2, 6), pieces = ri(rng, 3, 6), each = ri(rng, 25, 60); if (pieces * each >= 100 * m) return null; return { clue: `A plank is $${m}${u('m')}$ long. $${pieces}$ pieces, each $${each}${u('cm')}$ long, are cut from it. How much of the plank is left, in centimetres?`, ...len(100 * m - pieces * each, 'cm'), worked: `$${pieces} \\times ${each} = ${pieces * each}${u('cm')}$, and $${100 * m} - ${pieces * each} = ${100 * m - pieces * each}${u('cm')}$` }; },
        (rng) => { const laps = ri(rng, 3, 8), track = rc(rng, [100, 200, 250]); const t = laps * track; return { clue: `A track is $${track}${u('m')}$ around. How many laps make $${fmt(t)}${u('m')}$? How many more laps would make $${fmt(t + track * 2)}${u('m')}$?`, answer: `${laps}, 2`, answerDisplay: `${laps} laps, then 2 more`, worked: `$${fmt(t)} \\div ${track} = ${laps}$, and $${fmt(2 * track)} \\div ${track} = 2$` }; },
        (rng) => { const mm1 = ri(rng, 12, 38), mm2 = ri(rng, 52, 88); if (mm1 % 10 === 0 || mm2 % 10 === 0) return null; const d = mm2 - mm1; return { clue: 'The nail does not start at a centimetre mark. How long is it, in centimetres and millimetres?', answer: `${Math.floor(d / 10)} cm ${d % 10} mm`, diagram: ruler(10, mm1 / 10, mm2 / 10, 'nail', true), worked: `From $${mm1}${u('mm')}$ to $${mm2}${u('mm')}$ is $${mm2} - ${mm1} = ${d}${u('mm')}$, or $${Math.floor(d / 10)}${u('cm')}$ $${d % 10}${u('mm')}$` }; },
        (rng) => { const h = ri(rng, 120, 155), g = ri(rng, 5, 25), p = who(rng); return { clue: `${p} is $${h}${u('cm')}$ tall. Last year ${p} was $${g}${u('cm')}$ shorter. How tall was ${p} last year, in metres and centimetres?`, answer: `1 m ${h - g - 100} cm`, worked: `$${h} - ${g} = ${h - g}${u('cm')}$, which is $1${u('m')}$ $${h - g - 100}${u('cm')}$` }; },
        (rng) => { const e = rc(rng, [15, 20, 25, 30]), n = ri(rng, 4, 9); if ((e * n) % 100 === 0 || e * n < 100) return null; return { clue: `Bricks $${e}${u('cm')}$ long are laid end to end to make a path edge $${fmt(e * n)}${u('cm')}$ long. How many bricks are used? How long is the edge in metres and centimetres?`, answer: `${n}, ${Math.floor((e * n) / 100)} m ${(e * n) % 100} cm`, answerDisplay: `${n} bricks; ${Math.floor((e * n) / 100)} m ${(e * n) % 100} cm`, worked: `$${e * n} \\div ${e} = ${n}$, and $${e * n}${u('cm')} = ${Math.floor((e * n) / 100)}${u('m')}$ $${(e * n) % 100}${u('cm')}$` }; },
    ],
};

const lengthS3 = {
    Easy: [
        (rng) => { const km = rc(rng, [2, 3, 5, 7, 1.5, 2.5, 4.2]); return { clue: `How many metres are in $${decTex(km)}${u('km')}$?`, ...len(dec(km * 1000), 'm'), worked: `$1${u('km')} = 1\\,000${u('m')}$, so $${decTex(km)} \\times 1\\,000 = ${decTex(km * 1000)}${u('m')}$` }; },
        (rng) => { const m = rc(rng, [1.5, 2.4, 3.75, 0.8, 1.25, 4.6]); return { clue: `How many centimetres are in $${decTex(m)}${u('m')}$?`, ...len(dec(m * 100), 'cm'), worked: `$${decTex(m)} \\times 100 = ${decTex(m * 100)}${u('cm')}$` }; },
        (rng) => { const mm = ri(rng, 12, 98); return { clue: `Write $${mm}${u('mm')}$ in centimetres.`, ...len(dec(mm / 10), 'cm'), worked: `$${mm} \\div 10 = ${decTex(mm / 10)}${u('cm')}$` }; },
        (rng) => { const m = 100 * ri(rng, 2, 99); return { clue: `Write $${fmt(m)}${u('m')}$ in kilometres.`, ...len(dec(m / 1000), 'km'), worked: `$${fmt(m)} \\div 1\\,000 = ${decTex(m / 1000)}${u('km')}$` }; },
        (rng) => { const [thing, unit] = rc(rng, [['the distance from Sydney to Wollongong', 'km'], ['the width of a fingernail', 'mm'], ['the length of a swimming pool', 'm'], ['the length of a pen', 'cm'], ['a marathon', 'km'], ['the thickness of a coin', 'mm']]); return { clue: `Which unit best measures ${thing}: mm, cm, m or km?`, answer: unit, worked: `${thing[0].toUpperCase() + thing.slice(1)} is best given in ${unit}` }; },
        (rng) => { const a = rc(rng, [1.2, 2.5, 3.4, 0.75, 1.8]), b = rc(rng, [0.6, 1.3, 2.25, 0.9]); return { clue: `Two runs are $${decTex(a)}${u('km')}$ and $${decTex(b)}${u('km')}$. How far is that altogether?`, ...len(dec(a + b), 'km'), worked: `$${decTex(a)} + ${decTex(b)} = ${decTex(a + b)}${u('km')}$` }; },
    ],
    Medium: [
        (rng) => { const vals = shuffled(rng, [[dec(ri(rng, 11, 29) / 10), 'km'], [100 * ri(rng, 10, 30), 'm'], [dec(ri(rng, 105, 295) * 10), 'm']]); const inM = ([v, un]) => (un === 'km' ? v * 1000 : v); if (new Set(vals.map(inM)).size < 3) return null; const order = [...vals].sort((a, b) => inM(a) - inM(b)); return { clue: `Order from shortest to longest: ${andList(vals.map(([v, un]) => `$${decTex(v)}${u(un)}$`))}.`, answer: order.map(([v, un]) => `${v} ${un}`).join(', '), answerDisplay: order.map(([v, un]) => `${fmtPlain(v)} ${un}`).join(', '), worked: `In metres: ${order.map(x => `$${fmt(dec(inM(x)))}$`).join(', ')}` }; },
        (rng) => { const laps = ri(rng, 3, 9), track = rc(rng, [400, 250, 500]); return { clue: `A runner does $${laps}$ laps of a $${track}${u('m')}$ track. How far is that in kilometres?`, ...len(dec((laps * track) / 1000), 'km'), worked: `$${laps} \\times ${track} = ${fmt(laps * track)}${u('m')} = ${decTex((laps * track) / 1000)}${u('km')}$` }; },
        (rng) => { const m = rc(rng, [2.4, 3.6, 1.8, 4.5]), k = rc(rng, [4, 6, 3]); if (Math.round(m * 100) % k) return null; return { clue: `A $${decTex(m)}${u('m')}$ ribbon is cut into $${k}$ equal pieces. How long is each piece in centimetres?`, ...len(dec((m * 100) / k), 'cm'), worked: `$${decTex(m)}${u('m')} = ${decTex(m * 100)}${u('cm')}$, and $${decTex(m * 100)} \\div ${k} = ${decTex((m * 100) / k)}${u('cm')}$` }; },
        (rng) => { const a = ri(rng, 1200, 4800), b = ri(rng, 300, a - 200); return { clue: `A walk is $${fmt(a)}${u('m')}$ long. After $${fmt(b)}${u('m')}$, how many kilometres are left?`, ...len(dec((a - b) / 1000), 'km'), worked: `$${fmt(a)} - ${fmt(b)} = ${fmt(a - b)}${u('m')} = ${decTex((a - b) / 1000)}${u('km')}$` }; },
        (rng) => { const c = rc(rng, [3.5, 12.5, 7.2, 48.6]); return { clue: `Write $${decTex(c)}${u('cm')}$ in millimetres.`, ...len(dec(c * 10), 'mm'), worked: `$${decTex(c)} \\times 10 = ${decTex(c * 10)}${u('mm')}$` }; },
        (rng) => { const h = rc(rng, [1.45, 1.52, 1.38, 1.6]), d = ri(rng, 4, 18); return { clue: `A student is $${decTex(h)}${u('m')}$ tall. Their brother is $${d}${u('cm')}$ taller. How tall is the brother in metres?`, ...len(dec(h + d / 100), 'm'), worked: `$${d}${u('cm')} = ${decTex(d / 100)}${u('m')}$, and $${decTex(h)} + ${decTex(d / 100)} = ${decTex(h + d / 100)}${u('m')}$` }; },
    ],
    Hard: [
        (rng) => { const m = rc(rng, [4.5, 3.2, 5.6, 2.8]), p = rc(rng, [75, 60, 40, 35]); const n = Math.floor((m * 100) / p), left = dec(m * 100 - n * p); if (!left) return null; return { clue: `A $${decTex(m)}${u('m')}$ board is cut into as many $${p}${u('cm')}$ pieces as possible. How many pieces are cut, and how much is left over?`, answer: `${n}, ${left}`, answerDisplay: `${n} pieces, ${left} cm left`, worked: `$${decTex(m * 100)} \\div ${p} = ${n}$ remainder $${left}$, so $${n}$ pieces and $${left}${u('cm')}$ left` }; },
        (rng) => { const d = ri(rng, 12, 45), k = ri(rng, 3, 6), km = dec((d * k) / 100); return { clue: `On a map, $1${u('cm')}$ stands for $${k * 100}${u('m')}$. Two towns are $${decTex(d / 10)}${u('cm')}$ apart on the map. How far apart are they in kilometres?`, ...len(km, 'km'), worked: `$${decTex(d / 10)} \\times ${k * 100} = ${fmt(d * k * 10)}${u('m')} = ${decTex(km)}${u('km')}$` }; },
        (rng) => { const legs = [rc(rng, [1.2, 0.8, 2.5]), rc(rng, [650, 900, 1250]), rc(rng, [0.45, 1.75, 2.05])], tot = dec(legs[0] + legs[1] / 1000 + legs[2]); return { clue: `A bike ride has three parts: $${decTex(legs[0])}${u('km')}$, $${fmt(legs[1])}${u('m')}$ and $${decTex(legs[2])}${u('km')}$. How far is the whole ride in kilometres?`, ...len(tot, 'km'), worked: `$${fmt(legs[1])}${u('m')} = ${decTex(legs[1] / 1000)}${u('km')}$; $${decTex(legs[0])} + ${decTex(legs[1] / 1000)} + ${decTex(legs[2])} = ${decTex(tot)}${u('km')}$` }; },
        (rng) => { const a = rc(rng, [12.5, 9.5, 16]), b = ri(rng, 900, 1500), p = who(rng), q = who(rng); if (p === q || a * 100 === b) return null; const far = a * 100 > b ? p : q, diff = Math.abs(dec(a * 100 - b)); return { clue: `${p} threw a beanbag $${decTex(a)}${u('m')}$ and ${q} threw one $${fmt(b)}${u('cm')}$. Who threw further, and by how many centimetres?`, answer: `${far}, ${diff}`, answerDisplay: `${far}, by ${diff} cm`, worked: `$${decTex(a)}${u('m')} = ${fmt(dec(a * 100))}${u('cm')}$, and the difference from $${fmt(b)}${u('cm')}$ is $${diff}${u('cm')}$` }; },
        (rng) => { const s = rc(rng, [2.5, 4, 7.5, 1.2]), n = ri(rng, 3, 6); return { clue: `A tower is built from $${n}$ blocks, each $${decTex(s)}${u('cm')}$ tall. How tall is the tower in millimetres?`, ...len(dec(s * n * 10), 'mm'), worked: `$${n} \\times ${decTex(s)} = ${decTex(s * n)}${u('cm')} = ${decTex(s * n * 10)}${u('mm')}$` }; },
        (rng) => { const goal = rc(rng, [5, 10, 21]), done = rc(rng, [1.6, 2.35, 3.8, 0.75]), p = who(rng); if (done >= goal) return null; return { clue: `${p} is training for a $${goal}${u('km')}$ run and has run $${decTex(done)}${u('km')}$ so far today. How many more metres must ${p} run to reach $${goal}${u('km')}$?`, ...len(dec((goal - done) * 1000), 'm'), worked: `$${goal} - ${decTex(done)} = ${decTex(goal - done)}${u('km')} = ${fmt(dec((goal - done) * 1000))}${u('m')}$` }; },
    ],
};

const length = {};
for (const d of ['Easy', 'Medium', 'Hard']) {
    length[d] = [0, 1, 2, 3, 4, 5].map(i => (rng, lvl) => [lengthS1, lengthS2, lengthS3][lvl.rank - 1][d][i](rng, lvl));
}

// ─── Perimeter (Stages 2 and 3) ──────────────────────────────────────────────
const shape = (pts, labels, unit, extra = {}) => ({ type: 'compound', essential: true, pts, sides: labels.map((s, i) => (s == null ? null : { i, s: typeof s === 'number' ? `${s} ${unit}` : s })).filter(Boolean), ...extra });
const rectPts = (l, w) => [[0, 0], [l, 0], [l, w], [0, w]];
const lPts = (L, H, cl, ch) => [[0, 0], [L, 0], [L, H - ch], [L - cl, H - ch], [L - cl, H], [0, H]];
const gridDiagram = (s) => ({ type: 'grid-shape', essential: true, cols: s.cols, rows: s.rows, cells: s.cells, outline: true });
const an = (w) => `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`;
const REGULAR = [['equilateral triangle', 3], ['square', 4], ['regular pentagon', 5], ['regular hexagon', 6], ['regular octagon', 8]];

const perimS2 = {
    Easy: [
        (rng) => { const s = blob(rng, ri(rng, 4, 9), 5, 4), p = gridPerimeter(s.cells); return { clue: `Each square has sides of $1${u('cm')}$. What is the perimeter of the shaded shape?`, ...len(p, 'cm'), diagram: gridDiagram(s), worked: `Count the square sides round the outline: $${p}${u('cm')}$` }; },
        (rng) => { const l = ri(rng, 4, 12), w = ri(rng, 2, 8), un = rc(rng, ['cm', 'm']); return { clue: 'Find the perimeter of the rectangle.', ...len(2 * (l + w), un), diagram: shape(rectPts(l, w), [l, w], un), worked: `$${l} + ${w} + ${l} + ${w} = ${2 * (l + w)}${u(un)}$` }; },
        (rng) => { const s = ri(rng, 3, 12); return { clue: `A square has sides of $${s}${u('cm')}$. What is its perimeter?`, ...len(4 * s, 'cm'), worked: `Four equal sides: $${s} + ${s} + ${s} + ${s} = ${4 * s}${u('cm')}$` }; },
        (rng) => { const b = ri(rng, 6, 12), h = ri(rng, 4, 9), c = Math.round(Math.hypot(b * 0.4, h)), a = Math.round(Math.hypot(b * 0.6, h)); return { clue: 'Find the perimeter of the triangle.', ...len(a + b + c, 'cm'), diagram: shape([[0, 0], [b, 0], [b * 0.4, h]], [b, a, c], 'cm'), worked: `$${b} + ${a} + ${c} = ${a + b + c}${u('cm')}$` }; },
        (rng) => { const [name, n] = rc(rng, REGULAR), s = ri(rng, 2, 9); return { clue: `${/^[aeiou]/.test(name) ? 'An' : 'A'} ${name} has sides of $${s}${u('cm')}$ each. What is its perimeter?`, ...len(n * s, 'cm'), worked: `$${n}$ equal sides: $${n} \\times ${s} = ${n * s}${u('cm')}$` }; },
        (rng) => { const l = ri(rng, 5, 15), w = ri(rng, 3, 9); return { clue: `A rectangular garden is $${l}${u('m')}$ long and $${w}${u('m')}$ wide. How much fencing goes all the way round it?`, ...len(2 * (l + w), 'm'), worked: `$${l} + ${w} + ${l} + ${w} = ${2 * (l + w)}${u('m')}$` }; },
    ],
    Medium: [
        (rng) => { const a = ri(rng, 5, 12), b = ri(rng, 5, 12), c = ri(rng, Math.abs(a - b) + 2, a + b - 2), P = a + b + c; return { clue: `A triangle has a perimeter of $${P}${u('cm')}$. Two of its sides are $${a}${u('cm')}$ and $${b}${u('cm')}$. How long is the third side?`, ...len(c, 'cm'), worked: `$${P} - ${a} - ${b} = ${c}${u('cm')}$` }; },
        (rng) => { const A = blob(rng, ri(rng, 5, 8), 4, 3), B = blob(rng, ri(rng, 5, 8), 4, 3), pa = gridPerimeter(A.cells), pb = gridPerimeter(B.cells); if (pa === pb) return null; const shift = A.cols - 1; return { clue: `Each square has sides of $1${u('cm')}$. Which shape has the longer perimeter, and by how much?`, answer: `${pa > pb ? 'A' : 'B'}, ${Math.abs(pa - pb)}`, answerDisplay: `${pa > pb ? 'A' : 'B'}, by ${Math.abs(pa - pb)} cm`, diagram: { type: 'grid-shape', essential: true, cols: shift + B.cols, rows: Math.max(A.rows, B.rows), groups: [{ s: 'A', cells: A.cells }, { s: 'B', cells: B.cells.map(([x, y]) => [x + shift, y]) }] }, worked: `A is $${pa}${u('cm')}$ and B is $${pb}${u('cm')}$` }; },
        (rng) => { const L = ri(rng, 7, 12), H = ri(rng, 6, 10), cl = ri(rng, 2, L - 3), ch = ri(rng, 2, H - 3), pts = lPts(L, H, cl, ch), sides = [L, H - ch, cl, ch, L - cl, H]; return { clue: 'Find the perimeter of the shape.', ...len(2 * (L + H), 'm'), diagram: shape(pts, sides, 'm'), worked: `$${sides.join(' + ')} = ${2 * (L + H)}${u('m')}$` }; },
        (rng) => { const s = ri(rng, 3, 12); return { clue: `A square has a perimeter of $${4 * s}${u('cm')}$. How long is each side?`, ...len(s, 'cm'), worked: `$${4 * s} \\div 4 = ${s}${u('cm')}$` }; },
        (rng) => { const n = ri(rng, 6, 12), opts = []; for (let w = 1; w * w <= n; w++) if (n % w === 0) opts.push([n / w, w]); if (opts.length < 2) return null; const ps = opts.map(([l, w]) => 2 * (l + w)); return { clue: `Rectangles made of $${n}$ centimetre squares can have different perimeters. What is the shortest perimeter one can have?`, ...len(Math.min(...ps), 'cm'), worked: `${andList(opts.map(([l, w], i) => `$${l}$ by $${w}$ has $${ps[i]}$`))}: the shortest is $${Math.min(...ps)}${u('cm')}$` }; },
        (rng) => { const [name, n] = rc(rng, REGULAR), s = ri(rng, 3, 9); return { clue: `The perimeter of ${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name} is $${n * s}${u('cm')}$. How long is each side?`, ...len(s, 'cm'), worked: `$${n * s} \\div ${n} = ${s}${u('cm')}$` }; },
    ],
    Hard: [
        (rng) => { const l = ri(rng, 6, 15), w = ri(rng, 2, l - 1), P = 2 * (l + w); return { clue: `A rectangle has a perimeter of $${P}${u('cm')}$ and a length of $${l}${u('cm')}$. What is its width?`, ...len(w, 'cm'), worked: `Half the perimeter is $${P / 2}$, and $${P / 2} - ${l} = ${w}${u('cm')}$` }; },
        (rng) => { const L = ri(rng, 8, 14), H = ri(rng, 6, 10), cl = ri(rng, 2, L - 3), ch = ri(rng, 2, H - 3), pts = lPts(L, H, cl, ch), show = [L, H - ch, null, null, L - cl, H]; return { clue: 'Find the perimeter of the shape. All corners are right angles.', ...len(2 * (L + H), 'cm'), diagram: shape(pts, show, 'cm'), worked: `The missing sides are $${L} - ${L - cl} = ${cl}$ and $${H} - ${H - ch} = ${ch}$: $${[L, H - ch, cl, ch, L - cl, H].join(' + ')} = ${2 * (L + H)}${u('cm')}$` }; },
        (rng) => { const s = ri(rng, 3, 9); return { clue: `Two squares with sides of $${s}${u('cm')}$ are joined along one side to make a rectangle. What is the perimeter of the rectangle?`, ...len(6 * s, 'cm'), worked: `The rectangle is $${2 * s}$ by $${s}$: $${2 * s} + ${s} + ${2 * s} + ${s} = ${6 * s}${u('cm')}$` }; },
        (rng) => { const s = ri(rng, 5, 15); return { clue: `A piece of wire $${4 * s}${u('cm')}$ long is bent to make a square. How long is each side of the square?`, ...len(s, 'cm'), worked: `$${4 * s} \\div 4 = ${s}${u('cm')}$` }; },
        (rng) => { const l = ri(rng, 15, 40), w = ri(rng, 10, 30), bow = ri(rng, 10, 30); return { clue: `Ribbon goes once round the edge of a card $${l}${u('cm')}$ by $${w}${u('cm')}$, with $${bow}${u('cm')}$ extra for a bow. How much ribbon is needed?`, ...len(2 * (l + w) + bow, 'cm'), worked: `$2 \\times (${l} + ${w}) + ${bow} = ${2 * (l + w)} + ${bow} = ${2 * (l + w) + bow}${u('cm')}$` }; },
        (rng) => { const s = blob(rng, ri(rng, 6, 10), 5, 4), p = gridPerimeter(s.cells), k = rc(rng, [2, 5, 10]); return { clue: `Each square on this grid has sides of $${k}${u('cm')}$. What is the perimeter of the shaded shape?`, ...len(p * k, 'cm'), diagram: gridDiagram(s), worked: `$${p}$ square sides round the outline, each $${k}${u('cm')}$: $${p} \\times ${k} = ${p * k}${u('cm')}$` }; },
    ],
};

const perimS3 = {
    Easy: [
        (rng) => { const l = ri(rng, 6, 25), w = ri(rng, 3, 15), un = rc(rng, ['cm', 'm']); return { clue: 'Find the perimeter of the rectangle.', ...len(2 * (l + w), un), diagram: shape(rectPts(l, w), [l, w], un), worked: `$P = 2 \\times (${l} + ${w}) = ${2 * (l + w)}${u(un)}$` }; },
        (rng) => { const l = dec(ri(rng, 15, 60) / 10), w = dec(ri(rng, 8, 40) / 10); return { clue: `Find the perimeter of a rectangle $${decTex(l)}${u('m')}$ long and $${decTex(w)}${u('m')}$ wide.`, ...len(dec(2 * (l + w)), 'm'), worked: `$2 \\times (${decTex(l)} + ${decTex(w)}) = 2 \\times ${decTex(l + w)} = ${decTex(2 * (l + w))}${u('m')}$` }; },
        (rng) => { const [name, n] = rc(rng, REGULAR), s = ri(rng, 4, 15); return { clue: `What is the perimeter of ${an(name)} with sides of $${s}${u('cm')}$?`, ...len(n * s, 'cm'), worked: `$${n} \\times ${s} = ${n * s}${u('cm')}$` }; },
        (rng) => { const L = ri(rng, 8, 20), H = ri(rng, 6, 14), cl = ri(rng, 2, L - 3), ch = ri(rng, 2, H - 3), sides = [L, H - ch, cl, ch, L - cl, H]; return { clue: 'Find the perimeter of the shape.', ...len(2 * (L + H), 'm'), diagram: shape(lPts(L, H, cl, ch), sides, 'm'), worked: `$${sides.join(' + ')} = ${2 * (L + H)}${u('m')}$` }; },
        (rng) => { const s = ri(rng, 6, 25); return { clue: `A square paddock has sides of $${s}${u('m')}$. How much fencing is needed to go around it?`, ...len(4 * s, 'm'), worked: `$4 \\times ${s} = ${4 * s}${u('m')}$` }; },
        (rng) => { const a = ri(rng, 8, 20), b = ri(rng, 8, 20), c = ri(rng, Math.abs(a - b) + 2, a + b - 2); return { clue: `A triangle has sides of $${a}${u('cm')}$, $${b}${u('cm')}$ and $${c}${u('cm')}$. What is its perimeter?`, ...len(a + b + c, 'cm'), worked: `$${a} + ${b} + ${c} = ${a + b + c}${u('cm')}$` }; },
    ],
    Medium: [
        (rng) => { const L = ri(rng, 10, 24), H = ri(rng, 8, 16), cl = ri(rng, 3, L - 4), ch = ri(rng, 3, H - 4), show = [L, H - ch, null, null, L - cl, H]; return { clue: 'Find the perimeter of the shape. All corners are right angles.', ...len(2 * (L + H), 'm'), diagram: shape(lPts(L, H, cl, ch), show, 'm'), worked: `Missing sides $${cl}$ and $${ch}$: $${[L, H - ch, cl, ch, L - cl, H].join(' + ')} = ${2 * (L + H)}${u('m')}$` }; },
        (rng) => { const l = ri(rng, 12, 40), w = ri(rng, 6, l - 2), cost = rc(rng, [8, 12, 15, 25]); return { clue: `Fencing costs $\\$${cost}$ a metre. How much does it cost to fence a rectangular yard $${l}${u('m')}$ by $${w}${u('m')}$?`, answer: String(2 * (l + w) * cost), answerDisplay: `$${fmtPlain(2 * (l + w) * cost)}`, worked: `$P = 2 \\times (${l} + ${w}) = ${2 * (l + w)}${u('m')}$, and $${2 * (l + w)} \\times \\$${cost} = \\$${fmt(2 * (l + w) * cost)}$` }; },
        (rng) => { const l = ri(rng, 8, 30), w = ri(rng, 3, l - 1); return { clue: `A rectangle has a perimeter of $${2 * (l + w)}${u('cm')}$ and a width of $${w}${u('cm')}$. What is its length?`, ...len(l, 'cm'), worked: `$${2 * (l + w)} \\div 2 - ${w} = ${l + w} - ${w} = ${l}${u('cm')}$` }; },
        (rng) => { const l = ri(rng, 2, 6), c = 10 * ri(rng, 2, 9); return { clue: `A rectangular table is $${l}${u('m')}$ long and $${c}${u('cm')}$ wide. What is its perimeter in metres?`, ...len(dec(2 * (l + c / 100)), 'm'), worked: `$${c}${u('cm')} = ${decTex(c / 100)}${u('m')}$; $2 \\times (${l} + ${decTex(c / 100)}) = ${decTex(2 * (l + c / 100))}${u('m')}$` }; },
        (rng) => { const [name, n] = rc(rng, REGULAR), s = ri(rng, 4, 12); return { clue: `${an(name).replace(/^a/, 'A')} has a perimeter of $${n * s}${u('cm')}$. How long is each side?`, ...len(s, 'cm'), worked: `$${n * s} \\div ${n} = ${s}${u('cm')}$` }; },
        (rng) => { const s = ri(rng, 4, 12), k = rc(rng, [3, 4]); return { clue: `$${k}$ squares with sides of $${s}${u('cm')}$ are placed in a row, touching along their sides. What is the perimeter of the long rectangle they make?`, ...len(2 * (k * s + s), 'cm'), worked: `It is $${k * s}$ by $${s}$: $2 \\times (${k * s} + ${s}) = ${2 * (k * s + s)}${u('cm')}$` }; },
    ],
    Hard: [
        (rng) => { const P = 2 * ri(rng, 10, 16), opts = []; for (let w = 1; w <= P / 4; w++) opts.push([P / 2 - w, w]); const best = opts.reduce((a, b) => (a[0] * a[1] >= b[0] * b[1] ? a : b)); return { clue: `A rectangle with whole-metre sides has a perimeter of $${P}${u('m')}$. What length and width give the largest area?`, answer: `${best[0]} by ${best[1]}`, answerDisplay: `${best[0]} m by ${best[1]} m`, worked: `The closer to a square, the larger the area: $${best[0]} \\times ${best[1]} = ${best[0] * best[1]}\\text{ m}^2$` }; },
        (rng) => { const L = ri(rng, 16, 24), H = ri(rng, 10, 16), a = ri(rng, 5, 7), d = ri(rng, 3, 5), x = ri(rng, 4, L - a - 4); const pts = [[0, 0], [L, 0], [L, H], [x + a, H], [x + a, H - d], [x, H - d], [x, H], [0, H]]; const sides = [L, H, L - x - a, d, a, d, x, H]; return { clue: 'Find the perimeter of the shape. All corners are right angles.', ...len(2 * (L + H) + 2 * d, 'm'), diagram: shape(pts, [L, H, L - x - a, d, a, null, x, null], 'm'), worked: `$${sides.join(' + ')} = ${2 * (L + H) + 2 * d}${u('m')}$` }; },
        (rng) => { const l = ri(rng, 10, 30), w = ri(rng, 5, 20), post = rc(rng, [2, 5]); if ((2 * (l + w)) % post) return null; return { clue: `Posts are placed every $${post}${u('m')}$ around a rectangular field $${l}${u('m')}$ by $${w}${u('m')}$, with one at each corner. How many posts are needed?`, answer: String((2 * (l + w)) / post), worked: `$P = ${2 * (l + w)}${u('m')}$; going all the way round, $${2 * (l + w)} \\div ${post} = ${(2 * (l + w)) / post}$ posts` }; },
        (rng) => { const s = ri(rng, 4, 10), k = rc(rng, [2, 3]); return { clue: `The sides of a square are each made $${k}$ times as long. The old perimeter was $${4 * s}${u('cm')}$. What is the new perimeter?`, ...len(4 * s * k, 'cm'), worked: `Every side is $${k}$ times as long, so the perimeter is too: $${4 * s} \\times ${k} = ${4 * s * k}${u('cm')}$` }; },
        (rng) => { const l = ri(rng, 20, 50), w = ri(rng, 10, 30), laps = ri(rng, 3, 8); return { clue: `A student walks $${laps}$ times around a rectangular park $${l}${u('m')}$ by $${w}${u('m')}$. How many kilometres is that?`, ...len(dec((laps * 2 * (l + w)) / 1000), 'km'), worked: `$P = ${2 * (l + w)}${u('m')}$; $${laps} \\times ${2 * (l + w)} = ${fmt(laps * 2 * (l + w))}${u('m')} = ${decTex((laps * 2 * (l + w)) / 1000)}${u('km')}$` }; },
        (rng) => { const w = ri(rng, 4, 12), l = 2 * w; return { clue: `A rectangle is twice as long as it is wide. Its perimeter is $${6 * w}${u('cm')}$. What are its length and width?`, answer: `${l}, ${w}`, answerDisplay: `${l} cm by ${w} cm`, worked: `The perimeter is $6$ widths: $${6 * w} \\div 6 = ${w}${u('cm')}$, so the length is $${l}${u('cm')}$` }; },
    ],
};
const perimeter = {};
for (const d of ['Easy', 'Medium', 'Hard']) {
    perimeter[d] = [0, 1, 2, 3, 4, 5].map(i => (rng, lvl) => (lvl.rank < 2 ? null : [perimS2, perimS3][lvl.rank - 2][d][i](rng, lvl)));
}

const KINDS = { length, perimeter, 'fraction-length': fractionLength, position, angles };

export const genLengthPerimeter = primaryGenerator(KINDS);
