// generators/exam/measurement.js — exam-style variants (see ./index.js for the contract).
// Measurement & Space and Ratios & Rates wording modelled on the school's Stage 4 papers.

import { ri, rc, pickName, gcd, simplify, round, money, mcq, fixedHU } from '../genUtils.js';
import { groupLong, groupThin as grp } from '../shared/number.js';
import { RETRY, retry } from '../shared/retry.js';
import { closesUp, described, describedL, holed, polygonShape } from '../shared/compoundShapes.js';
import { sidesTriangle, anglesTriangle } from '../shared/geometryFigures.js';


// ── Ratios & Rates ───────────────────────────────────────────────────────────

// 'map-scale' (exclusive): map scales in km / cm, and the scale itself.
function mapScale(rng, diff) {
    if (diff === 'Easy') {
        const k = rc(rng, [2, 3, 4, 5]);
        const cm = ri(rng, 2, 11) + 0.5;
        const ans = round(cm * k, 1);
        const lead = rc(rng, [
            `On a map, $1$ cm represents $${k}$ km. Two towns are $${cm}$ cm apart on the map. How far apart are they in real life?`,
            `On a map, the scale is $1$ cm to $${k}$ km. Two towns are $${cm}$ cm apart on the map. Find the real distance in km.`,
            `On a hiking map, $1$ cm represents $${k}$ km. A trail is $${cm}$ cm long on the map. How long is the trail in real life?`,
            `A street directory uses a scale of $1$ cm to $${k}$ km. Two shops are $${cm}$ cm apart on the map. How far apart are they in real life?`,
            `A map uses $1$ cm for every $${k}$ km. Two schools are $${cm}$ cm apart on the map. What is the real distance between them?`,
            `Using a scale of $1$ cm to $${k}$ km, find the real distance for a path that measures $${cm}$ cm on the map.`,
            `On a map, a road is $${cm}$ cm long. If $1$ cm represents $${k}$ km, what is the real length of the road in km?`,
        ]);
        return {
            clue: lead,
            answer: String(ans), answerDisplay: `$${ans}$ km`,
            worked: `$${cm} \\times ${k} = ${ans}$ km`,
        };
    }
    if (diff === 'Medium') {
        const k = rng();
        if (k < 0.2) {
            const n = rc(rng, [25000, 50000, 100000]);
            const c = ri(rng, 2, 9);
            const ans = round(c * n / 100000, 2);
            const lead = rc(rng, [
                `A map has a scale of $1 : ${grp(n)}$. Two points are $${c}$ cm apart on the map. Find the real distance in kilometres.`,
                `On a map with a scale of $1 : ${grp(n)}$, two points are $${c}$ cm apart. Find the real distance in kilometres.`,
            ]);
            return {
                clue: lead,
                answer: String(ans), answerDisplay: `$${ans}$ km`,
                worked: `$${c} \\times ${grp(n)} = ${grp(c * n)}$ cm $= ${ans}$ km`,
            };
        }
        if (k < 0.4) {
            const n = rc(rng, [25000, 50000, 100000]);
            const m = ri(rng, 2, 9);
            const d = round(m * n / 100000, 2);
            return {
                clue: `A map has a scale of $1 : ${grp(n)}$. Two towns are $${d}$ km apart in real life. How far apart are they on the map, in centimetres?`,
                answer: String(m), answerDisplay: `$${m}$ cm`,
                worked: `$${d} \\times 100\\,000 \\div ${grp(n)} = ${m}$ cm`,
            };
        }
        if (k < 0.6) {
            const n = rc(rng, [25000, 50000, 100000]);
            const c = ri(rng, 2, 9);
            const ans = round(c * n / 100000, 2);
            return {
                clue: `On a map with a scale of $1 : ${grp(n)}$, a road is $${c}$ cm long. How long is the road in kilometres?`,
                answer: String(ans), answerDisplay: `$${ans}$ km`,
                worked: `$${c} \\times ${grp(n)} = ${grp(c * n)}$ cm $= ${ans}$ km`,
            };
        }
        if (k < 0.8) {
            const n = rc(rng, [50, 100]);
            const c = ri(rng, 3, 12);
            const ans = round(c * n / 100, 2);
            const lead = rc(rng, [
                `A scale drawing of a house uses a scale of $1 : ${n}$. A wall is $${c}$ cm long on the drawing. How long is the real wall, in metres?`,
                `A house is drawn to a scale of $1 : ${n}$. A wall measures $${c}$ cm on the drawing. Find the real length of the wall in metres.`,
            ]);
            return {
                clue: lead,
                answer: String(ans), answerDisplay: `$${ans}$ m`,
                worked: `$${c} \\times ${n} = ${c * n}$ cm $= ${ans}$ m`,
            };
        }
        const c = ri(rng, 2, 9);
        const ans = round(c * 25000 / 100000, 2);
        const lead = rc(rng, [
            `A hiking map has a scale of $1 : 25\\,000$. The trail is $${c}$ cm long on the map. How long is the trail in km?`,
            `On a hiking map drawn to $1 : 25\\,000$, a track measures $${c}$ cm. Find its real length in km.`,
        ]);
        return {
            clue: lead,
            answer: String(ans), answerDisplay: `$${ans}$ km`,
            worked: `$${c} \\times 25\\,000 = ${grp(c * 25000)}$ cm $= ${ans}$ km`,
        };
    }
    // Hard: find the scale as a ratio 1 : n, or work in metres / centimetres.
    const k = rng();
    if (k < 0.35) {
        const cm = rc(rng, [2, 4, 5, 8, 10]);
        const km = rc(rng, [1, 2, 3, 4, 5, 6]);
        const n = (km * 100000) / cm;
        return {
            clue: rc(rng, [
                `On a map, $${cm}$ cm represents $${km}$ km. Write the scale as a ratio in the form $1 : n$.`,
                `A map shows $${cm}$ cm for $${km}$ km in real life. Express the scale as $1 : n$.`,
                `On a map, $${cm}$ cm represents $${km}$ km. What is the scale, written as $1 : n$?`,
            ]),
            answer: `1 : ${n}`, answerDisplay: `$1 : ${grp(n)}$`,
            worked: `$${km}\\text{ km} = ${grp(km * 100000)}$ cm, so $1$ cm $= ${grp(n)}$ cm`,
        };
    }
    if (k < 0.55) {
        const cm = rc(rng, [2, 4, 5, 8, 10]);
        const km = rc(rng, [1, 2, 3, 4, 5, 6]);
        const n = (km * 100000) / cm;
        return {
            clue: rc(rng, [
                `On a map, $${cm}$ cm stands for $${km}$ km. Write the scale in the form $1 : n$, where $n$ is a whole number.`,
                `A scale of $${cm}$ cm to $${km}$ km is written as $1 : n$. Find $n$, a whole number.`,
                `On a map, $${cm}$ cm stands for $${km}$ km. Find the ratio scale $1 : n$, where $n$ is a whole number.`,
            ]),
            answer: `1 : ${n}`, answerDisplay: `$1 : ${grp(n)}$`,
            worked: `$${km}\\text{ km} = ${grp(km * 100000)}$ cm, so $1$ cm $= ${grp(n)}$ cm`,
        };
    }
    if (k < 0.75) {
        const n = rc(rng, [20000, 250000, 500000]);
        const c = ri(rng, 2, 9);
        const ans = (c * n) / 100;
        return {
            clue: rc(rng, [
                `A map has a scale of $1 : ${grp(n)}$. Two towns are $${c}$ cm apart on the map. What is the real distance in metres?`,
                `A map uses $1 : ${grp(n)}$. Two towns are $${c}$ cm apart on the map. How far apart are they in metres in real life?`,
                `Two towns are $${c}$ cm apart on a map drawn to $1 : ${grp(n)}$. Find the real distance in metres.`,
            ]),
            answer: String(ans), answerDisplay: `$${grp(ans)}$ m`,
            worked: `$${c} \\times ${grp(n)} = ${grp(c * n)}$ cm $= ${grp(ans)}$ m`,
        };
    }
    const n = rc(rng, [20000, 25000, 50000]);
    const km = ri(rng, 2, 9);
    const cm = (km * 100000) / n;
    return {
        clue: rc(rng, [
            `A map has a scale of $1 : ${grp(n)}$. How many centimetres on the map represent $${km}$ km in real life?`,
            `On a map drawn to $1 : ${grp(n)}$, how many centimetres show $${km}$ km of real distance?`,
            `Using the scale $1 : ${grp(n)}$, find how many centimetres on a map show $${km}$ km.`,
        ]),
        answer: String(cm), answerDisplay: `$${cm}$ cm`,
        worked: `$${km}\\text{ km} = ${grp(km * 100000)}$ cm, and $${grp(km * 100000)} \\div ${grp(n)} = ${cm}$ cm`,
    };
}

// 'unit-rate' (extra): fuel economy (km/L, L/100 km), fuel cost, cost per m², pay-rate comparison,
// combined work rate.
function unitRate(rng, diff) {
    if (diff === 'Easy') return fuelEasy(rng);
    if (diff === 'Medium') {
        const k = rng();
        if (k < 1 / 3) return grassCost(rng);
        if (k < 2 / 3) return fuelPer100(rng);
        return fuelCost(rng);
    }
    return null;
}

// Easy fuel: km per litre (distance from fuel, or fuel from distance), several wordings.
function fuelEasy(rng) {
    if (rng() < 0.5) {
        const r = rc(rng, [8, 9, 10, 12, 14]);
        const v = ri(rng, 20, 45);
        const n = pickName(rng);
        return {
            clue: rc(rng, [
                `${n}'s car uses fuel at $${r}$ km/L. How far can it travel on $${v}$ L?`,
                `${n}'s car does $${r}$ km per litre. How far can it go on $${v}$ L of fuel?`,
                `A ute travels $${r}$ km on each litre of fuel. How far can it travel on $${v}$ L?`,
                `A motorbike uses fuel at $${r}$ km/L. How far can it travel on $${v}$ L?`,
            ]),
            answer: String(r * v), answerDisplay: `$${r * v}$ km`,
            worked: `$${r} \\times ${v} = ${r * v}$ km`,
        };
    }
    const r = rc(rng, [9, 10, 12, 15]);
    const k = ri(rng, 3, 9);
    const n = pickName(rng);
    return {
        clue: rc(rng, [
            `${n}'s car travels $${r}$ km per litre. How much fuel is needed for $${r * k}$ km?`,
            `A car travels $${r}$ km per litre. How many litres are needed to travel $${r * k}$ km?`,
            `${n} drives $${r * k}$ km in a car that uses fuel at $${r}$ km/L. How many litres of fuel are used?`,
        ]),
        answer: String(k), answerDisplay: `$${k}$ L`,
        worked: `$${r * k} \\div ${r} = ${k}$ L`,
    };
}

// Medium: cost to cover an area of grass at a price per m².
function grassCost(rng) {
    const p = rc(rng, [3.5, 4.95, 6.25, 2.4]);
    const q = rc(rng, [50, 100, 200, 250]);
    const cost = round(p * q, 2);
    return {
        clue: `Grass costs $\\$${money(p)}$ per m². Find the cost to cover $${q}$ m².`,
        answer: String(cost), answerDisplay: `$\\$${money(cost)}$`,
        worked: `$${money(p)} \\times ${q} = ${money(cost)}$`,
    };
}

// Medium: fuel use in L/100 km. The trip is a multiple of 10 km, so L = x × d / 1000 has at most 2 dp.
function fuelPer100(rng) {
    const u = rc(rng, [5.5, 6.2, 6.8, 7.5, 8.4, 9.6]);
    const d = 10 * ri(rng, 12, 50);
    const ans = round(u * d / 100, 2);
    const n = pickName(rng);
    return {
        clue: rc(rng, [
            `${n}'s car uses $${u}$ L of fuel per $100$ km. How much fuel is needed for a $${d}$ km trip?`,
            `A car uses $${u}$ L per $100$ km. How many litres are needed to drive $${d}$ km?`,
            `A car's fuel use is $${u}$ L/100 km. How much fuel does it use on a $${d}$ km journey?`,
            `${n} drives $${d}$ km in a car that uses $${u}$ L for every $100$ km. How many litres are used?`,
        ]),
        answer: String(ans), answerDisplay: `$${ans}$ L`,
        worked: `$${d} \\div 100 = ${d / 100}$, and $${d / 100} \\times ${u} = ${ans}$ L`,
    };
}

// Medium: cost of the fuel for a trip, from a price per litre and a L/100 km rate (whole-number trip units of 100 km).
function fuelCost(rng) {
    const p = rc(rng, [1.65, 1.79, 1.85, 1.89, 1.92, 2.05]);
    const u = rc(rng, [6, 7, 8, 9, 10, 12]);
    const k = ri(rng, 1, 8);
    const d = 100 * k;
    const ans = round(p * u * k, 2);
    const n = pickName(rng);
    return {
        clue: rc(rng, [
            `Petrol costs $\\$${money(p)}$ per litre. A car uses $${u}$ L per $100$ km. What does the fuel cost for a $${d}$ km trip?`,
            `Fuel costs $\\$${money(p)}$ per litre. A car uses $${u}$ L for every $100$ km. Find the cost of the fuel for a $${d}$ km trip.`,
            `${n}'s car uses $${u}$ L per $100$ km. If petrol costs $\\$${money(p)}$ per litre, how much does the fuel for a $${d}$ km trip cost?`,
        ]),
        answer: String(ans), answerDisplay: `$\\$${money(ans)}$`,
        worked: `$${u} \\times ${k} = ${u * k}$ L, and $${u * k} \\times ${money(p)} = ${money(ans)}$`,
    };
}

// Pay-rate comparison (Medium) and combined work (Hard) are generated below.
function payCompare(rng) {
    const RATES = [12.5, 15.2, 18, 22.4, 16.8];
    const HOURS = [4, 5, 8, 10];
    const r1 = rc(rng, RATES);
    let r2 = rc(rng, RATES);
    if (r2 === r1) r2 = RATES[(RATES.indexOf(r1) + 1) % RATES.length];
    const h1 = rc(rng, HOURS), h2 = rc(rng, HOURS);
    const t1 = round(r1 * h1, 2), t2 = round(r2 * h2, 2);
    const diff = round(Math.abs(r1 - r2), 2);
    const [n1, n2] = [pickName(rng), pickName(rng)];
    return {
        clue: `${n1} is paid $\\$${money(t1)}$ for $${h1}$ hours. ${n2} is paid $\\$${money(t2)}$ for $${h2}$ hours. How much more per hour does the higher-paid person earn?`,
        answer: money(diff), answerDisplay: `$\\$${money(diff)}$`,
        worked: `$${money(t1)} \\div ${h1} = ${money(r1)}$, $${money(t2)} \\div ${h2} = ${money(r2)}$, difference $= ${money(diff)}$`,
    };
}

function combinedWork(rng) {
    const PAIRS = [[3, 4], [2, 6], [4, 6], [3, 6], [5, 10], [4, 12]];
    const [a, b] = rc(rng, PAIRS);
    const v = round((a * b) / (a + b), 1);
    const [n1, n2] = [pickName(rng), pickName(rng)];
    return {
        // A whole-number answer (3 and 6 days give 2) needs no rounding instruction: the working is exact.
        clue: `${n1} can finish a job in $${a}$ days. ${n2} can finish it in $${b}$ days. Working together, how many days will it take?${Number.isInteger(v) ? '' : ' Give your answer correct to $1$ decimal place.'}`,
        answer: String(v), answerDisplay: `$${v}$ days`,
        worked: `$\\frac{1}{${a}} + \\frac{1}{${b}}$ per day, so $\\frac{${a * b}}{${a + b}} = ${v}$ days`,
    };
}

// 'speed' (extra): km/h from metres and minutes (walk, jog, cycle), m/s → km/h, and km with
// hours and minutes. Answers are kept exact: a case is only drawn when it has a finite decimal.
const SPEED_MIN_CTX = {
    walk: { verb: 'walks', noun: 'walk', lo: 3, hi: 5.5 },
    jog: { verb: 'jogs', noun: 'jog', lo: 7, hi: 11 },
    cycle: { verb: 'cycles', noun: 'ride', lo: 12, hi: 25 },
};
const SPEED_TIMES = [5, 10, 12, 15, 18, 20, 24, 25, 30, 36, 40, 45, 50, 60];
const _speedCache = new Map();
// [metres, minutes, km/h] triples in [lo, hi] km/h whose km/h value is exact to 2 dp.
function speedMinCandidates(lo, hi) {
    const key = `${lo}-${hi}`;
    if (!_speedCache.has(key)) {
        const out = [];
        for (let d = 50; d <= 30000; d += 50) {
            for (const t of SPEED_TIMES) {
                const v = d * 60 / (1000 * t);
                if (v >= lo && v <= hi && Math.abs(v * 100 - Math.round(v * 100)) < 1e-9) out.push([d, t, round(v, 2)]);
            }
        }
        _speedCache.set(key, out);
    }
    return _speedCache.get(key);
}

function speedMinutes(rng, kind) {
    const ctx = SPEED_MIN_CTX[kind];
    const [d, t, ans] = rc(rng, speedMinCandidates(ctx.lo, ctx.hi));
    const n = pickName(rng);
    return {
        clue: rc(rng, [
            `${n} ${ctx.verb} $${d}$ m in $${t}$ minutes. Find the speed in km/h.`,
            `${n} ${ctx.verb} $${d}$ m in $${t}$ minutes. Find the average speed in km/h.`,
            `In $${t}$ minutes, ${n} ${ctx.verb} $${d}$ m. What is the speed in km/h?`,
            `Over a $${t}$-minute ${ctx.noun}, ${n} covers $${d}$ m. Calculate the speed in km/h.`,
        ]),
        answer: String(ans), answerDisplay: `$${ans}$ km/h`,
        worked: `$${d} \\div 1000 = ${d / 1000}$ km, $${t} \\div 60 = ${round(t / 60, 4)}$ h, $${ans}$ km/h`,
    };
}

// Hard: metres per second to km/h (× 3.6). Speeds carry one decimal, so the answer is exact to 2 dp.
function speedMs(rng) {
    // Each way of moving has its own fastest sensible speed, so nobody runs at 18 m/s.
    const n = pickName(rng), [most, say] = rc(rng, [
        [12.5, (x) => `${n} rides a bike at $${x}$ m/s. Find the speed in km/h.`],
        [20.5, (x) => `A tram travels at a steady $${x}$ m/s. How fast is this in km/h?`],
        [20.5, (x) => `Convert a speed of $${x}$ m/s to km/h.`],
        [7.5, (x) => `${n} runs at $${x}$ m/s. What is this speed in km/h?`],
    ]);
    const v = rc(rng, [3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7.5, 8.5, 10, 12.5, 15, 18, 20.5].filter(x => x <= most)), ans = round(v * 3.6, 2);
    return {
        clue: say(v),
        answer: String(ans), answerDisplay: `$${ans}$ km/h`,
        worked: `$${v} \\times 3.6 = ${ans}$ km/h`,
    };
}

// Hard: km and hours-and-minutes. Only totals whose km/h value has at most 1 dp are used.
function speedHoursMinutes(rng) {
    const TOTALS = [75, 80, 90, 100, 105, 110, 135, 150, 165, 195];
    for (let tries = 0; tries < 200; tries++) {
        const d = ri(rng, 2, 40), T = rc(rng, TOTALS);
        const v = d * 60 / T;
        if (v < 3 || v > 25 || Math.abs(v * 10 - Math.round(v * 10)) > 1e-9) continue;
        const ans = round(v, 1), h = Math.floor(T / 60), m = T % 60;
        const hw = h === 1 ? 'hour' : 'hours';
        const n = pickName(rng);
        return {
            clue: rc(rng, [
                `${n} covers $${d}$ km in $${h}$ ${hw} and $${m}$ minutes. Find the average speed in km/h.`,
                `A runner completes a $${d}$ km course in $${h}$ ${hw} and $${m}$ minutes. What is the average speed in km/h?`,
            ]),
            answer: String(ans), answerDisplay: `$${ans}$ km/h`,
            worked: `$${h}$ h $${m}$ min $= ${T}$ min, and $${d} \\times 60 \\div ${T} = ${ans}$ km/h`,
        };
    }
    return null;
}

function speedKmh(rng, diff) {
    if (diff === 'Easy') return null;
    if (diff === 'Medium') return speedMinutes(rng, rng() < 0.5 ? 'walk' : 'jog');
    const k = rng();
    if (k < 1 / 3) return speedMinutes(rng, 'cycle');
    if (k < 2 / 3) return speedMs(rng);
    return speedHoursMinutes(rng);
}

// 'equivalent' (extra): worded equivalent ratios with a known count.
function equivalentWorded(rng, diff) {
    if (diff === 'Hard') return null;
    const PAIRS = [[2, 7], [3, 5], [4, 9], [5, 3], [2, 3]];
    const NOUNS = [['cats', 'dogs'], ['boys', 'girls'], ['red marbles', 'blue marbles'], ['adults', 'children'], ['apples', 'oranges']];
    const [a, b] = rc(rng, PAIRS);
    const [x, y] = rc(rng, NOUNS);
    const k = diff === 'Easy' ? ri(rng, 2, 6) : ri(rng, 4, 12);
    return {
        clue: `The ratio of ${x} to ${y} is $${a} : ${b}$. There are $${b * k}$ ${y}. How many ${x} are there?`,
        answer: String(a * k), answerDisplay: `$${a * k}$ ${x}`,
        worked: `$${b * k} \\div ${b} = ${k}$, so $${a} \\times ${k} = ${a * k}$`,
    };
}

// 'simplify' (extra): worded soft:hard ratio (Easy); decimal ratio (Medium / Hard).
function simplifyRatio(rng, diff) {
    if (diff === 'Easy') {
        const T = rc(rng, [12, 15, 20, 24, 30, 40]);
        const s = ri(rng, Math.floor(T / 2) + 1, T - 1);
        const hard = T - s;
        const g = gcd(s, hard);
        const a = s / g, b = hard / g;
        return {
            clue: `A box has $${T}$ chocolates. $${s}$ have soft centres and the rest have hard centres. Write the ratio of soft to hard centres in simplest form.`,
            answer: `${a} : ${b}`, answerDisplay: `$${a} : ${b}$`,
            worked: `$${s} : ${hard} = ${a} : ${b}$`,
        };
    }
    if (diff === 'Hard') return null;
    const [a, b, f] = [ri(rng, 1, 12), ri(rng, 2, 12), rc(rng, [2, 3, 4, 5, 6, 8, 10, 15])], x = a * f, y = b * f;
    if (a === b || (x % 10 === 0 && y % 10 === 0)) return null;
    const s1 = String(x / 100), s2 = String(y / 100);
    const sm = simplify(x, y);
    return {
        clue: `Simplify $${s1} : ${s2}$.`,
        answer: `${sm.n} : ${sm.d}`, answerDisplay: `$${sm.n} : ${sm.d}$`,
        worked: `Multiply by $100$: $${x} : ${y} = ${sm.n} : ${sm.d}$`,
    };
}

// ── Area ─────────────────────────────────────────────────────────────────────

// 'area-units' (exclusive): m² ↔ cm² ↔ mm², ha ↔ m², m² ↔ km², km² ↔ ha.
function areaUnits(rng, diff) {
    if (diff === 'Easy') {
        const r = rng();
        if (r < 0.25) {
            const v = ri(rng, 2, 9), out = v * 10000;
            return { clue: `Convert $${v}$ m² to cm².`, answer: String(out), answerDisplay: `$${grp(out)}\\text{ cm}^2$`,
                worked: `$1\\text{ m}^2 = 10\\,000\\text{ cm}^2$, so $${v} \\times 10\\,000 = ${grp(out)}$` };
        }
        if (r < 0.45) {
            const v = ri(rng, 2, 9), out = v * 10000;
            return { clue: `How many cm² are in $${v}$ m²?`, answer: String(out), answerDisplay: `$${grp(out)}\\text{ cm}^2$`,
                worked: `$1\\text{ m}^2 = 10\\,000\\text{ cm}^2$, so $${v} \\times 10\\,000 = ${grp(out)}$` };
        }
        if (r < 0.65) {
            const v = ri(rng, 2, 9), out = v * 100;
            return { clue: `Convert $${v}$ cm² to mm².`, answer: String(out), answerDisplay: `$${out}\\text{ mm}^2$`,
                worked: `$1\\text{ cm}^2 = 100\\text{ mm}^2$, so $${v} \\times 100 = ${out}$` };
        }
        if (r < 0.85) {
            const v = ri(rng, 2, 9), out = v * 100;
            return { clue: `Express $${v}$ cm² in mm².`, answer: String(out), answerDisplay: `$${out}\\text{ mm}^2$`,
                worked: `$1\\text{ cm}^2 = 100\\text{ mm}^2$, so $${v} \\times 100 = ${out}$` };
        }
        const v = ri(rng, 2, 9), out = v * 100;
        const mmClue = rc(rng, [
            `How many mm² are in $${v}$ cm²?`,
            `How many mm² make up $${v}$ cm²?`,
            `A stamp has an area of $${v}$ cm². What is this area in mm²?`,
            `A label covers $${v}$ cm². Express its area in mm².`,
            `A card has an area of $${v}$ cm². How many mm² is that?`,
            `Give the area of $${v}$ cm² in mm².`,
            `How many square millimetres is $${v}$ cm²?`,
            `What is $${v}$ cm² in square millimetres?`,
        ]);
        return { clue: mmClue, answer: String(out), answerDisplay: `$${out}\\text{ mm}^2$`,
            worked: `$${v} \\times 100 = ${out}$` };
    }
    if (diff === 'Medium') {
        // Six conversions, each with several wordings: enough distinct templates to fill a band without a repeat.
        if (rng() < 0.35) {
            // small to large, with a decimal answer: cm² → m² (÷ 10 000) or mm² → cm² (÷ 100)
            const [small, big, f, things] = rc(rng, [['cm²', 'm²', 10000, ['A tabletop', 'A poster', 'A door']], ['mm²', 'cm²', 100, ['A postage stamp', 'A computer chip', 'A button']]]);
            const out = ri(rng, 11, 98) / 10, v = Math.round(out * f), unit = big.replace('²', '');
            return { clue: rc(rng, [
                `Convert $${grp(v)}$ ${small} to ${big}.`,
                `Change $${grp(v)}$ ${small} into ${big}.`,
                `${rc(rng, things)} has an area of $${grp(v)}$ ${small}. What is this in ${big}?`,
            ]), answer: String(out), answerDisplay: `$${out}\\text{ ${unit}}^2$`,
            worked: `$1\\text{ ${unit}}^2 = ${grp(f)}\\text{ ${small.replace('²', '')}}^2$, so $${grp(v)} \\div ${grp(f)} = ${out}$` };
        }
        const r = rng();
        if (r < 0.25) {
            const v = ri(rng, 2, 9), out = v * 10000;
            return { clue: rc(rng, [
                `Convert $${v}$ ha to m².`,
                `How many m² are in $${v}$ ha?`,
                `Change $${v}$ hectares into square metres.`,
                `A paddock is $${v}$ ha. What is its area in m²?`,
                `Express $${v}$ ha in square metres.`,
                `How many square metres make up $${v}$ ha?`,
            ]), answer: String(out), answerDisplay: `$${grp(out)}\\text{ m}^2$`,
                worked: `$1\\text{ ha} = 10\\,000\\text{ m}^2$, so $${v} \\times 10\\,000 = ${grp(out)}$` };
        }
        if (r < 0.5) {
            const v = ri(rng, 2, 9), m2 = v * 10000;
            return { clue: rc(rng, [
                `Convert $${grp(m2)}\\text{ m}^2$ to hectares.`,
                `How many hectares are in $${grp(m2)}$ m²?`,
                `Change $${grp(m2)}$ m² into hectares.`,
                `A farm covers $${grp(m2)}$ m². What is its area in hectares?`,
                `Express $${grp(m2)}$ square metres in hectares.`,
                `How many ha make up $${grp(m2)}$ m²?`,
            ]), answer: String(v), answerDisplay: `$${v}\\text{ ha}$`,
                worked: `$${grp(m2)} \\div 10\\,000 = ${v}$ ha` };
        }
        if (r < 0.75) {
            const v = ri(rng, 2, 9), out = v * 1000000;
            return { clue: rc(rng, [
                `Convert $${v}$ km² to m².`,
                `How many m² are in $${v}$ km²?`,
                `Change $${v}$ square kilometres into m².`,
                `A park is $${v}$ km². What is its area in m²?`,
                `Express $${v}$ km² in square metres.`,
                `How many square metres make up $${v}$ km²?`,
            ]), answer: String(out), answerDisplay: `$${grp(out)}\\text{ m}^2$`,
                worked: `$1\\text{ km}^2 = 1\\,000\\,000\\text{ m}^2$, so $${v} \\times 1\\,000\\,000 = ${grp(out)}$` };
        }
        const v = ri(rng, 2, 9), out = v * 100;
        return { clue: rc(rng, [
            `Convert $${v}$ km² to hectares.`,
            `How many hectares are in $${v}$ km²?`,
            `Change $${v}$ square kilometres into hectares.`,
            `A reserve is $${v}$ km². What is its area in hectares?`,
            `Express $${v}$ km² in hectares.`,
            `How many ha make up $${v}$ km²?`,
        ]), answer: String(out), answerDisplay: `$${out}\\text{ ha}$`,
            worked: `$1\\text{ km}^2 = 100\\text{ ha}$, so $${v} \\times 100 = ${out}$` };
    }
    // Hard: every question needs two steps (a unit change and a product, a sum of areas converted,
    // or a reverse step from hectares to a side). A single conversion is Easy / Medium work.
    const r = rng();
    if (r < 0.2) {
        // a floor in metres by centimetres: change the centimetres first, then multiply
        const L = rc(rng, [2.5, 3.5, 4.5, 6.5, 1.5]), W = 10 * ri(rng, 15, 60);
        const out = round(L * W / 100, 2);
        const clue = rc(rng, [
            `A rectangular floor is $${L}$ m by $${W}$ cm. Find its area in m².`,
            `A rectangular rug measures $${L}$ m by $${W}$ cm. Calculate its area in m².`,
            `A rectangular sign is $${L}$ m long and $${W}$ cm wide. What is its area in m²?`,
            `A rectangular carpet is $${L}$ m long and $${W}$ cm wide. Work out its area in m².`,
            `A shed floor measures $${L}$ m by $${W}$ cm. What is its area, in square metres?`,
            `The floor of a room is $${L}$ m by $${W}$ cm. Find the area in m².`,
        ]);
        return { clue, answer: String(out), answerDisplay: `$${out}\\text{ m}^2$`,
            worked: `$${W}$ cm $= ${W / 100}$ m, so $${L} \\times ${W / 100} = ${out}$ m²` };
    }
    if (r < 0.4) {
        // a paddock with its sides in km and m: area in hectares (1 ha = 10 000 m²)
        const km = rc(rng, [0.5, 1.2, 2.5]), m = rc(rng, [200, 300, 400, 500, 600, 800]);
        const mLong = Math.round(km * 1000), area = mLong * m;
        const out = round(area / 10000, 2);
        const clue = rc(rng, [
            `A rectangular paddock is $${km}$ km long and $${m}$ m wide. Find its area in hectares.`,
            `A rectangular field measures $${km}$ km by $${m}$ m. Calculate its area in hectares.`,
            `A paddock is $${km}$ km long and $${m}$ m wide. What is its area, in hectares?`,
            `Find the area, in hectares, of a rectangular paddock $${km}$ km by $${m}$ m.`,
            `A farmer's rectangular paddock is $${km}$ km long and $${m}$ m wide. How many hectares does it cover?`,
            `Work out how many hectares a rectangular paddock covers if it measures $${km}$ km by $${m}$ m.`,
        ]);
        return { clue, answer: String(out), answerDisplay: `$${out}\\text{ ha}$`,
            worked: `$${km}$ km $= ${grp(mLong)}$ m, so $${grp(mLong)} \\times ${m} = ${grp(area)}$ m², and $${grp(area)} \\div 10\\,000 = ${out}$ ha` };
    }
    if (r < 0.6) {
        // reverse: the area in hectares gives the side of a square, in metres
        const side = rc(rng, [50, 100, 150, 200, 250, 300, 350]);     // side (m); area = side² m² = side² / 10 000 ha
        const ha = round(side * side / 10000, 2);
        const clue = rc(rng, [
            `A square paddock has an area of $${ha}$ ha. Find the length of one side in metres.`,
            `A square block of land covers $${ha}$ ha. Find the length of one side, in metres.`,
            `The area of a square paddock is $${ha}$ ha. How long is each side, in metres?`,
            `The area of a square lot is $${ha}$ ha. What is the length of each side, in metres?`,
            `A square paddock covers $${ha}$ ha. Calculate the length of its side in metres.`,
            `Find the side length, in metres, of a square paddock with an area of $${ha}$ ha.`,
        ]);
        return { clue, answer: String(side), answerDisplay: `$${side}\\text{ m}$`,
            worked: `$${ha} \\times 10\\,000 = ${grp(side * side)}$ m², and $\\sqrt{${grp(side * side)}} = ${side}$ m` };
    }
    if (r < 0.8) {
        // tiles: a count of tiles in cm, the total area in m²
        // every total is a whole number of hundredths of a square metre, so nothing is rounded
        const n = rc(rng, [24, 30, 36, 45, 48, 60, 80, 120]), a = rc(rng, [20, 25, 30, 40, 50]), b = rc(rng, a === 25 ? [20, 40] : [30, 40, 50]);
        const tile = a * b, total = n * tile, out = round(total / 10000, 2);
        const clue = rc(rng, [
            `A floor is covered with $${n}$ tiles, each $${a}$ cm by $${b}$ cm. What is the total area of the tiles in m²?`,
            `A wall is covered with $${n}$ tiles, each measuring $${a}$ cm by $${b}$ cm. Find their total area in m².`,
            `$${n}$ tiles, each $${a}$ cm by $${b}$ cm, are laid on a floor. Calculate their total area in m².`,
            `A kitchen floor is covered with $${n}$ rectangular tiles, each $${a}$ cm by $${b}$ cm. Find the total area in m².`,
            `Each of $${n}$ tiles measures $${a}$ cm by $${b}$ cm. What is their combined area in m²?`,
            `A bathroom wall needs $${n}$ tiles, each $${a}$ cm by $${b}$ cm. Calculate the total area covered, in m².`,
        ]);
        return { clue, answer: String(out), answerDisplay: `$${out}\\text{ m}^2$`,
            worked: `One tile is $${a} \\times ${b} = ${tile}$ cm², so $${n} \\times ${tile} = ${grp(total)}$ cm² $= ${out}$ m²` };
    }
    // a square block with sides in km: its area in hectares
    const sideKm = rc(rng, [0.4, 0.6, 0.8, 1.5, 2.5]);
    const out = round(sideKm * sideKm * 100, 2);
    const clue = rc(rng, [
        `A square block of land has sides of $${sideKm}$ km. Find its area in hectares.`,
        `Each side of a square farm is $${sideKm}$ km long. Calculate its area in hectares.`,
        `A square reserve has sides of $${sideKm}$ km. What is its area in hectares?`,
        `The sides of a square park are each $${sideKm}$ km. Find the area in hectares.`,
        `A square paddock is $${sideKm}$ km along each side. Calculate its area in hectares.`,
        `Each side of a square block measures $${sideKm}$ km. Work out its area in ha.`,
    ]);
    return { clue, answer: String(out), answerDisplay: `$${out}\\text{ ha}$`,
        worked: `$${sideKm}^2 = ${round(sideKm * sideKm, 4)}$ km², and $1$ km² $= 100$ ha, so $${out}$ ha` };
}

// 'area-perimeter' (extra): Hard triangle with mixed units; Medium composite of two rectangles.
function areaPerimeter(rng, diff) {
    if (diff === 'Medium') {
        const a = ri(rng, 5, 12), b = ri(rng, 2, 7), c = ri(rng, 2, a - 2), d = ri(rng, 2, 6);
        const out = a * b + c * d;
        return {
            clue: rc(rng, [
                `A composite shape is made of two rectangles. One measures $${a}$ m by $${b}$ m and the other measures $${c}$ m by $${d}$ m. Find the total area.`,
                `A deck is built in two rectangular parts, $${a}$ m by $${b}$ m and $${c}$ m by $${d}$ m. What is the area of the whole deck?`,
            ]),
            answer: String(out), answerDisplay: `$${out}\\text{ m}^2$`,
            worked: `$${a} \\times ${b} + ${c} \\times ${d} = ${out}$ m²`,
            diagram: { ...describedL({ W: a, H: b + d, p: a - c, q: d }, 'm', { show: [0, 1, 3, 4] }), splits: [[[0, b], [c, b]]] },
        };
    }
    if (diff !== 'Hard') return null;
    const b = ri(rng, 2, 12), h = rc(rng, [600, 800, 1000, 1200, 1400]);
    const out = (b * h / 100) / 2;
    if (!Number.isInteger(out)) return null;
    return {
        clue: `A triangle has a base of $${b}$ m and a perpendicular height of $${grp(h)}$ cm. Find its area in m².`,
        answer: String(out), answerDisplay: `$${out}\\text{ m}^2$`,
        worked: `$${grp(h)}$ cm $= ${h / 100}$ m, so $\\frac{1}{2} \\times ${b} \\times ${h / 100} = ${out}$ m²`,
        diagram: { type: 'triangle-area', base: `${b} m`, height: `${h} cm`, ratio: h / 100 / b },
    };
}

// ── Length ───────────────────────────────────────────────────────────────────

// 'perimeter' (extra): perimeter from listed sides (Easy); an unknown side (Hard).
function perimeterExtra(rng, diff) {
    if (diff === 'Easy') return retry(() => listedSides(rng), 40);
    if (diff !== 'Hard') return null;
    return rng() < 0.4 ? missingSideFirst(rng) : sideFromPerimeter(rng);
}

// Easy: add the sides of a polygon. The sides must be able to close up into one (2, 2, 2 and 12 can't).
function listedSides(rng) {
    const n = ri(rng, 4, 6), sides = Array.from({ length: n }, () => ri(rng, 3, 12));
    if (!closesUp(sides)) return RETRY;
    const sum = sides.reduce((x, y) => x + y, 0);
    const txt = sides.slice(0, -1).map(s => `$${s}$ cm`).join(', ') + ` and $${sides[n - 1]}$ cm`;
    const name = { 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon' }[n];
    return {
        clue: rc(rng, [
            `A ${name} has side lengths ${txt}. Find its perimeter.`,
            `Find the perimeter of a ${name} with sides of ${txt}.`,
            `The sides of a ${name} measure ${txt}. Calculate its perimeter.`,
        ]),
        answer: String(sum), answerDisplay: `$${sum}\\text{ cm}$`,
        worked: `$${sides.join(' + ')} = ${sum}$ cm`,
        diagram: described(polygonShape(sides, 'cm')),
    };
}

// Hard: a missing side first (x = H − (H − q) = q), then the perimeter from the six edges.
function missingSideFirst(rng) {
    const W = ri(rng, 6, 14), H = ri(rng, 8, 16), p = ri(rng, 2, W - 3), q = ri(rng, 2, H - 3);
    const per = 2 * (W + H);
    return {
        clue: rc(rng, [
            `An L-shaped garden has these outside edges, moving clockwise from the bottom-left corner: $${W}$ m, $${H - q}$ m, $${p}$ m, $x$ m, $${W - p}$ m and $${H}$ m. Find the value of $x$, then the perimeter of the garden.`,
            `An L-shaped paddock is bounded by fences that, going clockwise from the bottom-left corner, measure $${W}$ m, $${H - q}$ m, $${p}$ m, $x$ m, $${W - p}$ m and $${H}$ m. Find $x$, then the total length of fencing.`,
            `Going clockwise from its bottom-left corner, the outline of an L-shaped slab has edges $${W}$ m, $${H - q}$ m, $${p}$ m, $x$ m, $${W - p}$ m and $${H}$ m. Work out $x$, then the perimeter of the slab.`,
        ]),
        answer: String(per), answerDisplay: `$x = ${q}\\text{ m}$; perimeter $= ${per}\\text{ m}$`,
        worked: `$x = ${H} - ${H - q} = ${q}$ m; $${W} + ${H - q} + ${p} + ${q} + ${W - p} + ${H} = ${per}$ m`,
        diagram: describedL({ W, H, p, q }, 'm', { names: { 3: 'x' }, upright: true }),
    };
}

// Hard: the perimeter gives a two-step equation for an unknown side.
function sideFromPerimeter(rng) {
    const x = ri(rng, 3, 12), form = ri(rng, 0, 2);
    if (form === 0) {
        const P = 4 * x + 10, sides = [2 * x, 8, x, x + 2];
        return {
            clue: rc(rng, [
                `A quadrilateral has sides $x$ cm, $(x + 2)$ cm, $2x$ cm and $8$ cm. Its perimeter is $${P}$ cm. Find $x$.`,
                `The sides of a quadrilateral are $x$ cm, $(x + 2)$ cm, $2x$ cm and $8$ cm. The perimeter is $${P}$ cm. What is the value of $x$?`,
            ]),
            answer: String(x), answerDisplay: `$${x}$`,
            worked: `$x + (x + 2) + 2x + 8 = ${P}$, so $4x = ${P - 10}$ and $x = ${x}$`,
            ...(closesUp(sides) && { diagram: described(polygonShape(sides, 'cm', { names: ['2x cm', '8 cm', 'x cm', '(x + 2) cm'] })) }),
        };
    }
    if (form === 1) {
        // an isosceles triangle: two equal sides of x and a base
        const b = ri(rng, 3, 2 * x - 2), P = 2 * x + b;
        return {
            clue: rc(rng, [
                `An isosceles triangle has a base of $${b}$ cm and two equal sides of $x$ cm. Its perimeter is $${P}$ cm. Find $x$.`,
                `The perimeter of an isosceles triangle is $${P}$ cm. Its base is $${b}$ cm and each equal side is $x$ cm. Find the value of $x$.`,
            ]),
            answer: String(x), answerDisplay: `$${x}$`,
            worked: `$2x + ${b} = ${P}$, so $2x = ${P - b}$ and $x = ${x}$`,
            diagram: { ...described(polygonShape([b, x, x], 'cm', { names: [`${b} cm`, 'x cm', 'x cm'] })), equal: [1, 2] },
        };
    }
    // a rectangle whose length is a number more than its width
    const k = ri(rng, 2, 9), P = 4 * x + 2 * k;
    return {
        clue: rc(rng, [
            `The length of a rectangle is $${k}$ cm more than its width. Its perimeter is $${P}$ cm. Find its length and width.`,
            `A rectangle is $${k}$ cm longer than it is wide, and its perimeter is $${P}$ cm. What are its length and width?`,
        ]),
        answer: `${x + k} cm and ${x} cm`, answerDisplay: `length $${x + k}$ cm, width $${x}$ cm`,
        worked: `Let the width be $w$ cm. $2w + 2(w + ${k}) = ${P}$, so $4w = ${P - 2 * k}$ and $w = ${x}$. The length is $${x} + ${k} = ${x + k}$ cm`,
        diagram: described(polygonShape([x + k, x, x + k, x], 'cm', { show: [0, 1], names: { 0: `(w + ${k}) cm`, 1: 'w cm' } })),
    };
}

// ── Properties of Geometrical Figures ────────────────────────────────────────

const QUADS = [
    { n: 'square', s: 'Which quadrilateral has exactly four equal sides and four right angles?' },
    { n: 'square', s: 'Which quadrilateral has all four sides equal and all four angles equal?' },
    { n: 'rhombus', s: 'Which quadrilateral has four equal sides, but not four right angles?' },
    { n: 'rhombus', s: 'Which quadrilateral has four equal sides, but no right angles?' },
    { n: 'rectangle', s: 'Which quadrilateral has four right angles, but not four equal sides?' },
    { n: 'rectangle', s: 'Which quadrilateral has four right angles, but its sides are not all equal?' },
    { n: 'parallelogram', s: 'Which quadrilateral has two pairs of parallel sides, but no right angles and sides that are not all equal?' },
    { n: 'trapezium', s: 'Which quadrilateral has exactly one pair of parallel sides?' },
    { n: 'kite', s: 'Which quadrilateral has two pairs of equal adjacent sides and no parallel sides?' },
];

// Triangle classification wording: each phrasing is its own clue shape.
const TRI_SIDES_Q = [
    (x, y, z) => `A triangle has sides of $${x}$ cm, $${y}$ cm and $${z}$ cm. Classify the triangle by its sides.`,
    (x, y, z) => `Name the type of triangle with sides $${x}$ cm, $${y}$ cm and $${z}$ cm.`,
    (x, y, z) => `A triangle has side lengths $${x}$ cm, $${y}$ cm and $${z}$ cm. Is it equilateral, isosceles or scalene?`,
    (x, y, z) => `Look at the triangle with sides $${x}$ cm, $${y}$ cm and $${z}$ cm. Which type of triangle is it, by its sides?`,
    (x, y, z) => `What kind of triangle has sides of $${x}$ cm, $${y}$ cm and $${z}$ cm?`,
    (x, y, z) => `Describe a triangle with sides $${x}$ cm, $${y}$ cm and $${z}$ cm, using the words equilateral, isosceles or scalene.`,
];
const TRI_ANGLES_Q = [
    (x, y, z) => `A triangle has angles of $${x}$°, $${y}$° and $${z}$°. Classify the triangle by its angles.`,
    (x, y, z) => `Name the type of triangle with angles $${x}$°, $${y}$° and $${z}$°.`,
    (x, y, z) => `A triangle has angles $${x}$°, $${y}$° and $${z}$°. Is it acute, right-angled or obtuse?`,
    (x, y, z) => `Look at the triangle with angles $${x}$°, $${y}$° and $${z}$°. Which type of triangle is it, by its angles?`,
    (x, y, z) => `What kind of triangle has angles of $${x}$°, $${y}$° and $${z}$°?`,
    (x, y, z) => `Describe a triangle with angles $${x}$°, $${y}$° and $${z}$°, using the words acute, right-angled or obtuse.`,
];

// 'classify-shapes' (exclusive): triangles by sides / angles, quadrilaterals by properties.
function classifyShapes(rng, diff) {
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            const SETS = [[4, 4, 4], [3, 3, 5], [6, 6, 2], [5, 5, 8], [3, 4, 5], [5, 7, 9], [4, 6, 7]];
            const [x, y, z] = rc(rng, SETS);
            const word = x === y && y === z ? 'equilateral' : (x === y || y === z || x === z) ? 'isosceles' : 'scalene';
            return { clue: rc(rng, TRI_SIDES_Q)(x, y, z), answer: word, answerDisplay: word, noWorking: true,
                worked: `Two equal sides: isosceles. Three equal: equilateral. No equal sides: scalene.`,
                diagram: sidesTriangle(x, y, z) };
        }
        const SETS = [[30, 60, 90], [45, 45, 90], [50, 60, 70], [100, 40, 40], [20, 30, 130]];
        const [x, y, z] = rc(rng, SETS);
        const word = Math.max(x, y, z) > 90 ? 'obtuse' : Math.max(x, y, z) === 90 ? 'right-angled' : 'acute';
        return { clue: rc(rng, TRI_ANGLES_Q)(x, y, z), answer: word, answerDisplay: word, noWorking: true,
            worked: `Largest angle $${Math.max(x, y, z)}$°, so the triangle is ${word}.`,
            diagram: anglesTriangle([x, y], [`${x}°`, `${y}°`, `${z}°`]) };
    }
    if (diff === 'Medium') {
        if (rng() < 0.5) {
            const a = ri(rng, 20, 80), b = ri(rng, 20, 80);
            if (a + b >= 180) return null;
            const third = 180 - a - b;
            const word = third > 90 ? 'obtuse' : third === 90 ? 'right-angled' : 'acute';
            const lead = rc(rng, [
                `Two interior angles of a triangle are $${a}$° and $${b}$°. Classify the triangle by its angles.`,
                `Two angles of a triangle measure $${a}$° and $${b}$°. Classify the triangle by its angles.`,
                `A triangle has two angles of $${a}$° and $${b}$°. What type of triangle is it, by its angles?`,
            ]);
            return { clue: lead, answer: word, answerDisplay: word,
                worked: `Third angle $= 180 - ${a} - ${b} = ${third}$°, so the triangle is ${word}.` };
        }
        const q = rc(rng, QUADS);
        return { clue: q.s, answer: q.n, answerDisplay: q.n, noWorking: true, worked: `The ${q.n} is the only quadrilateral with these properties.` };
    }
    // Hard: multiple choice.
    if (rng() < 0.5) {
        // Multi-step: the angles are written in x, so the student sums them to 180, solves, then
        // picks the value of x. (Checking which set of three angles adds to 180 is Easy work.)
        const x0 = ri(rng, 12, 35), a1 = rc(rng, [2, 3]), a2 = a1 === 2 ? 3 : rc(rng, [1, 2]);
        const k1 = ri(rng, 5, 25), k2 = ri(rng, 5, 25), c3 = 180 - (a1 + a2) * x0 - k1 - k2;
        if (c3 < 20 || c3 > 120) return null;
        const res = mcq(rng, `The angles of a triangle are $(${a1}x + ${k1})$°, $(${a2}x + ${k2})$° and $${c3}$°. Which value of $x$ is correct?`,
            [`$${x0}$`, `$${x0 + 4}$`, `$${x0 - 3}$`, `$${x0 + 7}$`]);
        // The known angle is drawn true and the two in x equally, so the drawing doesn't show x.
        const half = (180 - c3) / 2;
        return { ...res,
            diagram: anglesTriangle([half, half], [`(${a1 === 1 ? '' : a1}x + ${k1})°`, `(${a2 === 1 ? '' : a2}x + ${k2})°`, `${c3}°`]),
            worked: `$${a1}x + ${k1} + ${a2}x + ${k2} + ${c3} = 180$, so ${a1 + a2 === 1 ? '' : `$${a1 + a2}x = ${180 - c3 - k1 - k2}$, so `}$x = ${x0}$, which is (${res.answer})` };
    }
    const TRUE_WHY = {
        'Every square is a rhombus.': 'a square has four equal sides',
        'Every square is a rectangle.': 'a square has four right angles',
        'Every rectangle is a parallelogram.': 'opposite sides of a rectangle are parallel',
        'Every rhombus is a parallelogram.': 'opposite sides of a rhombus are parallel',
        'An equilateral triangle is also isosceles.': 'it has at least two equal sides',
    };
    const TRUE = Object.keys(TRUE_WHY);
    const FALSE = ['Every rhombus is a square.', 'Every rectangle is a square.', 'Every trapezium is a parallelogram.',
        'Every parallelogram is a rectangle.', 'Every kite is a rhombus.', 'An isosceles triangle is always equilateral.',
        'Every quadrilateral has a pair of parallel sides.'];
    const wrong = [];
    while (wrong.length < 3) { const f = rc(rng, FALSE); if (!wrong.includes(f)) wrong.push(f); }
    const truth = rc(rng, TRUE);
    const res = mcq(rng, 'Which statement is always true?', [truth, ...wrong]);
    return { ...res, noWorking: true, worked: `(${res.answer}) is true: ${TRUE_WHY[truth]}.` };
}

// 'angles' (extra, registered under Geometry and Properties of Geometrical Figures).
function angles(rng, diff) {
    if (diff === 'Easy') {
        const r = rng();
        if (r < 0.3) {
            const a = ri(rng, 5, 85);
            return { clue: `What is the complement of $${a}$°?`, answer: String(90 - a), answerDisplay: `$${90 - a}$°`, worked: `$90 - ${a} = ${90 - a}$` };
        }
        if (r < 0.6) {
            const a = ri(rng, 20, 170);
            return { clue: `What is the supplement of $${a}$°?`, answer: String(180 - a), answerDisplay: `$${180 - a}$°`, worked: `$180 - ${a} = ${180 - a}$` };
        }
        const [v, word, why] = rc(rng, [
            [ri(rng, 10, 89), 'acute', 'between $0$° and $90$°'],
            [90, 'right', 'exactly $90$°'],
            [ri(rng, 91, 179), 'obtuse', 'between $90$° and $180$°'],
            [180, 'straight', 'exactly $180$°'],
            [ri(rng, 181, 359), 'reflex', 'between $180$° and $360$°'],
            [360, 'revolution', 'exactly $360$°'],
        ]);
        return { clue: `An angle measures $${v}$°. Name the type of angle.`, answer: word, answerDisplay: word, noWorking: true,
            worked: `It is ${why}, so it is ${word === 'right' || word === 'straight' ? `a ${word} angle` : word === 'revolution' ? 'a revolution' : `${/^[aeiou]/.test(word) ? 'an' : 'a'} ${word} angle`}.` };
    }
    if (diff === 'Medium') {
        const a = ri(rng, 40, 150), b = ri(rng, 40, 150);
        const x = 360 - a - b;
        if (x < 20) return null;
        return { clue: `Three angles at a point are $${a}$°, $${b}$° and $x$°. Find $x$.`, answer: String(x), answerDisplay: `$${x}$`,
            worked: `$${a} + ${b} + x = 360$, so $x = ${x}$` };
    }
    // Hard: straight line, complementary or vertically opposite, with x in both expressions.
    const x = ri(rng, 5, 30);
    const kind = rc(rng, ['line', 'comp', 'vert']);
    const p = ri(rng, 1, 4);
    const expr = (k, c) => `${k === 1 ? '' : k}x${c >= 0 ? ` + ${c}` : ` - ${-c}`}`;
    if (kind === 'vert') {
        let r = ri(rng, 1, 4); if (r === p) r = p === 4 ? 1 : p + 1;
        const q1 = ri(rng, 5, 20), q2 = q1 + (p - r) * x;
        if (q2 < 1) return null;
        return { clue: `Two vertically opposite angles are $(${expr(p, q1)})$° and $(${expr(r, q2)})$°. Find $x$.`,
            answer: String(x), answerDisplay: `$x = ${x}$`, worked: `Vertically opposite angles are equal, so $${p}x + ${q1} = ${r}x + ${q2}$ and $x = ${x}$` };
    }
    const total = kind === 'line' ? 180 : 90;
    const r = ri(rng, 1, 4);
    const q1 = ri(rng, 5, 20), q2 = total - (p + r) * x - q1;
    if (q2 < 1) return null;
    const noun = kind === 'line' ? 'Two angles on a straight line are' : 'Two complementary angles are';
    return { clue: `${noun} $(${expr(p, q1)})$° and $(${expr(r, q2)})$°. Find $x$.`,
        answer: String(x), answerDisplay: `$x = ${x}$`, worked: `$${p}x + ${q1} + ${r}x + ${q2} = ${total}$, so $x = ${x}$` };
}

// ── Pythagoras' Theorem ──────────────────────────────────────────────────────

const isSquare = (n) => Number.isInteger(Math.sqrt(n));

// Easy, no diagram: name the side opposite the right angle. The hypotenuse is the side joining
// the two vertices that are not the right angle, written in the order they appear in the triangle name.
const TRI_NAMES = [['A', 'B', 'C'], ['P', 'Q', 'R'], ['X', 'Y', 'Z'], ['L', 'M', 'N'], ['D', 'E', 'F'], ['K', 'L', 'M'], ['S', 'T', 'U']];
function hypotenuseNaming(rng) {
    const verts = rc(rng, TRI_NAMES);
    const T = verts.join('');
    const R = rc(rng, verts);
    const others = verts.filter((v) => v !== R);
    const H = others.join('');
    if (rng() < 0.25) {
        const legs = others.map((o) => `${R}${o}`);
        const stem = `Triangle $${T}$ has a right angle at $${R}$. Which side is the hypotenuse?`;
        return {
            // Fourth option: the right angle itself (mixing up "opposite" and "at").
            ...mcq(rng, stem, [`$${H}$`, `$${legs[0]}$`, `$${legs[1]}$`, `$\\angle ${others[0]}${R}${others[1]}$`]),
            worked: `The hypotenuse is opposite the right angle at ${R}, so it is ${H}.`,
        };
    }
    return {
        clue: rc(rng, [
            `Triangle $${T}$ has a right angle at $${R}$. Which side is the hypotenuse?`,
            `In triangle $${T}$, the right angle is at $${R}$. Name the hypotenuse using two vertex letters.`,
            `Triangle $${T}$ is right-angled at $${R}$. Name the hypotenuse.`,
            `The right angle of triangle $${T}$ is at $${R}$. Which two vertices form the hypotenuse?`,
        ]),
        answer: H, answerDisplay: `$${H}$`,
        worked: `The hypotenuse is opposite the right angle at ${R}, so it is ${H}.`,
    };
}

// Easy / Medium, no diagram: which two consecutive whole numbers a square root lies between.
function surdBounds(rng) {
    let n;
    do { n = ri(rng, 2, 150); } while (isSquare(n));
    const k = Math.floor(Math.sqrt(n));
    return {
        clue: rc(rng, [
            `Between which two consecutive whole numbers does $\\sqrt{${n}}$ lie?`,
            `Find the two consecutive whole numbers that $\\sqrt{${n}}$ lies between.`,
            `Estimate: $\\sqrt{${n}}$ lies between which two consecutive whole numbers?`,
            `Write down the consecutive whole numbers that $\\sqrt{${n}}$ is between.`,
        ]),
        answer: `${k} and ${k + 1}`, answerDisplay: `$${k}$ and $${k + 1}$`,
        worked: `$${k}^2 = ${k * k}$ and $${k + 1}^2 = ${(k + 1) ** 2}$, so $\\sqrt{${n}}$ lies between $${k}$ and $${k + 1}$`,
    };
}

// 'hypotenuse' (extra): naming / surd estimates (Easy, Medium), navigation with rounding (Medium)
// and exact surd (Hard). Navigation and surd items carry a right-triangle diagram where they have sides.
function hypotenuseExtra(rng, diff) {
    if (diff === 'Easy') return rng() < 0.5 ? hypotenuseNaming(rng) : surdBounds(rng);
    if (diff === 'Medium') {
        if (rng() < 0.3) return surdBounds(rng);
        const a = ri(rng, 10, 90), b = ri(rng, 10, 90), s = a * a + b * b;
        if (isSquare(s)) return null;
        // Keep the place the clue asks for: 87.0 stays 87.0, not 87.
        const c = Math.sqrt(s), ans = c.toFixed(1);
        return {
            clue: `A ship sails $${a}$ km south and then $${b}$ km east. How far is it from its starting point, correct to $1$ decimal place?`,
            answer: String(ans), answerDisplay: `$${ans}\\text{ km}$`,
            worked: `$${a}^2 + ${b}^2 = ${s}$, so $\\sqrt{${s}} \\approx ${ans}$ km`,
            diagram: { type: 'right-triangle', a, b, c, missing: 'c' },
        };
    }
    // Hard: exact surd answer, shown as a surd and stored as its decimal value.
    const a = ri(rng, 1, 9), b = ri(rng, 1, 9), s = a * a + b * b;
    if (a === b || isSquare(s)) return null;
    const c = Math.sqrt(s);
    return {
        clue: `The two shorter sides of a right-angled triangle are $${a}$ cm and $${b}$ cm. Find the length of the hypotenuse as a surd.`,
        answer: String(c), answerDisplay: `$\\sqrt{${s}}\\text{ cm}$`,
        worked: `$c^2 = ${a}^2 + ${b}^2 = ${s}$, so $c = \\sqrt{${s}}$ cm`,
        diagram: { type: 'right-triangle', a, b, c, missing: 'c' },
    };
}

// ── Composite area and perimeter (Area / Geometry) ───────────────────────────

// A worded rectangle or triangle, in the unit its size calls for (Easy).
function wordedArea(rng) {
    if (rng() < 0.35) {
        const b = 2 * ri(rng, 2, 12), h = ri(rng, 3, 15), out = b * h / 2;
        return {
            clue: rc(rng, [
                `A triangular flag has a base of $${b}$ cm and a perpendicular height of $${h}$ cm. How much fabric is in the flag, in cm²?`,
                `A triangular tile has a base of $${b}$ cm and a perpendicular height of $${h}$ cm. Find its area.`,
            ]),
            answer: String(out), answerDisplay: `${out} cm²`,
            worked: `$A = \\frac{1}{2} \\times ${b} \\times ${h} = ${out}$ cm²`,
            diagram: { type: 'triangle-area', unit: 'cm', base: b, height: h },
        };
    }
    const w = ri(rng, 3, 9), l = w + ri(rng, 1, 6), out = l * w;
    return {
        clue: rc(rng, [
            `A rectangular lawn is $${l}$ m long and $${w}$ m wide. How many square metres of turf cover it?`,
            `Carpet is laid over the whole floor of a room $${l}$ m long and $${w}$ m wide. What area of carpet is used?`,
            `A rectangular courtyard is $${l}$ m long and $${w}$ m wide. What area has to be paved?`,
            `A rectangular vegetable garden measures $${l}$ m by $${w}$ m. Find its area.`,
        ]),
        answer: String(out), answerDisplay: `${out} m²`,
        worked: `$A = ${l} \\times ${w} = ${out}$ m²`,
        diagram: { type: 'rectangle', unit: 'm', l, w, missing: 'area' },
    };
}

// 'area-perimeter' (extra), Medium and Hard: composite areas described in words.
function compositeArea(rng, diff) {
    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // Rectangle with a square cut from one corner: area = WH − s².
            const W = ri(rng, 8, 20), H = ri(rng, 6, 15), s = ri(rng, 2, Math.min(W, H) - 3);
            const area = W * H - s * s;
            return {
                clue: rc(rng, [
                    `A rectangular sheet measures $${W}$ cm by $${H}$ cm. A square of side $${s}$ cm is cut from one corner. Find the area of the remaining piece.`,
                    `A rectangular tile is $${W}$ cm by $${H}$ cm. A square piece with sides of $${s}$ cm is removed from a corner. What area is left?`,
                    `A $${W}$ cm by $${H}$ cm rectangle has a $${s}$ cm by $${s}$ cm square cut out of one corner. Find the area of the shape that remains.`,
                ]),
                answer: String(area), answerDisplay: `${area} cm²`,
                worked: `$${W} \\times ${H} - ${s} \\times ${s} = ${W * H} - ${s * s} = ${area}$ cm²`,
                diagram: describedL({ W, H, p: s, q: s }, 'cm', { show: [0, 2, 3, 5] }),
            };
        }
        // L-shape: a p by q corner removed from a W by H rectangle.
        const W = ri(rng, 6, 14), H = ri(rng, 6, 14), p = ri(rng, 2, W - 3), q = ri(rng, 2, H - 3);
        const area = W * H - p * q;
        return {
            clue: rc(rng, [
                `An L-shaped room is a rectangle $${W}$ m by $${H}$ m with a $${p}$ m by $${q}$ m rectangle removed from one corner. Find its floor area.`,
                `An L-shaped courtyard is made by cutting a $${p}$ m by $${q}$ m corner out of a $${W}$ m by $${H}$ m rectangle. Calculate its area.`,
                `A block of land is $${W}$ m by $${H}$ m, with a $${p}$ m by $${q}$ m corner missing, so it is L-shaped. What is the area of the block?`,
            ]),
            answer: String(area), answerDisplay: `${area} m²`,
            worked: `$${W} \\times ${H} - ${p} \\times ${q} = ${W * H} - ${p * q} = ${area}$ m²`,
            diagram: describedL({ W, H, p, q }, 'm', { show: [0, 2, 3, 5] }),
        };
    }
    // Hard: a border around a rectangle, or a backyard with two paved parts.
    if (rng() < 0.45) {
        const w = ri(rng, 4, 10), l = w + ri(rng, 1, 8), b = rc(rng, [1, 1, 2, 3]), L = l + 2 * b, W = w + 2 * b, out = L * W - l * w;
        return {
            clue: rc(rng, [
                `A rectangular pool is $${l}$ m long and $${w}$ m wide. A path $${b}$ m wide goes all the way around it. Find the area of the path.`,
                `A garden bed measures $${l}$ m by $${w}$ m. It has a gravel border $${b}$ m wide on every side. What area does the gravel cover?`,
                `A $${l}$ m by $${w}$ m lawn has a concrete edge $${b}$ m wide on every side. How many square metres of concrete are there?`,
            ]),
            answer: String(out), answerDisplay: `${out} m²`,
            worked: `The outside rectangle is $${l} + 2 \\times ${b} = ${L}$ m by $${w} + 2 \\times ${b} = ${W}$ m. $${L} \\times ${W} - ${l} \\times ${w} = ${L * W} - ${l * w} = ${out}$ m²`,
            diagram: described({ ...holed({ W: L, H: W, w: l, h: w }, 'm'), sides: [], dims: [{ a: [L / 2, 0], b: [L / 2, b], s: `${b} m` }] }),
        };
    }
    // Backyard: lawn = total − patio − path (paved areas do not overlap).
    const LL = ri(rng, 12, 25), WW = ri(rng, 8, 18), a = ri(rng, 3, 6), b = ri(rng, 2, 5), c = ri(rng, 1, 2), d = ri(rng, 4, WW);
    const total = LL * WW, paved = a * b + c * d, lawn = total - paved;
    return {
        clue: rc(rng, [
            `A rectangular backyard measures $${LL}$ m by $${WW}$ m. A patio measuring $${a}$ m by $${b}$ m and a path measuring $${c}$ m by $${d}$ m are paved. The paved areas do not overlap. Find the area of lawn that remains.`,
            `The backyard is $${LL}$ m by $${WW}$ m. Paving covers a $${a}$ m by $${b}$ m patio and a $${c}$ m by $${d}$ m path, with no overlap. How many square metres of lawn are left?`,
            `A backyard is $${LL}$ m long and $${WW}$ m wide. A $${a}$ m × $${b}$ m patio and a $${c}$ m × $${d}$ m path are paved, without overlapping. Calculate the lawn area in m².`,
        ]),
        answer: String(lawn), answerDisplay: `${lawn} m²`,
        worked: `$${LL} \\times ${WW} = ${total}$ m², $${a} \\times ${b} + ${c} \\times ${d} = ${paved}$ m², $${total} - ${paved} = ${lawn}$ m²`,
        diagram: backyard({ LL, WW, a, b, c, d }),
    };
}

// The backyard from above: the patio near the left-hand side and the path near the right, both starting
// from the back of the house along the bottom.
function backyard({ LL, WW, a, b, c, d }) {
    const box = (x, y, w, h) => ({ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }), m = (v) => `${v} m`, x = LL - c - 1;
    return {
        type: 'compound', pts: box(0, 0, LL, WW).pts, sides: [{ i: 2, s: m(LL) }, { i: 1, s: m(WW) }],
        holes: [box(1, 0, a, b), box(x, 0, c, d)],
        lines: [{ a: [1, b], b: [1 + a, b], s: m(a), bare: true }, { a: [1 + a, b], b: [1 + a, 0], s: m(b), bare: true },
            { a: [x, 0], b: [x, d], s: m(d), bare: true }],
        dims: [{ a: [x + c, 0], b: [x, 0], s: m(c), off: -8 }],
    };
}

// 'area-perimeter' (extra, Area and Geometry): the existing two-rectangle / triangle variants
// (areaPerimeter) are kept; composite shapes are added alongside them.
function areaPerimeterSuite(rng, diff) {
    if (diff === 'Easy') return wordedArea(rng);
    if (rng() < 0.5) {
        const old = areaPerimeter(rng, diff);
        if (old) return old;
    }
    return compositeArea(rng, diff);
}

// ── Surface area (Area: Stage 5; Geometry: both stages) ──────────────────────

// Right-angled cross-sections as [short side, long side, hypotenuse].
const RIGHT_TRIPLES = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [7, 24, 25], [9, 12, 15]];
// Isosceles cross-sections as [half-base, height, sloping side]; half-base² + height² = side².
const SLOPE_TRIPLES = [[3, 4, 5], [4, 3, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [9, 12, 15], [12, 5, 13]];

// Easy: cube or cuboid, all six faces from its dimensions.
function cubeOrCuboidSA(rng) {
    if (rng() < 0.4) {
        const e = ri(rng, 2, 9), sa = 6 * e * e;
        return {
            clue: rc(rng, [
                `A cube has edges of length $${e}$ cm. Find its total surface area.`,
                `Each edge of a cube is $${e}$ cm long. What is the total surface area of the cube?`,
                `Find the surface area of a cube with side length $${e}$ cm.`,
                `A cube has a side length of $${e}$ cm. Calculate the total area of its six faces.`,
            ]),
            answer: String(sa), answerDisplay: `${sa} cm²`,
            worked: `$SA = 6 \\times ${e}^2 = ${sa}$ cm²`,
            diagram: { type: 'solid', kind: 'prism', dims: { l: e, w: e, h: e }, unit: 'cm', find: 'SA' },
        };
    }
    const l = ri(rng, 2, 9), w = ri(rng, 2, 7), h = ri(rng, 2, 6);
    const sa = 2 * (l * w + l * h + w * h);
    return {
        clue: rc(rng, [
            `A cuboid is $${l}$ cm long, $${w}$ cm wide and $${h}$ cm high. Find the total area of its six faces.`,
            `What is the total surface area of a rectangular prism measuring $${l}$ cm by $${w}$ cm by $${h}$ cm?`,
            `Find the total area of all six faces of a box that is $${l}$ cm long, $${w}$ cm wide and $${h}$ cm high.`,
        ]),
        answer: String(sa), answerDisplay: `${sa} cm²`,
        worked: `$SA = 2(${l * w} + ${l * h} + ${w * h}) = ${sa}$ cm²`,
        diagram: { type: 'solid', kind: 'prism', dims: { l, w, h }, unit: 'cm', find: 'SA' },
    };
}

// Medium: triangular prism with a right-angled cross-section, SA = pq + (p + q + c)L.
function rightPrismSA(rng) {
    const [p0, q0, c0] = rc(rng, RIGHT_TRIPLES), k = rc(rng, [1, 1, 2]);
    const p = p0 * k, q = q0 * k, c = c0 * k, L = ri(rng, 3, 12);
    const sa = p * q + (p + q + c) * L;
    return {
        clue: rc(rng, [
            `A triangular prism has a right-angled triangular cross-section with shorter sides $${p}$ cm and $${q}$ cm, and a hypotenuse of $${c}$ cm. The prism is $${L}$ cm long. Find its total surface area.`,
            `The cross-section of a triangular prism is a right-angled triangle with sides $${p}$ cm, $${q}$ cm and $${c}$ cm. The length of the prism is $${L}$ cm. Calculate the total surface area of the prism.`,
            `A triangular prism is $${L}$ cm long. Its cross-section is a right-angled triangle with shorter sides $${p}$ cm and $${q}$ cm and hypotenuse $${c}$ cm. Find the total surface area.`,
            `Find the total surface area of a triangular prism whose right-angled cross-section has sides $${p}$ cm, $${q}$ cm and $${c}$ cm, and whose length is $${L}$ cm.`,
        ]),
        answer: String(sa), answerDisplay: `${sa} cm²`,
        worked: `$SA = ${p} \\times ${q} + (${p} + ${q} + ${c}) \\times ${L} = ${p * q} + ${(p + q + c) * L} = ${sa}$ cm²`,
        diagram: { type: 'solid', kind: 'right-prism', dims: { a: Math.min(p, q), b: Math.max(p, q), c, L }, find: 'SA' },
    };
}

// Medium: open cylinder (no lid), SA = πr² + 2πrh, to 2 d.p.
function openCylinderSA(rng) {
    const r = ri(rng, 6, 15), h = ri(rng, 12, 30);
    const s = fixedHU((Math.PI * r * r + 2 * Math.PI * r * h), 2);
    return {
        clue: rc(rng, [
            `An open cylindrical bucket has no lid. It has a radius of $${r}$ cm and a height of $${h}$ cm. Find its total surface area, giving your answer to 2 decimal places.`,
            `A cylindrical pencil pot with no top has radius $${r}$ cm and height $${h}$ cm. Calculate its surface area, correct to 2 decimal places.`,
            `A cylinder is open at the top. Its radius is $${r}$ cm and its height is $${h}$ cm. Find its total surface area to 2 decimal places.`,
        ]),
        answer: s, answerDisplay: `${s} cm²`,
        worked: `$SA = \\pi r^2 + 2\\pi rh = \\pi(${r})^2 + 2\\pi(${r})(${h}) \\approx ${s}$ cm²`,
        diagram: { type: 'solid', kind: 'cylinder', dims: { r, h }, find: 'SA', open: true, hint: false },
    };
}

// Hard: half-cylinder including its rectangular base, SA = πrL + πr² + 2rL, to 2 d.p.
function halfCylinderSA(rng) {
    const r = ri(rng, 2, 8), L = ri(rng, 4, 15);
    const s = fixedHU((Math.PI * r * L + Math.PI * r * r + 2 * r * L), 2);
    return {
        clue: rc(rng, [
            `A half-cylinder has a radius of $${r}$ m and a length of $${L}$ m. It is cut along its length so that it sits on a flat rectangular base. Find its total surface area, including the rectangular base, correct to 2 decimal places.`,
            `A solid half-cylinder has radius $${r}$ m and length $${L}$ m. Calculate its total surface area, including the flat rectangular face, to 2 decimal places.`,
            `A half-cylinder with radius $${r}$ m and length $${L}$ m is made by cutting a solid cylinder in half lengthwise. Find its total surface area, including the rectangular base, to 2 decimal places.`,
        ]),
        answer: s, answerDisplay: `${s} m²`,
        worked: `$SA = \\pi r L + \\pi r^2 + 2rL = \\pi(${r})(${L}) + \\pi(${r})^2 + 2(${r})(${L}) \\approx ${s}$ m²`,
        diagram: { type: 'solid', kind: 'half-cylinder', dims: { r, L }, unit: 'm', find: 'SA' },
    };
}

// Hard: isosceles triangular prism; the sloping side must first be found by Pythagoras.
// SA = b × ht + (b + 2s) × L.
function slopePrismSA(rng) {
    const [a, ht, s] = rc(rng, SLOPE_TRIPLES);
    const b = 2 * a, L = ri(rng, 4, 15);
    const sa = b * ht + (b + 2 * s) * L;
    return {
        clue: rc(rng, [
            `A triangular prism has an isosceles cross-section with base $${b}$ cm and perpendicular height $${ht}$ cm. The two sloping sides are equal. The prism is $${L}$ cm long. Find its total surface area.`,
            `The cross-section of a triangular prism is an isosceles triangle with base $${b}$ cm and perpendicular height $${ht}$ cm. The prism is $${L}$ cm long. Calculate its total surface area.`,
            `An isosceles triangular prism has a base of $${b}$ cm and a height of $${ht}$ cm on its cross-section. Its length is $${L}$ cm. Find the total surface area.`,
        ]),
        answer: String(sa), answerDisplay: `${sa} cm²`,
        worked: `$s = \\sqrt{${a}^2 + ${ht}^2} = ${s}$ cm; $SA = ${b} \\times ${ht} + (${b} + 2 \\times ${s}) \\times ${L} = ${sa}$ cm²`,
        diagram: { type: 'solid', kind: 'tri-prism', dims: { b, ht, L }, unit: 'cm', find: 'SA' },
    };
}

function surfaceArea(rng, diff) {
    if (diff === 'Easy') return cubeOrCuboidSA(rng);
    if (diff === 'Medium') return rng() < 0.5 ? rightPrismSA(rng) : openCylinderSA(rng);
    return rng() < 0.5 ? halfCylinderSA(rng) : slopePrismSA(rng);
}

// ── Volume (Volume: prism, cylinder) ─────────────────────────────────────────

// 'prism' (extra): trapezium cross-section, V = ½(a + b) × h × length.
// Medium: a trough or a planter in cm. Hard: what a trough, a bin or a channel holds, in decimal
// metres with the answer in litres.
function trapeziumPrism(rng, diff) {
    if (diff === 'Medium') {
        const a = ri(rng, 6, 15), b = a + 2 * ri(rng, 1, 6), h = ri(rng, 5, 15), L = ri(rng, 20, 60);
        const V = ((a + b) / 2) * h * L;
        return {
            clue: rc(rng, [
                `A garden planter has a cross-section shaped like a trapezium. Its parallel sides are $${a}$ cm and $${b}$ cm, the perpendicular height is $${h}$ cm, and the planter is $${L}$ cm long. Find its volume.`,
                `The end of a concrete trough is a trapezium with parallel sides $${a}$ cm and $${b}$ cm and a perpendicular height of $${h}$ cm. The trough is $${L}$ cm long. Calculate its volume in cm³.`,
                `A trapezoidal prism has parallel sides $${a}$ cm and $${b}$ cm, a perpendicular height of $${h}$ cm and a length of $${L}$ cm. Find its volume.`,
            ]),
            answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
            worked: `$V = \\tfrac{1}{2}(${a} + ${b}) \\times ${h} \\times ${L} = ${(a + b) / 2} \\times ${h} \\times ${L} = ${V}\\text{ cm}^3$`,
            diagram: { type: 'solid', kind: 'trapezium-prism', dims: { a, b, ht: h, L }, find: 'V' },
        };
    }
    if (diff !== 'Hard') return null;
    // Decimal metres in tenths, so the litre answer is always a whole number.
    const [aR, bR, hR, LR, word] = rc(rng, [
        [[3, 6], [7, 12], [4, 7], [2, 6], (sides, h, L) => `A cattle trough has a cross-section shaped like a trapezium. Its parallel sides are ${sides}, its perpendicular height is ${h}, and it is ${L} long. How many litres of water does the trough hold?`],
        [[3, 6], [7, 12], [4, 7], [2, 6], (sides, h, L) => `A water trough is a trapezoidal prism. Its parallel sides are ${sides}, its perpendicular height is ${h} and its length is ${L}. Calculate its capacity in litres (1 m³ = 1000 L).`],
        [[18, 24], [28, 40], [9, 14], [2, 2], (sides, h, L) => `The side of a skip bin is a trapezium with parallel sides ${sides} and a perpendicular height of ${h}. The bin is ${L} wide. Find how many litres it holds when filled level with the top.`],
        [[5, 9], [11, 20], [4, 8], [10, 30], (sides, h, L) => `An irrigation channel has a cross-section shaped like a trapezium. Its parallel sides are ${sides} and its depth is ${h}. How many litres of water are in a ${L} length of the channel when it is full?`],
    ]);
    const a10 = ri(rng, ...aR), b10 = ri(rng, ...bR), h10 = ri(rng, ...hR), L = ri(rng, ...LR);
    const am = a10 / 10, bm = b10 / 10, hm = h10 / 10;
    const m3 = round((a10 + b10) * h10 * L / 200, 3);
    const litres = (a10 + b10) * h10 * L * 5;
    return {
        clue: word(`$${am}$ m and $${bm}$ m`, `$${hm}$ m`, `$${L}$ m`),
        answer: String(litres), answerDisplay: `$${groupLong(litres)}\\text{ L}$`,
        worked: `$V = \\tfrac{1}{2}(${am} + ${bm}) \\times ${hm} \\times ${L} = ${m3}$ m³ $= ${groupLong(litres)}$ L`,
        diagram: { type: 'solid', kind: 'trapezium-prism', dims: { a: am, b: bm, ht: hm, L }, unit: 'm', find: 'litres' },
    };
}

// 'cylinder' (extra): volume from a diameter, to 1 d.p. (Medium only). The drawing labels the
// diameter, so the halving step is left to do.
function cylinderDiameter(rng, diff) {
    if (diff !== 'Medium') return null;
    const d = ri(rng, 5, 20), h = ri(rng, 6, 25), r = d / 2;
    const s = fixedHU((Math.PI * r * r * h), 1);
    return {
        clue: rc(rng, [
            `A cylindrical tin has a diameter of $${d}$ cm and a height of $${h}$ cm. Find its volume, correct to 1 decimal place.`,
            `Calculate the volume of a cylinder with diameter $${d}$ cm and height $${h}$ cm. Give your answer correct to 1 decimal place.`,
            `A cylinder has a diameter of $${d}$ cm and a height of $${h}$ cm. Find its volume in cm³, rounded to 1 decimal place.`,
        ]),
        answer: s, answerDisplay: `$${s}\\text{ cm}^3$`,
        worked: `$r = ${d} \\div 2 = ${r}$ cm; $V = \\pi r^2 h = \\pi \\times ${r}^2 \\times ${h} \\approx ${s}\\text{ cm}^3$`,
        diagram: { type: 'solid', kind: 'cylinder', dims: { d, h }, find: 'V', hint: false },
    };
}

// ── Registry ─────────────────────────────────────────────────────────────────

const ANGLES = { fn: angles, exclusive: false };
const AREA_PERIMETER = { fn: areaPerimeterSuite, exclusive: false };
const SURFACE_AREA = { fn: surfaceArea, exclusive: false };

export const EXAM_OPS = {
    'Ratios & Rates': {
        'map-scale': { fn: mapScale, exclusive: true },
        'unit-rate': { fn: (rng, diff) => (diff === 'Hard' ? combinedWork(rng)
            : diff === 'Medium' && rng() < 0.5 ? payCompare(rng) : unitRate(rng, diff)), exclusive: false },
        'speed': { fn: speedKmh, exclusive: false },
        'equivalent': { fn: equivalentWorded, exclusive: false },
        'simplify': { fn: simplifyRatio, exclusive: false },
    },
    'Area': {
        'area-units': { fn: areaUnits, exclusive: true },
        'area-perimeter': AREA_PERIMETER,
        'surface-area': SURFACE_AREA,
    },
    'Volume': {
        'prism': { fn: trapeziumPrism, exclusive: false },
        'cylinder': { fn: cylinderDiameter, exclusive: false },
    },
    'Properties of Geometrical Figures': {
        'classify-shapes': { fn: classifyShapes, exclusive: true },
        'angles': ANGLES,
    },
    'Geometry': {
        'angles': ANGLES,
        'area-perimeter': AREA_PERIMETER,
        'surface-area': SURFACE_AREA,
    },
    'Length': {
        'perimeter': { fn: perimeterExtra, exclusive: false },
    },
    "Pythagoras' Theorem": {
        'hypotenuse': { fn: hypotenuseExtra, exclusive: false },
    },
};
