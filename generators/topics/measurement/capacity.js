// generators/topics/measurement/capacity.js
// Volume → "Volume / Capacity" (MA4-VOL-C-01): 1 cm³ = 1 mL, 1000 cm³ = 1 L, 1 m³ = 1000 L = 1 kL.
//
// Easy: one conversion, or the millilitres a small box holds. Medium: a box in litres, conversions
// between cubic metres and litres, and how many cups a container fills. Hard: a tank that is part
// full, the depth of the water, the time to fill it, and what the water costs. The Hard questions
// also use rates, fractions, percentages and money. Used only by volume.js.

import { money, moneyAnswer, rc, ri } from '../../genUtils.js';
import { capitalise, groupLong } from '../../shared/number.js';
import { RETRY, retry } from '../../shared/retry.js';

const cm = (n) => `$${n}\\text{ cm}$`, m = (n) => `$${n}\\text{ m}$`;
const cm3 = (n) => `$${groupLong(n)}\\text{ cm}^3$`, m3 = (n) => `$${n}\\text{ m}^3$`;
const L = (n) => `$${groupLong(n)}\\text{ L}$`, mL = (n) => `$${groupLong(n)}\\text{ mL}$`;
const inTens = (rng, lo, hi) => 10 * ri(rng, lo / 10, hi / 10), inFives = (rng, lo, hi) => 5 * ri(rng, lo / 5, hi / 5);
const tidy = (n) => Number(n.toFixed(6));   // clears float noise from an exact decimal
const tank = (dims, find, unit = 'cm') => ({ type: 'solid', kind: 'tank', dims, unit, find });
const product = (l, w, h) => `${l} \\times ${w} \\times ${h}`;

// ---- Easy ----
const EASY = {
    cm3ToMl(rng) {
        const v = ri(rng, 50, 900);
        return { clue: `${rc(rng, [`A container holds ${cm3(v)} of water`, `A jug holds ${cm3(v)} of water`, `A bottle contains ${cm3(v)} of juice`, `A beaker has ${cm3(v)} of water in it`])}. What is this in millilitres (mL)?`,
            answer: String(v), answerDisplay: mL(v), worked: `$1\\text{ cm}^3 = 1\\text{ mL}$, so ${cm3(v)} $=$ ${mL(v)}` };
    },
    litresToMl(rng) {
        const n = ri(rng, 1, 9);
        return { clue: rc(rng, [`Convert ${L(n)} to millilitres (mL).`, `Convert ${L(n)} into millilitres (mL).`, `Write ${L(n)} in millilitres (mL).`, `Change ${L(n)} to millilitres (mL).`]),
            answer: String(n * 1000), answerDisplay: mL(n * 1000), worked: `$${n} \\times 1000 =$ ${mL(n * 1000)}` };
    },
    mlToLitres(rng) {
        const v = 100 * ri(rng, 3, 95), holder = v > 3000 ? 'bucket' : v > 1500 ? 'milk container' : 'drink bottle';
        return { clue: rc(rng, [`Convert ${mL(v)} to litres (L).`, `A ${holder} holds ${mL(v)}. How many litres is this?`]),
            answer: String(v / 1000), answerDisplay: L(v / 1000), worked: `$${groupLong(v)} \\div 1000 =$ ${L(v / 1000)}` };
    },
    m3ToKl(rng) {
        const v = ri(rng, 12, 95);
        return { clue: rc(rng, [`A backyard pool holds ${m3(v)} of water. How many kilolitres (kL) is this?`, `A rainwater tank has a volume of ${m3(v)}. Write its capacity in kilolitres (kL).`]),
            answer: String(v), answerDisplay: `$${v}\\text{ kL}$`, worked: `$1\\text{ m}^3 = 1\\text{ kL}$, so ${m3(v)} $= ${v}\\text{ kL}$` };
    },
    boxMl(rng) {
        const l = ri(rng, 6, 15), w = ri(rng, 4, 10), h = ri(rng, 4, 12), V = l * w * h, size = `${cm(l)} long, ${cm(w)} wide and ${cm(h)} high`;
        return { clue: rc(rng, [
            `A box is ${size}. How many millilitres of water does it hold when full?`,
            `A container is shaped like a rectangular prism, ${size}. What is its capacity in millilitres (mL)?`,
            `A lunch box is ${size} inside. How many millilitres does it hold?`,
        ]), answer: String(V), answerDisplay: mL(V),
        worked: `$V = ${product(l, w, h)} =$ ${cm3(V)}, and $1\\text{ cm}^3 = 1\\text{ mL}$, so it holds ${mL(V)}`, diagram: tank({ l, w, h }, 'capacity') };
    },
};

// ---- Medium ----
// What holds water, soil or shopping, with sizes in centimetres it really comes in.
const BOXES = [
    ['a fish tank', [40, 80], [20, 40], [25, 45]], ['an esky', [40, 60], [30, 40], [30, 40]], ['a plastic storage tub', [30, 60], [20, 40], [15, 35]],
    ['a laundry sink', [40, 60], [30, 40], [20, 30]], ['a garden planter', [60, 90], [20, 30], [20, 30]],
];
const boxSize = (rng, [, l, w, h]) => ({ l: inTens(rng, ...l), w: inTens(rng, ...w), h: inFives(rng, ...h) });
const MEDIUM = {
    boxLitres(rng) {
        const box = rc(rng, BOXES), { l, w, h } = boxSize(rng, box), V = l * w * h, a = box[0];
        return { clue: rc(rng, [
            `${capitalise(a)} is ${cm(l)} long, ${cm(w)} wide and ${cm(h)} high inside. How many litres does it hold?`,
            `Find the capacity, in litres, of ${a} that measures ${cm(l)} by ${cm(w)} by ${cm(h)} inside.`,
            `The inside of ${a} is a rectangular prism ${cm(l)} long, ${cm(w)} wide and ${cm(h)} high. Calculate its capacity in litres.`,
        ]), answer: String(V / 1000), answerDisplay: L(V / 1000),
        worked: `$V = ${product(l, w, h)} =$ ${cm3(V)}, and $${groupLong(V)} \\div 1000 =$ ${L(V / 1000)}`, diagram: tank({ l, w, h }, 'capacity') };
    },
    cm3ToLitres(rng) {
        const k = ri(rng, 4, 90) / 2, v = k * 1000;
        return { clue: rc(rng, [
            `A car's fuel tank has a volume of ${cm3(v)}. What is its capacity in litres (L)?`,
            `The volume of a storage drum is ${cm3(v)}. What is its capacity in litres (L)?`,
            `A hot water tank holds ${cm3(v)} of water. How many litres is this?`,
        ]), answer: String(k), answerDisplay: L(k), worked: `$${groupLong(v)} \\div 1000 =$ ${L(k)}` };
    },
    m3ToLitres(rng) {
        const v = ri(rng, 11, 95) / 10, n = Math.round(v * 1000);
        return { clue: rc(rng, [
            `A rainwater tank has a volume of ${m3(v)}. How many litres does it hold when full?`,
            `A water truck carries ${m3(v)} of water. How many litres is this?`,
            `Convert ${m3(v)} to litres (L).`,
        ]), answer: String(n), answerDisplay: L(n), worked: `$1\\text{ m}^3 = 1000\\text{ L}$, so $${v} \\times 1000 =$ ${L(n)}` };
    },
    litresToM3(rng) {
        const n = 500 * ri(rng, 40, 160), v = n / 1000;
        return { clue: rc(rng, [
            `A swimming pool holds ${L(n)} of water. What is its volume in cubic metres (m³)?`,
            `A farm's cattle drink ${L(n)} of water in a week. Write this in cubic metres (m³).`,
        ]), answer: String(v), answerDisplay: m3(v), worked: `$1\\text{ m}^3 = 1000\\text{ L}$, so $${groupLong(n)} \\div 1000 =$ ${m3(v)}` };
    },
    klToLitres(rng) {
        const v = ri(rng, 105, 395) / 10, n = Math.round(v * 1000);
        return { clue: rc(rng, [
            `A household used $${v}\\text{ kL}$ of water last quarter. How many litres is this?`,
            `A school pool is topped up with $${v}\\text{ kL}$ of water. Write this in litres.`,
        ]), answer: String(n), answerDisplay: L(n), worked: `$1\\text{ kL} = 1000\\text{ L}$, so $${v} \\times 1000 =$ ${L(n)}` };
    },
    cups(rng) {
        const [size, holder, from] = rc(rng, [
            [250, 'cups', (n) => `A drink cooler holds ${L(n)} of cordial`], [200, 'glasses', (n) => `A canteen makes ${L(n)} of juice`],
            [600, 'drink bottles', (n) => `A sports trainer has ${L(n)} of water`], [50, 'sample jars', (n) => `A science teacher makes ${L(n)} of salt solution`],
        ]);
        const n = size * rc(rng, size === 50 ? [20, 30, 40, 50] : size === 600 ? [10, 15, 20, 25, 30] : [10, 12, 14, 16, 18, 20, 24, 30, 36]) / 1000, count = Math.round(n * 1000 / size);
        return { clue: `${from(n)}. How many ${mL(size)} ${holder} can be filled from it?`,
            answer: String(count), answerDisplay: `$${count}$ ${holder}`, worked: `${L(n)} $=$ ${mL(n * 1000)}, and $${groupLong(n * 1000)} \\div ${size} = ${count}$` };
    },
};

// ---- Hard ----
const FISH = ['a fish tank', [50, 120], [30, 50], [30, 55]];
const HARD = {
    // any whole-centimetre size, to the nearest litre
    nearest(rng) {
        const l = ri(rng, 45, 120), w = ri(rng, 25, 50), h = ri(rng, 28, 55), V = l * w * h;
        if (Math.abs(V % 1000 - 500) < 40) return RETRY;
        const n = Math.round(V / 1000), size = `${cm(l)} \\times ${cm(w)} \\times ${cm(h)}`.replace(/\$ \\times \$/g, ' \\times ');
        return { clue: `${rc(rng, [
            `A fish tank has inside measurements ${size}. How many litres of water does it hold?`,
            `An aquarium is ${cm(l)} long, ${cm(w)} wide and ${cm(h)} high inside. What is its capacity in litres?`,
            `A glass fish tank is ${cm(l)} long, ${cm(w)} wide and ${cm(h)} deep inside. How many litres of water fill it?`,
        ])} Round your answer to the nearest litre.`, answer: String(n), answerDisplay: L(n),
        worked: `$V = ${product(l, w, h)} =$ ${cm3(V)} $= ${groupLong(V / 1000)}\\text{ L} \\approx ${n}\\text{ L}$`, diagram: tank({ l, w, h }, 'capacity') };
    },
    depth(rng) {
        const { l, w, h } = boxSize(rng, FISH), d = ri(rng, 12, h - 6), n = l * w * d / 1000;
        return { clue: rc(rng, [
            `${L(n)} of water is poured into an empty fish tank with a base ${cm(l)} long and ${cm(w)} wide. How deep is the water?`,
            `A fish tank is ${cm(l)} long, ${cm(w)} wide and ${cm(h)} high. It contains ${L(n)} of water. Find the depth of the water.`,
            `An aquarium with a base ${cm(l)} by ${cm(w)} is partly filled with ${L(n)} of water. What is the depth of the water, in centimetres?`,
        ]), answer: String(d), answerDisplay: cm(d),
        worked: `${L(n)} $=$ ${cm3(l * w * d)}, and $${groupLong(l * w * d)} \\div (${l} \\times ${w}) =$ ${cm(d)}`,
        diagram: tank({ l, w, h, depth: '?', water: `${n} L` }, 'depth') };
    },
    partFull(rng) {
        const { l, w, h } = boxSize(rng, FISH), gap = ri(rng, 4, 12), d = h - gap, V = l * w * d;
        return { clue: rc(rng, [
            `A fish tank is ${cm(l)} long, ${cm(w)} wide and ${cm(h)} high. It is filled to ${cm(gap)} below the top. How many litres of water are in it?`,
            `The water in a ${cm(l)} by ${cm(w)} by ${cm(h)} high aquarium stops ${cm(gap)} from the top. Find the amount of water in litres.`,
        ]), answer: String(V / 1000), answerDisplay: L(V / 1000),
        worked: `The water is $${h} - ${gap} = ${d}$ cm deep, so $V = ${product(l, w, d)} =$ ${cm3(V)} $=$ ${L(V / 1000)}`,
        diagram: tank({ l, w, h, depth: d, gap }, 'litres') };
    },
    toFill(rng) {
        const { l, w, h } = boxSize(rng, FISH), d = ri(rng, 10, h - 8), n = l * w * (h - d) / 1000;
        return { clue: rc(rng, [
            `A fish tank is ${cm(l)} long, ${cm(w)} wide and ${cm(h)} high. The water in it is ${cm(d)} deep. How many more litres are needed to fill the tank?`,
            `An aquarium ${cm(l)} long, ${cm(w)} wide and ${cm(h)} high has water to a depth of ${cm(d)}. Calculate the extra water, in litres, that would fill it to the top.`,
        ]), answer: String(n), answerDisplay: L(n),
        worked: `The space is $${h} - ${d} = ${h - d}$ cm high, so $V = ${product(l, w, h - d)} =$ ${cm3(l * w * (h - d))} $=$ ${L(n)}`,
        diagram: tank({ l, w, h, depth: d }, 'litres') };
    },
    // with rates
    timeToFill(rng) {
        const { l, w, h } = boxSize(rng, FISH), n = l * w * h / 1000, r = rc(rng, [4, 5, 6, 8, 10, 12]), t = n / r;
        if (!Number.isInteger(t) || t < 5) return RETRY;
        return { clue: rc(rng, [
            `A fish tank ${cm(l)} long, ${cm(w)} wide and ${cm(h)} high is filled by a hose at ${L(r)} per minute. How many minutes does it take to fill?`,
            `Water runs into an empty aquarium at ${L(r)} per minute. The aquarium is ${cm(l)} by ${cm(w)} by ${cm(h)}. How long does it take to fill, in minutes?`,
        ]), answer: String(t), answerDisplay: `$${t}$ minutes`,
        worked: `$V = ${product(l, w, h)} =$ ${cm3(l * w * h)} $=$ ${L(n)}, and $${n} \\div ${r} = ${t}$ minutes`, diagram: tank({ l, w, h }, 'capacity') };
    },
    // with fractions and percentages
    shareFull(rng) {
        const { l, w, h } = boxSize(rng, FISH), n = l * w * h / 1000;
        const [shown, tex, f] = rc(rng, [['3/4', '\\frac{3}{4}', 0.75], ['2/3', '\\frac{2}{3}', 2 / 3], ['4/5', '\\frac{4}{5}', 0.8], ['90%', '0.9', 0.9], ['75%', '0.75', 0.75], ['60%', '0.6', 0.6]]);
        const s = shown.endsWith('%') ? `$${shown.slice(0, -1)}\\%$` : `$${tex}$`;
        const v = tidy(n * f);
        if (!Number.isInteger(v * 10)) return RETRY;
        return { clue: rc(rng, [
            `A fish tank is ${cm(l)} long, ${cm(w)} wide and ${cm(h)} high. It is ${s} full of water. How many litres of water are in the tank?`,
            `An aquarium measuring ${cm(l)} by ${cm(w)} by ${cm(h)} is ${s} full. Find the amount of water in litres.`,
        ]), answer: String(v), answerDisplay: L(v),
        worked: `Capacity $= ${product(l, w, h)} =$ ${cm3(l * w * h)} $=$ ${L(n)}, and $${tex} \\times ${n} =$ ${L(v)}`, diagram: tank({ l, w, h, depth: h * f, shown: `${shown} full` }, 'litres') };
    },
    // with money
    poolCost(rng) {
        const l = ri(rng, 6, 12), w = ri(rng, 3, 5), d = rc(rng, [1.2, 1.4, 1.5, 1.6, 1.8]), p = rc(rng, [2.5, 2.8, 3, 3.2]), V = tidy(l * w * d), cost = tidy(V * p);
        const clue = rc(rng, [
            `A rectangular pool is ${m(l)} long, ${m(w)} wide and ${m(d)} deep. Water costs $\\$${money(p)}$ per kilolitre. Find the cost of filling the pool.`,
            `Water is sold for $\\$${money(p)}$ per kilolitre. How much does it cost to fill a pool that is ${m(l)} by ${m(w)} and ${m(d)} deep?`,
        ]);
        return { clue, answer: money(cost), ...moneyAnswer(clue, cost),
            worked: `$V = ${product(l, w, d)} =$ ${m3(V)} $= ${V}\\text{ kL}$, and $${V} \\times ${money(p)} = \\$${money(cost)}$`, diagram: tank({ l, w, h: d }, 'capacity', 'm') };
    },
    displaced(rng) {
        const l = inTens(rng, 30, 60), w = inFives(rng, 20, 35), rise = ri(rng, 2, 9) / 2, V = l * w * rise;
        return { clue: rc(rng, [
            `A tank with a base ${cm(l)} by ${cm(w)} is partly filled with water. When a rock is lowered in, it is covered and the water rises by ${cm(rise)}. Find the volume of the rock.`,
            `A rock is placed in a tank of water with a base ${cm(l)} long and ${cm(w)} wide. The rock is under water and the water level goes up ${cm(rise)}. What is the volume of the rock?`,
        ]), answer: String(V), answerDisplay: cm3(V), worked: `The rock moves aside its own volume of water: $${product(l, w, rise)} =$ ${cm3(V)}` };
    },
};

// a box to draw comes up twice as often as each conversion
const KINDS = { Easy: [...Object.values(EASY), EASY.boxMl], Medium: [...Object.values(MEDIUM), MEDIUM.boxLitres], Hard: Object.values(HARD) };

// Every answer here is exact unless the clue asks for the nearest litre, so no rounding note is added.
function once(rng, diff) {
    const q = rc(rng, KINDS[diff])(rng);
    return q === RETRY ? q : { ...q, worked: q.worked.replace(/\$ \$/g, ' '), exact: true };
}

export const genCapacity = (rng, diff) => retry(() => once(rng, diff), 40);
