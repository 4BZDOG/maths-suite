// generators/topics/senior/std11Units.js — Year 11 Standard, Applications of measurement (MST-11-05):
// metric units, prefixes from nano to tera, scientific notation, and the trapezoidal rule. The table of
// the whole focus area is put together here; shapes are in std11Shapes.js and solids in std11Solids.js.
//   Easy   — one conversion, or one application of the rule
//   Medium — square and cubic units, prefixes in scientific notation, two applications
//   Hard   — a conversion inside a problem, up to four applications and then a volume or a cost

import { mcq, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, n, say, step, table, thin } from '../../shared/senior.js';
import { fair, is, measured, near, scientific, scientificAnswer } from '../../shared/measures.js';
import { AREA } from './std11Shapes.js';
import { SURFACE, VOLUME } from './std11Solids.js';

const tidy = (v) => round(v, 8);
/** One conversion: from, to, how many of `to` in one `from`, values of `from`. */
const convert = (rng, key, list) => {
    const [from, to, k, lo, hi, s] = rcFresh(rng, list, `s6 ${key}`), a = step(rng, lo, hi, s), b = tidy(a * k), up = rng() < 0.5;
    return up ? { v: a, from, to, out: b, tex: `${a} \\times ${thin(k)} = ${b}` } : { v: b, from: to, to: from, out: a, tex: `${b} \\div ${thin(k)} = ${a}` };
};
const conversion = (key, list, ask) => function converted(rng) {
    const c = convert(rng, key, list);
    return { clue: ask(rng, c), ...amount(c.out, ` ${c.to}`), worked: `$${c.tex}$` };
};
const plainAsk = (rng, c) => rc(rng, [`Convert ${n(c.v)} ${c.from} to ${c.to}.`, `Write ${n(c.v)} ${c.from} in ${c.to}.`]);

const PREFIXES = [['nano', 'n', -9], ['micro', 'μ', -6], ['milli', 'm', -3], ['kilo', 'k', 3], ['mega', 'M', 6], ['giga', 'G', 9], ['tera', 'T', 12]];
const power = (e) => `$10^{${e}}$`;

const UNITS = {
    Easy: [
        conversion('length', [['km', 'm', 1000, 1.2, 9.6, 0.1], ['m', 'cm', 100, 1.5, 9.5, 0.05], ['cm', 'mm', 10, 2.5, 48, 0.5], ['m', 'mm', 1000, 0.2, 4.8, 0.1]], plainAsk),
        conversion('mass', [['t', 'kg', 1000, 1.2, 8.5, 0.1], ['kg', 'g', 1000, 0.25, 6.5, 0.05], ['g', 'mg', 1000, 0.2, 5, 0.1]], (rng, c) => `A mass is ${n(c.v)} ${c.from}. What is this in ${c.to}?`),
        conversion('capacity', [['L', 'mL', 1000, 0.25, 6, 0.05], ['kL', 'L', 1000, 1.5, 48, 0.5], ['ML', 'kL', 1000, 1.2, 9.5, 0.1]], (rng, c) => `A container holds ${n(c.v)} ${c.from}. How many ${c.to} is this?`),
        function volumeToCapacity(rng) {
            const [u, to, lo, hi, s, why] = rcFresh(rng, [['cm³', 'mL', 120, 950, 10, '1 cm³ holds 1 mL'], ['m³', 'kL', 2, 60, 1, '1 m³ holds 1 kL'], ['m³', 'L', 2, 60, 1, '']], 's6 vol cap'), a = step(rng, lo, hi, s), v = to === 'L' ? a * 1000 : a;
            return { clue: `A container has a volume of ${n(a)} ${u}. Find its capacity in ${to}.`, ...amount(v, ` ${to}`), worked: to === 'L' ? `$1$ m³ holds $1\\,000$ L, and $${a} \\times 1000 = ${v}$` : `$${why.replace(/ (?=[a-z])/, '$ ').replace(/holds 1/, 'holds $1$')}` };
        },
        function prefix(rng) {
            const [name, , e] = rcFresh(rng, PREFIXES, 's6 prefix'), wrong = shuffled(rng, PREFIXES.filter(p => p[0] !== name).map(p => p[0])).slice(0, 3);
            return { ...mcq(rng, `Which prefix means ${power(e)}?`, [name, ...wrong]), worked: `One ${name}metre is ${power(e)} metres` };
        },
        function toScientific(rng) {
            const e = ri(rng, 4, 8), m = ri(rng, 12, 98) / 10;
            if (Number.isInteger(m)) return null;
            const v = tidy(m * 10 ** e);
            return { clue: `Write ${n(v)} in scientific notation.`, ...scientificAnswer(v), worked: `The first digit is followed by $${e}$ more digits, so $${v} = ${scientific(v)}$` };
        },
        function fromScientific(rng) {
            const e = rc(rng, [3, 4, 5, 6, -2, -3, -4]), m = ri(rng, 12, 98) / 10;
            if (Number.isInteger(m)) return null;
            const v = tidy(m * 10 ** e);
            return { clue: `Write $${m} \\times 10^{${e}}$ as an ordinary number.`, ...amount(v), worked: `The decimal point moves $${Math.abs(e)}$ places to the ${e > 0 ? 'right' : 'left'}. $${m} \\times 10^{${e}} = ${v}$` };
        },
    ],
    Medium: [
        conversion('area units', [['m²', 'cm²', 1e4, 1.5, 9.5, 0.5], ['cm²', 'mm²', 100, 2.5, 60, 0.5], ['km²', 'm²', 1e6, 1.2, 8.5, 0.1], ['ha', 'm²', 1e4, 1.2, 9.6, 0.1]], (rng, c) => `An area is ${n(c.v)} ${c.from}. Write this area in ${c.to}.`),
        conversion('volume units', [['m³', 'cm³', 1e6, 1.2, 4.8, 0.1], ['cm³', 'mm³', 1000, 1.5, 36, 0.5]], (rng, c) => `A solid has a volume of ${n(c.v)} ${c.from}. Write this volume in ${c.to}.`),
        function smallLength(rng) {
            const [what, lo, hi, s, u, e] = rcFresh(rng, [['The wavelength of a light wave', 380, 720, 10, 'nm', -9], ['The width of a bacterium', 1.2, 4.8, 0.1, 'μm', -6], ['The width of a virus', 45, 180, 5, 'nm', -9], ['The width of a human hair', 45, 95, 5, 'μm', -6]], 's6 small'), v = step(rng, lo, hi, s);
            return { clue: `${what} is ${n(v)} ${u}. Write this in metres, in {{constraint:scientific notation}}.`, ...scientificAnswer(v * 10 ** e, 'm'), worked: `$1$ ${u} is $10^{${e}}$ m. $${v} \\times 10^{${e}} = ${scientific(v * 10 ** e)}$` };
        },
        function dataSize(rng) {
            const [u, name, e] = rcFresh(rng, [['MB', 'megabytes', 6], ['GB', 'gigabytes', 9], ['TB', 'terabytes', 12]], 's6 data'), v = ri(rng, 12, 950);
            if (v % 100 === 0) return null;
            return { clue: `A drive holds ${n(v)} ${name} (${u}). Write this in bytes, in {{constraint:scientific notation}}.`, ...scientificAnswer(v * 10 ** e, 'bytes'), worked: `$1$ ${u} is $10^{${e}}$ bytes. $${v} \\times 10^{${e}} = ${scientific(v * 10 ** e)}$` };
        },
        function figures(rng) {
            const e = rc(rng, [-5, -4, -3, 5, 6, 7]), m = ri(rng, 10123, 98789), figs = rc(rng, [2, 3]), v = tidy(m * 10 ** (e - 4));
            if (m % 10 === 0 || ['0', '4', '5', '9'].includes(String(m)[figs]) || String(m)[figs - 1] === '0' || Math.abs(v) < 1e-5) return null;
            const x = e < 0 ? round(v, 4 - e) : Math.round(v);
            return { clue: `Write ${n(x < 1 ? x.toFixed(4 - e) : x)} in scientific notation, to {{constraint:${figs} significant figures}}.`, ...scientificAnswer(x, '', figs), worked: `$${x < 1 ? x.toFixed(4 - e) : x} = ${scientific(x)}$. To $${figs}$ figures, the first part is $${scientific(x, figs).split(' ')[0]}$` };
        },
        function serves(rng) {
            const [big, small, f, lo, hi, s, L] = rcFresh(rng, [['jug', 'glasses', 'mL', 150, 300, 50, 'L'], ['drum', 'bottles', 'mL', 250, 750, 250, 'L'], ['bag of rice', 'serves', 'g', 50, 150, 25, 'kg'], ['truckload of sand', 'bags', 'kg', 20, 50, 5, 't']], 's6 serves'), one = step(rng, lo, hi, s), k = ri(rng, 8, 60), total = one * k / 1000;
            if (tidy(total * 100) % 1) return null;
            return { clue: `A ${big} ${L === 'L' ? 'holds' : 'has a mass of'} ${n(total)} ${L}. How many ${small} of ${n(one)} ${f} can be filled from it?`, ...amount(k, ` ${small}`), worked: `$${total} \\times 1000 = ${one * k}$ ${f}. $${one * k} \\div ${one} = ${k}$` };
        },
        function order(rng) {
            const v = ri(rng, 2, 9), list = [[`${v} \\times 10^{3}`, 'mm', v], [`${v * 25}`, 'cm', v / 4], [`${v / 1000 * 2}`, 'km', v * 2], [`${v / 2}`, 'm', v / 2]];
            const shownAs = shuffled(rng, list), big = rng() < 0.5, best = [...list].sort((a, b) => (big ? b[2] - a[2] : a[2] - b[2]))[0], text = ([s, u]) => `$${s}$ ${u}`;
            return { ...mcq(rng, `Which of these lengths is the ${big ? 'longest' : 'shortest'}?`, [best, ...shownAs.filter(x => x !== best)].map(text)), worked: `In metres they are $${list.map(x => x[2]).join('$, $')}$` };
        },
    ],
    Hard: [
        function rain(rng) {
            const mm = ri(rng, 6, 48), a = step(rng, 120, 340, 10), pc = rc(rng, [80, 85, 90, 100]), v = tidy(mm * a * pc / 100);
            if (!Number.isInteger(v)) return null;
            return { clue: `On a roof of ${n(a)} m², ${n(mm)} mm of rain falls${pc < 100 ? `, and ${n(pc)}% of it runs into a tank` : '. All of it runs into a tank'}. How many litres is this? ($1$ m³ holds $1\\,000$ L)`, ...amount(v, ' L'), worked: `The rain is $${mm / 1000}$ m deep. $${a} \\times ${mm / 1000} = ${tidy(a * mm / 1000)}$ m³. $${tidy(a * mm / 1000)} \\times 1000${pc < 100 ? ` \\times ${pc / 100}` : ''} = ${v}$` };
        },
        function drip(rng) {
            const ml = ri(rng, 4, 25), d = rc(rng, [7, 10, 14, 30]), v = tidy(ml * 60 * 24 * d / 1000);
            return { clue: `A tap drips ${n(ml)} mL of water a minute. How many litres does it waste in ${n(d)} days?`, ...amount(v, ' L'), worked: `Each day has $24 \\times 60 = 1440$ minutes. $${ml} \\times 1440 \\times ${d} = ${ml * 1440 * d}$ mL. $${ml * 1440 * d} \\div 1000 = ${v}$` };
        },
        function download(rng) {
            const rate = rc(rng, [20, 25, 40, 50, 80]), min = ri(rng, 2, 12), gb = tidy(rate * min * 60 / 1000);
            if (tidy(gb * 10) % 1) return null;
            return { clue: `A file of ${n(gb)} GB downloads at ${n(rate)} MB per second. How many minutes does it take? ($1$ GB is $10^{9}$ bytes and $1$ MB is $10^{6}$ bytes)`, ...amount(min, ' minutes'), worked: `$${gb}$ GB is $${gb} \\times 1000 = ${gb * 1000}$ MB. $${tidy(gb * 1000)} \\div ${rate} = ${min * 60}$ seconds. $${min * 60} \\div 60 = ${min}$` };
        },
        function tiles(rng) {
            const s = rc(rng, [20, 25, 40, 50]), a = ri(rng, 6, 20) * s / 100 * 2, b = ri(rng, 4, 14) * s / 100 * 2, k = Math.round(a * b * 1e4 / s / s), price = rc(rng, [4, 5, 6, 8]);
            if (a <= b || a > 9) return null;
            return { clue: `A floor is ${n(tidy(a))} m by ${n(tidy(b))} m. It is covered with square tiles that are ${n(s)} cm wide and cost ${cash(price)} each. Find the cost of the tiles.`, ...cashAnswer(k * price), worked: `The floor is $${tidy(a * 100)} \\times ${tidy(b * 100)} = ${tidy(a * b * 1e4)}$ cm². $${tidy(a * b * 1e4)} \\div ${s * s} = ${k}$ tiles. $${k} \\times ${price} = ${cashTex(k * price)}$` };
        },
        function howManyTimes(rng) {
            const [a, u, lo, hi, s, b, B] = rcFresh(rng, [['A bacterium', 'μm', 2, 8, 1, 'a grain of sand', 'mm'], ['A virus', 'nm', 50, 200, 25, 'a cell', 'μm'], ['A dust mite', 'μm', 100, 400, 50, 'an ant', 'mm']], 's6 times'), v = step(rng, lo, hi, s), k = rc(rng, [20, 40, 50, 80, 100, 120, 150]), big = tidy(v * k / 1000);
            if (tidy(big * 100) % 1) return null;
            return { clue: `${a} is ${n(v)} ${u} long, and ${b} is ${n(big)} ${B} long. How many times as long as the first is the second?`, ...amount(k, ' times'), worked: `$${big}$ ${B} is $${big} \\times 1000 = ${v * k}$ ${u}. $${v * k} \\div ${v} = ${k}$` };
        },
        function light(rng) {
            const t = ri(rng, 2, 9), far = rng() < 0.5, [u, e] = far ? ['minutes', 0] : rc(rng, [['microseconds', -6], ['nanoseconds', -9]]), v = far ? 3e8 * t * 60 : tidy(3e8 * t * 10 ** e);
            return far
                ? { clue: `Light travels at $3 \\times 10^{8}$ metres per second. How far does it travel in ${n(t)} minutes? Answer in metres, in {{constraint:scientific notation}}.`, ...scientificAnswer(v, 'm'), worked: `$${t} \\times 60 = ${t * 60}$ seconds. $3 \\times 10^{8} \\times ${t * 60} = ${scientific(v)}$` }
                : { clue: `Light travels at $3 \\times 10^{8}$ metres per second. How many metres does it travel in ${n(t)} ${u}?`, ...amount(v, ' m'), worked: `$${t}$ ${u} is $${t} \\times 10^{${e}}$ seconds. $3 \\times 10^{8} \\times ${t} \\times 10^{${e}} = ${v}$` };
        },
        function manyThings(rng) {
            const [thing, lo, hi, s, m] = rcFresh(rng, [['grain of sugar', 0.5, 0.8, 0.1, 'mg'], ['grain of rice', 20, 30, 1, 'mg'], ['poppy seed', 0.3, 0.6, 0.1, 'mg']], 's6 many'), one = step(rng, lo, hi, s), p = rc(rng, [5, 6]), c = ri(rng, 2, 9), kg = tidy(one * c * 10 ** p / 1e6);
            return { clue: `One ${thing} has a mass of ${n(one)} ${m}. Find the mass, in kilograms, of $${c} \\times 10^{${p}}$ of them.`, ...amount(kg, ' kg'), worked: `$${one} \\times ${c} \\times 10^{${p}} = ${tidy(one * c * 10 ** p)}$ mg. There are $10^{6}$ mg in a kilogram: $${tidy(one * c * 10 ** p)} \\div 10^{6} = ${kg}$` };
        },
    ],
};

// ── The trapezoidal rule ─────────────────────────────────────────────────────────
const RULE = '$A \\approx \\frac{h}{2}(d_f + d_l)$';
const survey = (h, d, more = {}) => ({ type: 'offset-survey', essential: true, at: d.map((_, i) => i * h), above: d, ...more });
const offsets = (rng, k, lo, hi) => Array.from({ length: k }, () => ri(rng, lo, hi));
/** The sums of the pairs of measurements, and the area they give. */
const strips = (h, d) => {
    const pairs = d.slice(1).map((v, i) => [d[i], v]), total = tidy(pairs.reduce((s, [a, b]) => s + a + b, 0));
    return { area: tidy(h / 2 * total), total, pairs };
};
/** The working: two applications written out, or the pairs added first when there are more. */
const ruleWork = (h, d) => {
    const { area, total, pairs } = strips(h, d);
    if (pairs.length === 1) return `$\\frac{${h}}{2} \\times (${d[0]} + ${d[1]}) = ${area}$`;
    if (pairs.length === 2) return `$\\frac{${h}}{2} \\times (${d[0]} + ${d[1]}) = ${tidy(h / 2 * (d[0] + d[1]))}$. $\\frac{${h}}{2} \\times (${d[1]} + ${d[2]}) = ${tidy(h / 2 * (d[1] + d[2]))}$. The total is $${area}$`;
    return `The pairs add to $${pairs.map(p => tidy(p[0] + p[1])).join(' + ')} = ${total}$. $\\frac{${h}}{2} \\times ${total} = ${area}$`;
};
const areaOf = (h, d, u = 'm²') => amount(strips(h, d).area, ` ${u}`);
const COUNT = ['', 'one application', 'two applications', 'three applications', 'four applications'];
const uneven = (d) => new Set(d).size > 1;
/** A block long enough for its drawing to have room for the lengths. */
const roomy = (h, d) => uneven(d) && h * (d.length - 1) > 0.8 * Math.max(...d);
const depths = (rng, k) => [0, ...Array.from({ length: k - 1 }, () => step(rng, 0.8, 4.6, 0.2)), 0];

const TRAPEZOIDAL = {
    Easy: [
        function oneStrip(rng) {
            const h = 2 * ri(rng, 6, 30), d = offsets(rng, 2, 15, 48);
            if (!roomy(h, d)) return null;
            return { clue: `One side of the block is nearly straight. Use ${COUNT[1]} of the trapezoidal rule to estimate its area.`, ...areaOf(h, d), worked: ruleWork(h, d), diagram: survey(h, d) };
        },
        function substitute(rng) {
            const h = 2 * ri(rng, 2, 15), d = offsets(rng, 2, 6, 40);
            return uneven(d) ? { clue: `Use ${RULE} to find $A$ when $h = ${h}$, $d_f = ${d[0]}$ and $d_l = ${d[1]}$.`, ...amount(strips(h, d).area), worked: ruleWork(h, d) } : null;
        },
        function inWords(rng) {
            const h = 2 * ri(rng, 5, 24), d = offsets(rng, 2, 8, 36), what = rcFresh(rng, ['garden bed', 'park', 'paddock', 'beach'], 's6 trap words');
            return uneven(d) ? { clue: `A ${what} is ${n(d[0])} m wide at one end and ${n(d[1])} m wide at the other. The ends are parallel and ${n(h)} m apart. Estimate the area with ${COUNT[1]} of the trapezoidal rule.`, ...areaOf(h, d), worked: ruleWork(h, d) } : null;
        },
        function stripWidth(rng) {
            const k = ri(rng, 2, 4), h = ri(rng, 4, 25);
            return { clue: `A lake is ${n(h * k)} m long. The trapezoidal rule is applied ${n(k)} times, with strips of equal width. How wide is each strip?`, ...amount(h, ' m'), worked: `$${h * k} \\div ${k} = ${h}$` };
        },
        function howMany(rng) {
            const k = ri(rng, 2, 4), h = ri(rng, 5, 20);
            return { clue: `Measurements are taken across a field every ${n(h)} m, from one end to the other. There are ${n(k + 1)} of them. How many applications of the trapezoidal rule do they allow?`, ...amount(k), worked: `Each strip lies between two measurements: $${k + 1} - 1 = ${k}$` };
        },
        function underCurve(rng) {
            const a = ri(rng, 2, 5), b = ri(rng, 1, 3), x0 = rc(rng, [0, 1]), h = 2, f = (x) => a + b * x + (x - x0) * (x0 + h - x) * 0.5, top = Math.ceil((f(x0 + h) + 2) / 2) * 2, d = [f(x0), f(x0 + h)];
            return { clue: `Use ${COUNT[1]} of the trapezoidal rule to estimate the shaded area.`, ...amount(strips(h, d).area, ' square units'), worked: ruleWork(h, d), diagram: curve(x0, h, 1, f, d, top) };
        },
        function crossSection(rng) {
            const h = 2 * ri(rng, 1, 6), a = step(rng, 1.2, 4.8, 0.2), b = step(rng, 1.2, 4.8, 0.2);
            return a !== b ? { clue: `A wall is ${n(h)} m long. It is ${n(a)} m high at one end and ${n(b)} m high at the other, with a curved top. Estimate its area with ${COUNT[1]} of the trapezoidal rule.`, ...areaOf(h, [a, b]), worked: ruleWork(h, [a, b]) } : null;
        },
    ],
    Medium: [
        function twoStrips(rng) {
            const h = 2 * ri(rng, 5, 25), d = offsets(rng, 3, 14, 48);
            return roomy(h, d) ? { clue: `The block has a river along one side. Use ${COUNT[2]} of the trapezoidal rule to estimate its area.`, ...areaOf(h, d), worked: ruleWork(h, d), diagram: survey(h, d, { curved: true }) } : null;
        },
        function fromTable(rng) {
            const h = 2 * ri(rng, 2, 12), d = offsets(rng, 3, 8, 40), [what, w] = rcFresh(rng, [['a lake', 'Width (m)'], ['a golf green', 'Width (m)'], ['a beach', 'Width (m)']], 's6 trap table');
            return uneven(d) ? { clue: `The table shows widths measured across ${what}. Estimate its area with ${COUNT[2]} of the trapezoidal rule.`, ...areaOf(h, d), worked: ruleWork(h, d), diagram: table(['Distance (m)', w], d.map((v, i) => [i * h, v])) } : null;
        },
        function totalLength(rng) {
            const h = ri(rng, 6, 30), d = offsets(rng, 3, 10, 50);
            return uneven(d) && h % 2 === 0 ? { clue: `A paddock is ${n(2 * h)} m long. Its width is ${n(d[0])} m at one end, ${n(d[1])} m halfway along and ${n(d[2])} m at the other end. Estimate its area with ${COUNT[2]} of the trapezoidal rule.`, ...areaOf(h, d), worked: `Each strip is $${2 * h} \\div 2 = ${h}$ m wide. The pairs add to $${d[0] + d[1]} + ${d[1] + d[2]} = ${d[0] + 2 * d[1] + d[2]}$. $\\frac{${h}}{2} \\times ${d[0] + 2 * d[1] + d[2]} = ${strips(h, d).area}$` } : null;
        },
        function drain(rng) {
            const h = 2 * ri(rng, 1, 4), m = step(rng, 1.4, 4.8, 0.2), what = rcFresh(rng, ['river', 'canal', 'creek'], 's6 drain');
            return { clue: `A ${what} is ${n(2 * h)} m wide. It is ${n(m)} m deep in the middle and has no depth at the banks. Estimate the area of its cross-section with ${COUNT[2]} of the trapezoidal rule.`, ...areaOf(h, [0, m, 0]), worked: ruleWork(h, [0, m, 0]) };
        },
        function curveTwo(rng) {
            const k = ri(rng, 2, 6), f = (x) => k + x * (4 - x), at = rc(rng, [[0, 2], [0, 1], [1, 1], [2, 1]]), [x0, h] = at, d = [0, 1, 2].map(i => f(x0 + i * h));
            return { clue: `The curve is $y = ${k} + 4x - x^2$. Use ${COUNT[2]} of the trapezoidal rule to estimate the shaded area.`, ...amount(strips(h, d).area, ' square units'), worked: `The heights are $${d.join('$, $')}$. The pairs add to $${d[0] + d[1]} + ${d[1] + d[2]} = ${d[0] + 2 * d[1] + d[2]}$. $\\frac{${h}}{2} \\times ${d[0] + 2 * d[1] + d[2]} = ${strips(h, d).area}$`, diagram: { type: 'curves', essential: true, x: [0, 5], y: [0, Math.ceil((k + 5) / 2) * 2], xStep: 1, yStep: 2, curves: [{ f: 'poly', c: [k, 4, -1], from: 0, to: 4 }], strips: [{ on: 0, from: x0, to: x0 + 2 * h, n: 2, kind: 'trapezium' }] } };
        },
        function overUnder(rng) {
            const out = rng() < 0.5, h = 2 * ri(rng, 3, 9);
            return { ...mcq(rng, `The curved side of a block bends ${out ? 'outwards' : 'inwards'} everywhere. The area is estimated with the trapezoidal rule, using strips ${n(h)} m wide. How does the estimate compare with the true area?`, [out ? 'It is too small' : 'It is too large', out ? 'It is too large' : 'It is too small', 'It is exact', 'It could be either']), worked: `The straight top of each strip lies ${out ? 'inside' : 'outside'} the block, because the side bends ${out ? 'outwards' : 'inwards'}` };
        },
        function depthVolume(rng) {
            const h = 2 * ri(rng, 2, 10), d = offsets(rng, 2, 8, 30), t = rc(rng, [0.2, 0.25, 0.5, 1.5, 2]), a = strips(h, d).area, v = tidy(a * t);
            if (!uneven(d) || tidy(v * 10) % 1) return null;
            return { clue: `A pond is ${n(d[0])} m wide at one end, ${n(d[1])} m wide at the other and ${n(h)} m long. Its depth is ${n(t)} m all over. Estimate its volume with ${COUNT[1]} of the trapezoidal rule.`, ...amount(v, ' m³'), worked: `The area is about $\\frac{${h}}{2} \\times (${d[0]} + ${d[1]}) = ${a}$ m². $${a} \\times ${t} = ${v}$` };
        },
    ],
    Hard: [
        function fourStrips(rng) {
            const h = rc(rng, [8, 10, 12, 15, 20]), d = offsets(rng, 5, 18, 45), price = rc(rng, [2, 3, 4, 5]), a = strips(h, d).area;
            return { clue: `The block has a river along one side. Use ${COUNT[4]} of the trapezoidal rule to estimate its area, and so the cost of grass seed at ${cash(price)} a square metre.`, ...cashAnswer(tidy(a * price)), worked: `${ruleWork(h, d)} m². $${a} \\times ${price} = ${cashTex(tidy(a * price))}$`, diagram: survey(h, d, { curved: true }) };
        },
        function damCapacity(rng) {
            const h = rc(rng, [10, 20, 30]), d = offsets(rng, 4, 20, 70), t = rc(rng, [1.5, 2, 2.5, 3, 4]), a = strips(h, d).area, v = tidy(a * t);
            if (!Number.isInteger(v)) return null;
            return { clue: `The table shows widths across a dam that is ${n(t)} m deep all over. Use ${COUNT[3]} of the trapezoidal rule to estimate its capacity in kilolitres. ($1$ m³ holds $1$ kL)`, ...amount(v, ' kL'), worked: `${ruleWork(h, d)} m². $${a} \\times ${t} = ${v}$ m³`, diagram: table(['Distance (m)', 'Width (m)'], d.map((x, i) => [i * h, x])) };
        },
        function river(rng) {
            const h = rc(rng, [2, 3, 4, 5]), d = depths(rng, 4), a = strips(h, d).area, s = rc(rng, [0.5, 1.5, 2]), v = tidy(a * s);
            if (tidy(v * 10) % 1) return null;
            return { clue: `The table shows the depth of a river. The water moves at ${n(s)} m per second. Use ${COUNT[4]} of the trapezoidal rule to estimate the volume of water that passes each second.`, ...amount(v, ' m³'), worked: `${ruleWork(h, d)} m². $${a} \\times ${s} = ${v}$`, diagram: table(['Distance from bank (m)', 'Depth (m)'], d.map((x, i) => [i * h, x])) };
        },
        function bothSides(rng) {
            const h = 2 * ri(rng, 4, 10), a = offsets(rng, 3, 10, 26), b = offsets(rng, 3, 8, 22), d = a.map((v, i) => v + b[i]);
            if (!roomy(h, d)) return null;
            return { clue: `The dashed line crosses a lake. Use ${COUNT[2]} of the trapezoidal rule to estimate the area of the whole lake.`, ...areaOf(h, d), worked: `The widths are $${d.join('$, $')}$. The pairs add to $${d[0] + d[1]} + ${d[1] + d[2]} = ${d[0] + 2 * d[1] + d[2]}$. $\\frac{${h}}{2} \\times ${d[0] + 2 * d[1] + d[2]} = ${strips(h, d).area}$`, diagram: survey(h, a, { below: b, curved: true }) };
        },
        function missing(rng) {
            const h = 2 * ri(rng, 4, 15), d = offsets(rng, 3, 12, 44), a = strips(h, d).area;
            if (!roomy(h, d)) return null;
            return { clue: `With ${COUNT[2]} of the trapezoidal rule, the area of the block is estimated as ${n(a)} m². Find the missing measurement.`, ...amount(d[1], ' m'), worked: `The pairs add to $${a} \\div ${h / 2} = ${a / (h / 2)}$. The middle one is used twice, so $${a / (h / 2)} - ${d[0]} - ${d[2]} = ${2 * d[1]}$. $${2 * d[1]} \\div 2 = ${d[1]}$`, diagram: survey(h, d, { hide: [1] }) };
        },
        function error(rng) {
            const h = 2 * ri(rng, 2, 8), d = offsets(rng, 3, 10, 40), a = strips(h, d).area, pc = rc(rng, [4, 5, 8, 10, 20]), t = tidy(a / (1 - pc / 100));
            if (!uneven(d) || !Number.isInteger(t)) return null;
            return { clue: `Widths of ${n(d[0])} m, ${n(d[1])} m and ${n(d[2])} m are measured every ${n(h)} m along a pond with a true area of ${n(t)} m². By what percentage is the trapezoidal rule estimate too small?`, ...say(`$${pc}$%`), answer: String(pc), worked: `The estimate is $\\frac{${h}}{2} \\times (${d[0] + d[1]} + ${d[1] + d[2]}) = ${a}$. It is $${t} - ${a} = ${tidy(t - a)}$ too small. $\\frac{${tidy(t - a)}}{${t}} \\times 100 = ${pc}$` };
        },
        function road(rng) {
            const h = rc(rng, [2, 4, 5, 6]), d = depths(rng, 4), a = strips(h, d).area, L = rc(rng, [20, 25, 40, 50, 100]), v = tidy(a * L);
            if (!Number.isInteger(v)) return null;
            return { clue: `The table shows the depth of a trench across its width. The trench is ${n(L)} m long. Use ${COUNT[4]} of the trapezoidal rule to estimate the volume of soil taken out.`, ...amount(v, ' m³'), worked: `${ruleWork(h, d)} m². $${a} \\times ${L} = ${v}$`, diagram: table(['Distance across (m)', 'Depth (m)'], d.map((x, i) => [i * h, x])) };
        },
    ],
};
/** The area under a gentle curve through the heights `d`, with its strips drawn. */
function curve(x0, h, k, f, d, top) {
    // f(x) = a + bx + ½(x − x0)(x0 + h − x), written out as a polynomial
    const c0 = f(0), c2 = -0.5, c1 = tidy(f(1) - c0 - c2);
    return { type: 'curves', essential: true, x: [0, x0 + h * k + 1], y: [0, top], xStep: 1, yStep: top > 8 ? 2 : 1, curves: [{ f: 'poly', c: [c0, c1, c2] }], strips: [{ on: 0, from: x0, to: x0 + h * k, n: k, kind: 'trapezium' }] };
}

export const MEASUREMENT_KINDS = { units: UNITS, area: AREA, surface: SURFACE, volume: VOLUME, trapezoidal: TRAPEZOIDAL };
export { fair, is, measured, near };
