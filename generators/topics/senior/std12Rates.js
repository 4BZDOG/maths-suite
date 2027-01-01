// generators/topics/senior/std12Rates.js — Year 12 Standard, Ratios and rates (MST-12-S1-05 and
// MST-12-S2-05), second half: rates and best buys, speed and fuel consumption, and, for Standard 2,
// the energy that appliances use.
//   Easy   — a unit rate, or one use of a rate
//   Medium — change both units, a best buy, a cost
//   Hard   — compare over a year, a trip in parts, two rates at once

import { pickName, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, eq, hoursMinutes, merged, n, onEdge, say, step, table, thin, inCents } from '../../shared/senior.js';
import { is, measured, near } from '../../shared/measures.js';

const cents = (v) => round(v, 2);
const isCents = (v) => Math.abs(v - cents(v)) < 1e-9;

// ── Rates and best buys ─────────────────────────────────────────────────────────
// Goods sold in packs: [name, unit, sizes, price for 100 g or mL in cents, from and to]
const GOODS = [['coffee', 'g', [200, 250, 400, 500, 1000], 300, 600], ['rice', 'g', [500, 750, 1000, 2000, 5000], 20, 60], ['olive oil', 'mL', [250, 375, 500, 750, 1000], 120, 260], ['washing powder', 'g', [500, 1000, 2000, 4000], 40, 90], ['orange juice', 'mL', [250, 500, 1000, 2000], 20, 70], ['yoghurt', 'g', [150, 200, 500, 1000], 50, 130], ['shampoo', 'mL', [200, 250, 400, 500, 1000], 100, 260], ['cereal', 'g', [250, 375, 500, 750, 1000], 60, 140]];
/** `count` packs of one thing with whole-cent prices and unit prices at least 3% apart. */
function packs(rng, count, key) {
    const [name, unit, sizes, a, b] = rcFresh(rng, GOODS, `s12 goods ${key}`), base = ri(rng, a, b);
    const list = shuffled(rng, sizes).slice(0, count).map(s => { const p = cents(Math.max(0.5, Math.round(base * (0.85 + 0.3 * rng()) * s / 100 / 5) * 5 / 100)); return { s, p, u: p / s * 100 }; });
    const by = [...list].sort((x, y) => x.u - y.u);
    if (list.length < count || by.some((x, i) => i && x.u / by[i - 1].u < 1.03) || list.some(x => onEdge(x.u, 2)) || new Set(list.map(x => round(x.u, 2))).size < count) return null;
    return { name, unit, list, best: by[0], next: by[1] };
}
const perHundred = (x) => `$${x.p.toFixed(2)} \\div ${x.s} \\times 100 ${eq(x.u, cents(x.u))} ${cashTex(cents(x.u))}$`;
const RATES = {
    Easy: [
        function unitRate(rng) {
            const [what, a, b, lo, hi, s] = rcFresh(rng, [['A printer prints', 'pages', 'minutes', 12, 45, 1], ['A tap fills', 'L', 'minutes', 6, 25, 0.5], ['A machine packs', 'boxes', 'hours', 40, 180, 5], ['A pump moves', 'kL', 'hours', 8, 60, 1], ['A courier delivers', 'parcels', 'hours', 11, 30, 1]], 's12 unit rate'), r = step(rng, lo, hi, s), t = ri(rng, 3, 9), one = b.slice(0, -1);
            return { clue: `${what} ${n(r * t)} ${a} in ${n(t)} ${b}. Find the rate in ${a} per ${one}.`, ...amount(r, ` ${a} per ${one}`), worked: `$${r * t} \\div ${t} = ${r}$` };
        },
        function useRate(rng) {
            const [what, unit, lo, hi, s] = rcFresh(rng, [['Potatoes cost', 'kg', 2, 6, 0.2], ['Fabric costs', 'm', 8, 30, 0.5], ['Diesel costs', 'L', 1.6, 2.3, 0.1], ['Topsoil costs', 'm³', 45, 90, 5], ['Turf costs', 'm²', 9, 18, 0.5]], 's12 use rate'), r = step(rng, lo, hi, s), q = ri(rng, 4, 45), v = cents(r * q);
            return { clue: `${what} ${cash(r)} ${{ kg: 'a kilogram', m: 'a metre', L: 'a litre', 'm³': 'a cubic metre', 'm²': 'a square metre' }[unit]}. Find the cost of ${n(q)} ${unit}.`, ...cashAnswer(v), worked: `$${q} \\times ${r.toFixed(2)} = ${cashTex(v)}$` };
        },
        function perHundredGrams(rng) {
            const P = packs(rng, 2, 'one'), x = P && P.list[0];
            return P && isCents(x.u) ? { clue: `A ${n(x.s)} ${P.unit} pack of ${P.name} costs ${cash(x.p)}. Find the cost for ${n(100)} ${P.unit}.`, ...cashAnswer(cents(x.u)), worked: perHundred(x) } : null;
        },
        function wage(rng) {
            const who = pickName(rng), r = step(rng, 24, 48, 0.5), h = ri(rng, 5, 38);
            return { clue: `${who} earns ${cash(cents(r * h))} for ${n(h)} hours of work. Find the hourly rate of pay.`, ...cashAnswer(r), worked: `$${cents(r * h)} \\div ${h} = ${cashTex(r)}$` };
        },
        function heartRate(rng) {
            const b = ri(rng, 14, 38), s = rc(rng, [15, 20, 30]), k = 60 / s;
            return { clue: `${pickName(rng)} counts ${n(b)} heartbeats in ${n(s)} seconds. Find the heart rate in beats per minute.`, ...amount(b * k, ' beats per minute'), worked: `There are $60 \\div ${s} = ${k}$ lots of $${s}$ seconds in a minute. $${b} \\times ${k} = ${b * k}$` };
        },
        function timeFromRate(rng) {
            const r = ri(rng, 6, 25), t = ri(rng, 8, 60);
            return { clue: `A hose runs at ${n(r)} L per minute. How many minutes does it take to fill a tank of ${n(r * t)} L?`, ...amount(t, ' minutes'), worked: `$${r * t} \\div ${r} = ${t}$` };
        },
    ],
    Medium: [
        function bestOfTwo(rng) {
            const P = packs(rng, 2, 'two');
            return P && { ...say(`The ${n(P.best.s)} ${P.unit} pack`), clue: `${P.name[0].toUpperCase()}${P.name.slice(1)} is sold in packs of ${n(P.list[0].s)} ${P.unit} for ${cash(P.list[0].p)} and ${n(P.list[1].s)} ${P.unit} for ${cash(P.list[1].p)}. Which is the better buy?`, worked: `For $100$ ${P.unit}: ${P.list.map(perHundred).join(' and ')}` };
        },
        function toMetres(rng) {
            const v = rc(rng, [18, 27, 36, 45, 54, 63, 72, 81, 90, 99, 108, 126, 144]), who = rcFresh(rng, ['A car', 'A train', 'A motorbike', 'A cheetah', 'A truck'], 's12 movers');
            return { clue: `${who} travels at ${n(v)} km/h. Write this speed in metres per second.`, ...amount(v / 3.6 === round(v / 3.6, 2) ? v / 3.6 : round(v / 3.6, 2), ' m/s'), worked: `$${v}$ km is $${thin(v * 1000)}$ m, and an hour is $3600$ s. $${v * 1000} \\div 3600 = ${round(v / 3.6, 2)}$` };
        },
        function toKilometres(rng) {
            const v = step(rng, 2.5, 40, 0.5), who = rcFresh(rng, ['A sprinter', 'A cyclist', 'A drone', 'A dolphin', 'The wind', 'A ferry'], 's12 movers 2');
            return { clue: `${who} moves at ${n(v)} m/s. Write this speed in km/h.`, ...amount(round(v * 3.6, 2), ' km/h'), worked: `In an hour that is $${v} \\times 3600 = ${thin(v * 3600)}$ m, or $${round(v * 3.6, 2)}$ km` };
        },
        function dripToLitres(rng) {
            const [what, lo, hi] = rcFresh(rng, [['A tap drips', 5, 40], ['A drip line waters a garden', 20, 120], ['A medical drip runs', 2, 10]], 's12 drip'), r = step(rng, lo, hi, 5) || lo, v = round(r * 60 / 1000, 3);
            return { clue: `${what} at ${n(r)} mL per minute. Write this rate in litres per hour.`, ...amount(v, ' L/h'), worked: `$${r} \\times 60 = ${thin(r * 60)}$ mL in an hour, and $${thin(r * 60)} \\div 1000 = ${v}$ L` };
        },
        function leakDay(rng) {
            const r = ri(rng, 3, 30), d = rc(rng, [1, 7, 30]), v = round(r * 60 * 24 * d / 1000, 3);
            return { clue: `A tap leaks ${n(r)} mL every minute. How many litres are lost in ${d === 1 ? 'a day' : `${n(d)} days`}?`, ...amount(v, ' L'), worked: `$${r} \\times 60 \\times 24${d === 1 ? '' : ` \\times ${d}`} = ${thin(r * 1440 * d)}$ mL. $${thin(r * 1440 * d)} \\div 1000 = ${v}$` };
        },
        function heartTarget(rng) {
            const age = ri(rng, 16, 65), [a, b] = rc(rng, [[50, 70], [60, 80], [65, 85], [70, 85]]), m = 220 - age, lo = m * a / 100, hi = m * b / 100;
            return onEdge(lo, 0) || onEdge(hi, 0) ? null : { clue: `A person's maximum heart rate is about $220 -$ age. ${pickName(rng)} is ${n(age)} and trains at ${n(a)}% to ${n(b)}% of the maximum. Find the target range, to the nearest beat per minute.`, ...say(`${n(round(lo, 0))} to ${n(round(hi, 0))} beats per minute`), worked: `Maximum: $220 - ${age} = ${m}$. $${a / 100} \\times ${m} ${is(lo, 0)}$ and $${b / 100} \\times ${m} ${is(hi, 0)}$` };
        },
        function sprayRate(rng) {
            const [what, unit] = rcFresh(rng, [['Fertiliser is spread', 'kg'], ['Weed spray is used', 'L'], ['Grass seed is sown', 'kg']], 's12 spread'), r = ri(rng, 2, 40), L = 50 * ri(rng, 3, 16), W = 50 * ri(rng, 2, 10), ha = L * W / 10000, v = round(r * ha, 3);
            return L > W ? { clue: `${what} at ${n(r)} ${unit} per hectare. How much is needed for a paddock ${n(L)} m by ${n(W)} m? ($1$ ha is $10\\,000$ m²)`, ...amount(v, ` ${unit}`), worked: `The area is $${L} \\times ${W} \\div 10\\,000 = ${ha}$ ha. $${r} \\times ${ha} = ${v}$` } : null;
        },
    ],
    Hard: [
        function bestOfThree(rng) {
            const P = packs(rng, 3, 'three');
            return P && { clue: `The table shows three packs of ${P.name}. Which is the best buy, and what does it cost for ${n(100)} ${P.unit}, to the nearest cent?`, ...say(`${n(P.best.s)} ${P.unit}, at $${cashTex(cents(P.best.u))}$`), worked: P.list.map(x => `$${x.s}$ ${P.unit}: ${perHundred(x)}`).join('\n'), diagram: table([`Size (${P.unit})`, 'Price ($)'], P.list.map(x => [x.s, x.p.toFixed(2)])) };
        },
        function savePerYear(rng) {
            const P = packs(rng, 2, 'year'), w = P && rc(rng, [2, 3, 4]), big = P && Math.max(P.list[0].s, P.list[1].s);
            if (!P || P.best.s !== big || big < 500) return null;
            const small = P.next, T = big * w, a = T / small.s * small.p, b = w * P.best.p;
            return Number.isInteger(T / small.s) && a - b >= 1 && isCents(a - b) ? { clue: `A family uses ${n(T)} ${P.unit} of ${P.name} each month. A ${n(small.s)} ${P.unit} pack costs ${cash(small.p)} and a ${n(big)} ${P.unit} pack costs ${cash(P.best.p)}. How much is saved in a year by buying the larger packs?`, ...cashAnswer(cents(12 * (a - b))), worked: `Small packs: $${T} \\div ${small.s} \\times ${small.p.toFixed(2)} = ${cashTex(cents(a))}$ a month\nLarge packs: $${T} \\div ${big} \\times ${P.best.p.toFixed(2)} = ${cashTex(cents(b))}$ a month\n$12 \\times (${inCents(a)} - ${inCents(b)}) = ${cashTex(cents(12 * (a - b)))}$` } : null;
        },
        function twoTaps(rng) {
            const a = ri(rng, 5, 20), b = ri(rng, 4, 18), t = ri(rng, 10, 60), leak = ri(rng, 1, 3), net = a + b - leak;
            return a !== b ? { clue: `Two hoses fill a pool at ${n(a)} L and ${n(b)} L per minute. The pool loses ${n(leak)} L per minute through a leak. How long does it take to add ${n(net * t * 10)} L?`, ...say(`${hoursMinutes(t * 10)}`), worked: `In a minute the pool gains $${a} + ${b} - ${leak} = ${net}$ L\n$${net * t * 10} \\div ${net} = ${t * 10}$ minutes\nThat is ${hoursMinutes(t * 10)}` } : null;
        },
        function heartYear(rng) {
            const b = ri(rng, 58, 92), days = rc(rng, [7, 30, 365]), v = b * 60 * 24 * days;
            return { clue: `A heart beats ${n(b)} times a minute. Each beat pumps ${n(70)} mL of blood. How many litres does it pump in ${n(days)} days?`, ...amount(round(v * 70 / 1000, 2), ' L'), worked: `Beats in a day: $${b} \\times 60 \\times 24 = ${thin(b * 1440)}$\nBlood in a day: $${thin(b * 1440)} \\times 70 \\div 1000 = ${thin(round(b * 100.8, 2))}$ L\n$${days} \\times ${thin(round(b * 100.8, 2))} = ${thin(round(v * 70 / 1000, 2))}$` };
        },
        function joinedWork(rng) {
            const [A, B] = shuffled(rng, ['Machine A', 'Machine B']), a = 10 * ri(rng, 4, 20), b = 10 * ri(rng, 3, 18), h = ri(rng, 2, 5), t = ri(rng, 2, 6), T = a * h + (a + b) * t;
            return a !== b ? { clue: `${A} packs ${n(a)} boxes an hour and ${B} packs ${n(b)}. ${A} works alone for ${n(h)} hours, then both work until ${n(T)} boxes are packed. How many hours does the whole job take?`, ...amount(h + t, ' hours'), worked: `${A} alone packs $${a} \\times ${h} = ${a * h}$ boxes, leaving $${T} - ${a * h} = ${T - a * h}$\nTogether they pack $${a} + ${b} = ${a + b}$ an hour: $${T - a * h} \\div ${a + b} = ${t}$ hours\n$${h} + ${t} = ${h + t}$` } : null;
        },
        function whichJob(rng) {
            const r = step(rng, 27, 42, 0.5), h = ri(rng, 20, 38), s = 1000 * ri(rng, 30, 78), w = s / 52, a = r * h;
            return Math.abs(a - w) < 25 || Math.abs(a - w) > 300 || onEdge(w, 2) || onEdge(a - w, 2) ? null : { clue: `Job A pays ${cash(r)} an hour for ${n(h)} hours a week. Job B pays ${cash(s)} a year. Using $52$ weeks in a year, which job pays more for a week, and by how much, to the nearest cent?`, ...say(`Job ${a > w ? 'A' : 'B'}, by ${cash(cents(Math.abs(a - w)))}`), worked: `Job A: $${r} \\times ${h} = ${cashTex(cents(a))}$\nJob B: $${s} \\div 52 ${eq(w, cents(w))} ${cashTex(cents(w))}$\n$${cents(Math.max(a, cents(w)))} - ${cents(Math.min(a, cents(w)))} = ${cashTex(cents(Math.abs(a - cents(w))))}$` };
        },
    ],
};

// ── Speed and fuel consumption ──────────────────────────────────────────────────
const CARS = ['small car', 'family car', 'utility', 'van', 'campervan', 'four-wheel drive'];
const TOWNS = [['Sydney', 'Canberra', 285], ['Newcastle', 'Tamworth', 280], ['Wagga Wagga', 'Albury', 125], ['Dubbo', 'Bourke', 370], ['Orange', 'Bathurst', 55], ['Lismore', 'Grafton', 135], ['Broken Hill', 'Cobar', 455]];
const fuel = (rng) => step(rng, 5.5, 14, 0.5);
/** A trip there and back as straight segments on whole hours: out, rest, home. */
function trip(rng) {
    const a = ri(rng, 1, 4), b = ri(rng, 1, 2), c = ri(rng, 1, 4), v = 10 * ri(rng, 2, 10), D = v * a, y = D > 120 ? 40 : 20;
    return D % c || D % y || D / c > 100 || D > 240 || D < 60 || a === c ? null : { a, b, c, D, v, w: D / c, diagram: { type: 'distance-time', essential: true, xMax: a + b + c, xStep: 1, yMax: D + y, yStep: y, pts: [[0, 0], [a, D], [a + b, D], [a + b + c, 0]] } };
}
const whole = (h) => (h === 1 ? 'one hour' : `${n(h)} hours`);
const FUEL = {
    Easy: [
        function averageSpeed(rng) {
            const v = 5 * ri(rng, 8, 21), t = step(rng, 1.5, 6, 0.5);
            return { clue: `A car travels ${n(v * t)} km in ${n(t)} hours. Find its average speed.`, ...amount(v, ' km/h'), worked: `$${v * t} \\div ${t} = ${v}$` };
        },
        function fuelForTrip(rng) {
            const c = fuel(rng), d = 100 * ri(rng, 2, 12), car = rcFresh(rng, CARS, 's12 cars');
            return { clue: `A ${car} uses ${n(c)} L of fuel for every ${n(100)} km. How much fuel does it use for ${n(d)} km?`, ...amount(round(c * d / 100, 2), ' L'), worked: `There are $${d} \\div 100 = ${d / 100}$ lots of $100$ km. $${d / 100} \\times ${c} = ${round(c * d / 100, 2)}$` };
        },
        function readTrip(rng) {
            const T = trip(rng);
            return T && { clue: 'The graph shows a trip from home and back. How far from home is the stop?', ...amount(T.D, ' km'), worked: `The flat part of the graph is level with $${T.D}$ km`, diagram: T.diagram };
        },
        function restTime(rng) {
            const T = trip(rng);
            return T && { clue: 'The graph shows a trip from home and back. For how long is the traveller stopped?', ...say(T.b === 1 ? '1 hour' : `${n(T.b)} hours`), worked: `The graph is flat from $${T.a}$ h to $${T.a + T.b}$ h: $${T.a + T.b} - ${T.a} = ${T.b}$`, diagram: T.diagram };
        },
        function distance(rng) {
            const v = 5 * ri(rng, 10, 22), t = step(rng, 1.5, 7, 0.5);
            return { clue: `A bus averages ${n(v)} km/h for ${n(t)} hours. How far does it travel?`, ...amount(v * t, ' km'), worked: `$${v} \\times ${t} = ${v * t}$` };
        },
        function stopping(rng) {
            const a = ri(rng, 10, 32), b = ri(rng, 12, 70);
            return { clue: `A driver reacts over a distance of ${n(a)} m and then brakes over ${n(b)} m. Find the stopping distance.`, ...amount(a + b, ' m'), worked: `$${a} + ${b} = ${a + b}$` };
        },
    ],
    Medium: [
        function consumption(rng) {
            const c = step(rng, 5.6, 13.8, 0.2), d = 50 * ri(rng, 6, 16), L = round(c * d / 100, 2);
            return { clue: `A ${rcFresh(rng, CARS, 's12 cars')} uses ${n(L)} L of fuel to travel ${n(d)} km. Find its fuel consumption in litres per ${n(100)} km.`, ...amount(c, ' L/100 km'), worked: `$\\frac{${L}}{${d}} \\times 100 = ${c}$` };
        },
        function tripCost(rng) {
            const [a, b, d] = rcFresh(rng, TOWNS, 's12 towns'), c = fuel(rng), p = step(rng, 1.7, 2.3, 0.05), L = d * c / 100, v = L * p;
            return onEdge(v, 2) ? null : { clue: `From ${a} to ${b} is about ${n(d)} km. A car uses ${n(c)} L per ${n(100)} km, and fuel costs ${cash(p)} a litre. Find the cost of the fuel${isCents(v) ? '' : ', to the nearest cent'}.`, ...cashAnswer(cents(v)), worked: `The trip uses $${d} \\div 100 \\times ${c} = ${round(L, 4)}$ L. $${round(L, 4)} \\times ${p.toFixed(2)} ${eq(v, cents(v))} ${cashTex(cents(v))}$` };
        },
        function fullTank(rng) {
            const c = rc(rng, [5, 6, 7.5, 8, 9, 10, 12, 12.5]), T = 5 * ri(rng, 8, 18), v = T / c * 100;
            return { clue: `A car uses ${n(c)} L per ${n(100)} km and has a ${n(T)} L tank. How far can it travel on a full tank${near(v, 0)}?`, ...measured(v, 0, 'km'), worked: `$\\frac{${T}}{${c}} \\times 100 ${is(v, 0)}$` };
        },
        function speedHome(rng) {
            const T = trip(rng);
            return T && { clue: 'The graph shows a trip from home and back. Find the average speed on the way home.', ...amount(T.w, ' km/h'), worked: `The way home is $${T.D}$ km and takes $${T.a + T.b + T.c} - ${T.a + T.b} = ${T.c}$ h. $${T.D} \\div ${T.c} = ${T.w}$`, diagram: T.diagram };
        },
        function travelTime(rng) {
            const v = rc(rng, [50, 60, 75, 80, 90, 100, 110]), m = 6 * ri(rng, 12, 60), d = v * m / 60;
            return Number.isInteger(d) && m % 60 ? { clue: `A driver travels ${n(d)} km at an average speed of ${n(v)} km/h. How long does the trip take, in hours and minutes?`, answer: hoursMinutes(m).replace(/\$/g, ''), answerDisplay: hoursMinutes(m), worked: `$${d} \\div ${v} = ${round(m / 60, 2)}$ h, and $${round(m / 60 % 1, 2)} \\times 60 = ${m % 60}$ min` } : null;
        },
        function reaction(rng) {
            const v = rc(rng, [36, 54, 72, 90, 108]), t = rc(rng, [0.8, 1, 1.2, 1.5, 2]), b = ri(rng, 15, 75), d = round(v / 3.6 * t, 2);
            return { clue: `A car travels at ${n(v)} km/h. The driver takes ${t === 1 ? 'one second' : `${n(t)} seconds`} to react, then the car travels ${n(b)} m while braking. Find the stopping distance.`, ...amount(round(d + b, 2), ' m'), worked: `The speed is $${v * 1000} \\div 3600 = ${v / 3.6}$ m/s. $${v / 3.6} \\times ${t} + ${b} = ${round(d + b, 2)}$`.replace(/(\d+\.\d{4})\d+/g, '$1') };
        },
    ],
    Hard: [
        function twoCars(rng) {
            const D = 1000 * ri(rng, 10, 22), a = step(rng, 5, 7.5, 0.5), b = a + step(rng, 1.5, 5, 0.5), p = step(rng, 1.7, 2.3, 0.1), v = cents(D / 100 * (b - a) * p);
            return { clue: `Car A uses ${n(a)} L per ${n(100)} km and car B uses ${n(b)} L per ${n(100)} km. Each travels ${n(D)} km in a year, and fuel costs ${cash(p)} a litre. How much less does car A cost for fuel in a year?`, ...cashAnswer(v), worked: `Car A: $${D} \\div 100 \\times ${a} = ${D / 100 * a}$ L\nCar B: $${D} \\div 100 \\times ${b} = ${D / 100 * b}$ L\n$(${D / 100 * b} - ${D / 100 * a}) \\times ${p.toFixed(2)} = ${cashTex(v)}$` };
        },
        function twoSpeeds(rng) {
            const v = rc(rng, [50, 60, 80]), w = rc(rng, [90, 100, 110]), a = ri(rng, 1, 3), b = ri(rng, 1, 4), D = v * a + w * b, s = D / (a + b);
            return onEdge(s, 1) || a === b ? null : { clue: `A truck travels for ${whole(a)} at ${n(v)} km/h, then for ${whole(b)} at ${n(w)} km/h. Find its average speed for the whole trip${near(s, 1)}.`, ...measured(s, 1, 'km/h'), worked: `Distance: $${v} \\times ${a} + ${w} \\times ${b} = ${D}$ km\nTime: $${a} + ${b} = ${a + b}$ h\n$${D} \\div ${a + b} ${is(s, 1)}$` };
        },
        function electricCar(rng) {
            const d = 100 * ri(rng, 3, 12), c = step(rng, 6, 10, 0.5), p = step(rng, 1.7, 2.2, 0.1), e = ri(rng, 14, 20), q = step(rng, 0.25, 0.4, 0.05), A = d / 100 * c * p, B = d / 100 * e * q;
            return isCents(A) && isCents(B) ? { clue: `A petrol car uses ${n(c)} L per ${n(100)} km at ${cash(p)} a litre. An electric car uses ${n(e)} kWh per ${n(100)} km at ${cash(q)} a kWh. How much less does the electric car cost to run for ${n(d)} km?`, ...cashAnswer(cents(A - B)), worked: `Petrol: $${d / 100} \\times ${c} \\times ${p.toFixed(2)} = ${cashTex(cents(A))}$\nElectric: $${d / 100} \\times ${e} \\times ${q.toFixed(2)} = ${cashTex(cents(B))}$\n$${inCents(A)} - ${inCents(B)} = ${cashTex(cents(A - B))}$` } : null;
        },
        function fromPumpToTrip(rng) {
            const c = rc(rng, [6, 7.5, 8, 9, 10, 12]), p = step(rng, 1.7, 2.2, 0.05), L = ri(rng, 15, 45), v = L / c * 100;
            return isCents(p * L) ? { clue: `${pickName(rng)} spends ${cash(cents(p * L))} on fuel at ${cash(p)} a litre. The car uses ${n(c)} L per ${n(100)} km. How far can it travel on this fuel${near(v, 0)}?`, ...measured(v, 0, 'km'), worked: `Fuel: $${cents(p * L)} \\div ${p.toFixed(2)} = ${L}$ L\nLots of $100$ km: $\\frac{${L}}{${c}}$\n$\\frac{${L}}{${c}} \\times 100 ${is(v, 0)}$` } : null;
        },
        function wholeTrip(rng) {
            const T = trip(rng);
            if (!T) return null;
            const t = T.a + T.c, s = 2 * T.D / t;
            return onEdge(s, 1) ? null : { clue: `The graph shows a trip from home and back. Find the average speed while moving, leaving out the stop${near(s, 1)}.`, ...measured(s, 1, 'km/h'), worked: `Distance: $2 \\times ${T.D} = ${2 * T.D}$ km\nTime moving: $${T.a} + ${T.c} = ${t}$ h\n$${2 * T.D} \\div ${t} ${is(s, 1)}$`, diagram: T.diagram };
        },
        function arrival(rng) {
            const [a, b, d] = rcFresh(rng, TOWNS, 's12 towns'), v = rc(rng, [80, 90, 100]), m = d / v * 60, rest = rc(rng, [15, 20, 30, 45]), h = ri(rng, 6, 9), end = h * 60 + m + rest;
            return Number.isInteger(m) && d > 100 ? { clue: `A family leaves ${a} at $${h}$:$00$ am and drives ${n(d)} km to ${b} at an average of ${n(v)} km/h. They stop for ${n(rest)} minutes. When do they arrive?`.replace('$:$', ':'), ...say(`$${Math.floor(end / 60) % 12 || 12}:${String(end % 60).padStart(2, '0')}$ ${end < 720 ? 'am' : 'pm'}`), worked: `Driving: $${d} \\div ${v} \\times 60 = ${m}$ min\nWith the stop: $${m} + ${rest} = ${m + rest}$ min, or ${hoursMinutes(m + rest)}\nAdd this to $${h}:00$ am` } : null;
        },
    ],
};

// ── Energy that appliances use: Standard 2 only ─────────────────────────────────
// [name, watts from, to, step, hours a day]
const THINGS = [['heater', 1500, 2400, 100, [2, 6]], ['television', 100, 250, 10, [3, 8]], ['kettle', 1800, 2400, 100, [1, 1]], ['air conditioner', 2000, 3500, 100, [2, 8]], ['clothes dryer', 1800, 2500, 100, [1, 2]], ['desktop computer', 200, 400, 50, [4, 9]], ['pool pump', 750, 1500, 50, [4, 8]]].filter(t => t[0] !== 'kettle');
const thing = (rng, key) => { const [name, a, b, s, h] = rcFresh(rng, THINGS, `s12 energy ${key}`); return { name, art: name === 'air conditioner' ? 'An' : 'A', W: step(rng, a, b, s), h: ri(rng, ...h) }; };
const daily = (h) => (h === 1 ? 'one hour a day' : `${n(h)} hours a day`);
const ENERGY = {
    Easy: [
        function energyUsed(rng) {
            const t = thing(rng, 'used'), h = ri(rng, 2, 12), k = t.W / 1000;
            return { clue: `${t.art} ${t.name} has a power of ${n(k)} kW. How much energy does it use in ${n(h)} hours?`, ...amount(round(k * h, 3), ' kWh'), worked: `$${k} \\times ${h} = ${round(k * h, 3)}$` };
        },
    ],
    Medium: [
        function costToRun(rng) {
            const t = thing(rng, 'cost'), days = rc(rng, [7, 30, 90]), r = ri(rng, 26, 42), E = round(t.W / 1000 * t.h * days, 3), v = E * r / 100;
            return onEdge(v, 2) ? null : { clue: `${t.art} ${n(t.W)} W ${t.name} runs for ${daily(t.h)}. Electricity costs ${n(r)} cents per kWh. Find the cost for ${n(days)} days${isCents(v) ? '' : ', to the nearest cent'}.`, ...cashAnswer(cents(v)), worked: `$${t.W}$ W is $${t.W / 1000}$ kW. It uses $${t.W / 1000} \\times ${t.h} \\times ${days} = ${E}$ kWh, and $${E} \\times ${r / 100} ${eq(v, cents(v))} ${cashTex(cents(v))}$` };
        },
    ],
    Hard: [
        function compareLabels(rng) {
            const what = rcFresh(rng, ['fridge', 'dishwasher', 'washing machine', 'clothes dryer', 'television'], 's12 labels'), a = 10 * ri(rng, 15, 30), b = a + 10 * ri(rng, 6, 25), r = ri(rng, 26, 40), p = 50 * ri(rng, 9, 24), y = rc(rng, [5, 8, 10]), save = cents((b - a) * r / 100 * y), extra = 10 * ri(rng, 10, 45), net = cents(save - extra);
            return Math.abs(net) < 15 ? null : { clue: `${what[0].toUpperCase()}${what.slice(1)} A costs ${cash(p + extra)} and uses ${n(a)} kWh a year. ${what[0].toUpperCase()}${what.slice(1)} B costs ${cash(p)} and uses ${n(b)} kWh a year. Electricity is ${n(r)} cents per kWh. Which costs less over ${n(y)} years, counting the price, and by how much?`, ...say(`${net > 0 ? 'A' : 'B'}, by ${cash(Math.abs(net))}`), worked: `A: $${p + extra} + ${y} \\times ${a} \\times ${r / 100} = ${cashTex(cents(p + extra + y * a * r / 100))}$\nB: $${p} + ${y} \\times ${b} \\times ${r / 100} = ${cashTex(cents(p + y * b * r / 100))}$\n$${cents(Math.max(p + extra + y * a * r / 100, p + y * b * r / 100))} - ${cents(Math.min(p + extra + y * a * r / 100, p + y * b * r / 100))} = ${cashTex(Math.abs(net))}$` };
        },
        function changeGlobes(rng) {
            const N = ri(rng, 6, 24), a = rc(rng, [50, 60, 75, 100]), b = rc(rng, [8, 9, 10, 12]), h = ri(rng, 3, 6), r = ri(rng, 26, 40), E = round(N * (a - b) * h * 365 / 1000, 4), v = E * r / 100;
            return onEdge(v, 2) || onEdge(E, 2) ? null : { clue: `A cafe changes ${n(N)} globes from ${n(a)} W to ${n(b)} W. They are on for ${n(h)} hours a day, all year (${n(365)} days). Electricity costs ${n(r)} cents per kWh. How much is saved in a year, to the nearest cent?`, ...cashAnswer(cents(v)), worked: `Power saved: $${N} \\times (${a} - ${b}) = ${N * (a - b)}$ W, which is $${N * (a - b) / 1000}$ kW\nEnergy: $${N * (a - b) / 1000} \\times ${h} \\times 365 = ${E}$ kWh\n$${E} \\times ${r / 100} ${eq(v, cents(v))} ${cashTex(cents(v))}$` };
        },
    ],
};

export const RATES_1 = { rates: RATES, speed: FUEL };
export const RATES_2 = { rates: RATES, speed: merged(FUEL, ENERGY) };
