// generators/exam/measurement.js — exam-style variants (see ./index.js for the contract).
// Measurement & Space and Ratios & Rates wording modelled on the school's Stage 4 papers.

import { ri, rc, pickName, gcd, simplify, round, money, mcq } from '../genUtils.js';

const grp = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');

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
            `On a map, a bridge is $${cm}$ cm long. If $1$ cm represents $${k}$ km, what is the real length of the bridge in km?`,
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
        ]),
        answer: String(cm), answerDisplay: `$${cm}$ cm`,
        worked: `$${km}\\text{ km} = ${grp(km * 100000)}$ cm, and $${grp(km * 100000)} \\div ${grp(n)} = ${cm}$ cm`,
    };
}

// 'unit-rate' (extra): fuel economy, cost per m², pay-rate comparison, combined work rate.
function unitRate(rng, diff) {
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            const r = rc(rng, [8, 9, 10, 12, 14]);
            const v = ri(rng, 20, 45);
            return {
                clue: `${pickName(rng)}'s car uses fuel at $${r}$ km/L. How far can it travel on $${v}$ L?`,
                answer: String(r * v), answerDisplay: `$${r * v}$ km`,
                worked: `$${r} \\times ${v} = ${r * v}$ km`,
            };
        }
        const r = rc(rng, [9, 10, 12, 15]);
        const k = ri(rng, 3, 9);
        return {
            clue: `${pickName(rng)}'s car travels $${r}$ km per litre. How much fuel is needed for $${r * k}$ km?`,
            answer: String(k), answerDisplay: `$${k}$ L`,
            worked: `$${r * k} \\div ${r} = ${k}$ L`,
        };
    }
    if (diff === 'Medium') {
        const p = rc(rng, [3.5, 4.95, 6.25, 2.4]);
        const q = rc(rng, [50, 100, 200, 250]);
        const cost = round(p * q, 2);
        return {
            clue: `Grass costs $\\$${money(p)}$ per m². Find the cost to cover $${q}$ m².`,
            answer: String(cost), answerDisplay: `$\\$${money(cost)}$`,
            worked: `$${money(p)} \\times ${q} = ${money(cost)}$`,
        };
    }
    return null;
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
        clue: `${n1} can finish a job in $${a}$ days. ${n2} can finish it in $${b}$ days. Working together, how many days will it take? Give your answer correct to $1$ decimal place.`,
        answer: String(v), answerDisplay: `$${v}$ days`,
        worked: `$\\frac{1}{${a}} + \\frac{1}{${b}}$ per day, so $\\frac{${a * b}}{${a + b}} = ${v}$ days`,
    };
}

// 'speed' (extra): walking speed in km/h from metres and minutes.
function speedKmh(rng, diff) {
    if (diff === 'Easy') return null;
    // Walking pace, 3–5.4 km/h: [metres, minutes].
    const PAIRS = [[600, 10], [900, 12], [1500, 20], [1000, 15], [2000, 30], [2500, 30], [1800, 20], [3000, 40], [1200, 18], [4500, 50]];
    const [d, t] = rc(rng, PAIRS);
    const ans = round((d / 1000) / (t / 60), 2);
    return {
        clue: `${pickName(rng)} walks $${d}$ m in $${t}$ minutes. Find the speed in km/h.`,
        answer: String(ans), answerDisplay: `$${ans}$ km/h`,
        worked: `$${d} \\div 1000 = ${d / 1000}$ km, $${t} \\div 60 = ${round(t / 60, 4)}$ h, $${ans}$ km/h`,
    };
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
        const s = ri(rng, Math.ceil(T / 2), T - 1);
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
    const x = ri(rng, 2, 60), y = ri(rng, 5, 80);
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
        ]);
        return { clue: mmClue, answer: String(out), answerDisplay: `$${out}\\text{ mm}^2$`,
            worked: `$${v} \\times 100 = ${out}$` };
    }
    if (diff === 'Medium') {
        const r = rng();
        if (r < 0.2) {
            const v = ri(rng, 2, 9), out = v * 10000;
            return { clue: `Convert $${v}$ ha to m².`, answer: String(out), answerDisplay: `$${grp(out)}\\text{ m}^2$`,
                worked: `$1\\text{ ha} = 10\\,000\\text{ m}^2$, so $${v} \\times 10\\,000 = ${grp(out)}$` };
        }
        if (r < 0.35) {
            const v = ri(rng, 2, 9), out = v * 10000;
            return { clue: `How many m² are in $${v}$ ha?`, answer: String(out), answerDisplay: `$${grp(out)}\\text{ m}^2$`,
                worked: `$1\\text{ ha} = 10\\,000\\text{ m}^2$, so $${v} \\times 10\\,000 = ${grp(out)}$` };
        }
        if (r < 0.5) {
            const v = ri(rng, 2, 9), m2 = v * 10000;
            return { clue: `Convert $${grp(m2)}\\text{ m}^2$ to hectares.`, answer: String(v), answerDisplay: `$${v}\\text{ ha}$`,
                worked: `$${grp(m2)} \\div 10\\,000 = ${v}$ ha` };
        }
        if (r < 0.65) {
            const v = ri(rng, 2, 9), m2 = v * 10000;
            return { clue: `How many hectares are in $${grp(m2)}$ m²?`, answer: String(v), answerDisplay: `$${v}\\text{ ha}$`,
                worked: `$${grp(m2)} \\div 10\\,000 = ${v}$ ha` };
        }
        if (r < 0.8) {
            const v = ri(rng, 2, 9), out = v * 1000000;
            return { clue: `Convert $${v}$ km² to m².`, answer: String(out), answerDisplay: `$${grp(out)}\\text{ m}^2$`,
                worked: `$1\\text{ km}^2 = 1\\,000\\,000\\text{ m}^2$, so $${v} \\times 1\\,000\\,000 = ${grp(out)}$` };
        }
        const v = ri(rng, 2, 9), out = v * 100;
        return { clue: `Convert $${v}$ km² to hectares.`, answer: String(out), answerDisplay: `$${out}\\text{ ha}$`,
            worked: `$1\\text{ km}^2 = 100\\text{ ha}$, so $${v} \\times 100 = ${out}$` };
    }
    // Hard: decimals, reverse conversion, cm² to m², and a paddock in hectares.
    const r = rng();
    if (r < 0.2) {
        const val = ri(rng, 11, 99) * 10000;   // m², gives a tidy decimal km²
        const out = round(val / 1000000, 2);
        return { clue: `Convert $${grp(val)}\\text{ m}^2$ to km².`, answer: String(out), answerDisplay: `$${out}\\text{ km}^2$`,
            worked: `$${grp(val)} \\div 1\\,000\\,000 = ${out}$ km²` };
    }
    if (r < 0.35) {
        const val = ri(rng, 11, 99) * 10000;
        const out = round(val / 1000000, 2);
        return { clue: `Express $${grp(val)}$ m² in km².`, answer: String(out), answerDisplay: `$${out}\\text{ km}^2$`,
            worked: `$${grp(val)} \\div 1\\,000\\,000 = ${out}$ km²` };
    }
    if (r < 0.5) {
        const ha = rc(rng, [0.35, 0.25, 1.2, 2.5, 0.8]);
        const out = round(ha * 10000, 2);
        return { clue: `Convert $${ha}$ ha to m².`, answer: String(out), answerDisplay: `$${grp(out)}\\text{ m}^2$`,
            worked: `$${ha} \\times 10\\,000 = ${grp(out)}$ m²` };
    }
    if (r < 0.6) {
        const ha = rc(rng, [0.35, 0.25, 1.2, 2.5, 0.8]);
        const out = round(ha * 10000, 2);
        return { clue: `Express $${ha}$ ha in m².`, answer: String(out), answerDisplay: `$${grp(out)}\\text{ m}^2$`,
            worked: `$${ha} \\times 10\\,000 = ${grp(out)}$ m²` };
    }
    if (r < 0.75) {
        const val = ri(rng, 1, 999) * 100;      // cm², so the m² answer has at most 2 decimal places
        const out = round(val / 10000, 4);
        return { clue: `Convert $${grp(val)}$ cm² to m².`, answer: String(out), answerDisplay: `$${out}\\text{ m}^2$`,
            worked: `$${grp(val)} \\div 10\\,000 = ${out}$ m²` };
    }
    if (r < 0.85) {
        const l = rc(rng, [150, 200, 250, 300]), w = rc(rng, [80, 100, 120, 150]);
        const ha = round((l * w) / 10000, 4);
        return { clue: `A rectangular paddock measures $${l}$ m by $${w}$ m. Find its area in hectares.`, answer: String(ha), answerDisplay: `$${ha}\\text{ ha}$`,
            worked: `$${l} \\times ${w} = ${grp(l * w)}$ m², $${grp(l * w)} \\div 10\\,000 = ${ha}$ ha` };
    }
    const km2 = rc(rng, [0.5, 1.25, 2.4, 0.75]);
    const out = round(km2 * 100, 2);
    return { clue: `Convert $${km2}$ km² to hectares.`, answer: String(out), answerDisplay: `$${out}\\text{ ha}$`,
        worked: `$${km2} \\times 100 = ${out}$ ha` };
}

// 'area-perimeter' (extra): Hard triangle with mixed units; Medium composite of two rectangles.
function areaPerimeter(rng, diff) {
    if (diff === 'Medium') {
        const a = ri(rng, 3, 9), b = ri(rng, 2, 7), c = ri(rng, 2, 6), d = ri(rng, 2, 5);
        const out = a * b + c * d;
        return {
            clue: `A composite shape is made of two rectangles. One measures $${a}$ m by $${b}$ m and the other measures $${c}$ m by $${d}$ m. Find the total area.`,
            answer: String(out), answerDisplay: `$${out}\\text{ m}^2$`,
            worked: `$${a} \\times ${b} + ${c} \\times ${d} = ${out}$ m²`,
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
    };
}

// ── Length ───────────────────────────────────────────────────────────────────

// 'perimeter' (extra): perimeter from listed sides (Easy); unknown side from a given perimeter (Hard).
function perimeterExtra(rng, diff) {
    if (diff === 'Easy') {
        const n = ri(rng, 4, 6);
        const sides = Array.from({ length: n }, () => ri(rng, 2, 12));
        const sum = sides.reduce((x, y) => x + y, 0);
        const txt = sides.slice(0, -1).map(s => `$${s}$ cm`).join(', ') + ` and $${sides[n - 1]}$ cm`;
        const lead = rc(rng, [
            `A polygon has side lengths ${txt}. Find its perimeter.`,
            `Find the perimeter of a polygon with sides of ${txt}.`,
            `The sides of a polygon measure ${txt}. Calculate its perimeter.`,
        ]);
        return {
            clue: lead,
            answer: String(sum), answerDisplay: `$${sum}\\text{ cm}$`,
            worked: `$${sides.join(' + ')} = ${sum}$ cm`,
        };
    }
    if (diff !== 'Hard') return null;
    const x = ri(rng, 2, 9), P = 4 * x + 10;
    return {
        clue: `A quadrilateral has sides $x$ cm, $(x + 2)$ cm, $2x$ cm and $8$ cm. Its perimeter is $${P}$ cm. Find $x$.`,
        answer: String(x), answerDisplay: `$${x}$ cm`,
        worked: `$x + (x + 2) + 2x + 8 = ${P}$, so $4x = ${P - 10}$ and $x = ${x}$`,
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
];
const TRI_ANGLES_Q = [
    (x, y, z) => `A triangle has angles of $${x}$°, $${y}$° and $${z}$°. Classify the triangle by its angles.`,
    (x, y, z) => `Name the type of triangle with angles $${x}$°, $${y}$° and $${z}$°.`,
    (x, y, z) => `A triangle has angles $${x}$°, $${y}$° and $${z}$°. Is it acute, right-angled or obtuse?`,
];

// 'classify-shapes' (exclusive): triangles by sides / angles, quadrilaterals by properties.
function classifyShapes(rng, diff) {
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            const SETS = [[4, 4, 4], [3, 3, 5], [6, 6, 2], [5, 5, 8], [3, 4, 5], [5, 7, 9], [4, 6, 7]];
            const [x, y, z] = rc(rng, SETS);
            const word = x === y && y === z ? 'equilateral' : (x === y || y === z || x === z) ? 'isosceles' : 'scalene';
            return { clue: rc(rng, TRI_SIDES_Q)(x, y, z), answer: word, answerDisplay: word,
                worked: `Two equal sides: isosceles. Three equal: equilateral. No equal sides: scalene.` };
        }
        const SETS = [[30, 60, 90], [45, 45, 90], [50, 60, 70], [100, 40, 40], [20, 30, 130]];
        const [x, y, z] = rc(rng, SETS);
        const word = Math.max(x, y, z) > 90 ? 'obtuse' : Math.max(x, y, z) === 90 ? 'right-angled' : 'acute';
        return { clue: rc(rng, TRI_ANGLES_Q)(x, y, z), answer: word, answerDisplay: word,
            worked: `Largest angle $${Math.max(x, y, z)}$°, so the triangle is ${word}.` };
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
        return { clue: q.s, answer: q.n, answerDisplay: q.n, worked: `The ${q.n} is the only quadrilateral with these properties.` };
    }
    // Hard: multiple choice.
    if (rng() < 0.5) {
        const a = ri(rng, 30, 80), b = ri(rng, 30, 80);
        const c = 180 - a - b;
        if (c < 10) return null;
        const fmt = (p, q, r) => `$${p}$°, $${q}$° and $${r}$°`;
        const res = mcq(rng, 'Which set of angles could be the angles of a triangle?',
            [fmt(a, b, c), fmt(a, b, c + 10), fmt(a + 30, b, c), fmt(a, b + 40, c + 40)]);
        return { ...res, worked: `Angles of a triangle sum to $180$°: $${a} + ${b} + ${c} = 180$, so (${res.answer}).` };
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
    return { ...res, worked: `(${res.answer}) is true: ${TRUE_WHY[truth]}.` };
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
        return { clue: `An angle measures $${v}$°. Name the type of angle.`, answer: word, answerDisplay: word,
            worked: `It is ${why}, so it is ${word === 'right' || word === 'straight' ? `a ${word} angle` : word === 'revolution' ? 'a revolution' : `an ${word} angle`}.` };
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

// 'hypotenuse' (extra): navigation with rounding (Medium / Hard) and exact surd (Hard).
// Each carries a right-triangle diagram so the diagram-based checks stay consistent.
function hypotenuseExtra(rng, diff) {
    if (diff === 'Easy') return null;
    if (diff === 'Medium') {
        const a = ri(rng, 10, 90), b = ri(rng, 10, 90), s = a * a + b * b;
        if (isSquare(s)) return null;
        const c = Math.sqrt(s), ans = round(c, 1);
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

// ── Registry ─────────────────────────────────────────────────────────────────

const ANGLES = { fn: angles, exclusive: false };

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
        'area-perimeter': { fn: areaPerimeter, exclusive: false },
    },
    'Properties of Geometrical Figures': {
        'classify-shapes': { fn: classifyShapes, exclusive: true },
        'angles': ANGLES,
    },
    'Geometry': {
        'angles': ANGLES,
    },
    'Length': {
        'perimeter': { fn: perimeterExtra, exclusive: false },
    },
    "Pythagoras' Theorem": {
        'hypotenuse': { fn: hypotenuseExtra, exclusive: false },
    },
};
