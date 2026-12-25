// generators/exam/percentPictures.js — percentages read from a drawing, and percentages inside other topics
// (Percentages, Stage 4, MA4-FRC-C-01). Extra variants of the percentage skills:
//   fdp-convert-order — hundred squares, number lines, sectors and shaded bars
//   find-pct          — bar models, graphs, areas and test marks
//   increase-decrease — sale prices, enlarged rectangles, columns that grow, two discounts in a row
//   reverse-change    — change between two columns, the whole from a part, areas, getting back to the start

import { ri, rc, rcFresh, gcd, pickName, shuffled } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { groupThin as grp } from '../shared/number.js';
import { degrees, dollars, mixed, number, percent, word } from '../shared/answers.js';
import { holed, straight } from '../shared/compoundShapes.js';
import { columnData, columnGraph, sector, survey } from '../shared/graphs.js';

const attempt = firstOf(400);
const F = (n, d) => `\\frac{${n}}{${d}}`;
const sum = (list) => list.reduce((t, v) => t + v, 0);
const lowest = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };
const whole = Number.isInteger;
const tidy = (v) => Number(v.toFixed(6));
const only = (...show) => (j) => show.find(([k]) => k === j)?.[1] || '';

const grid = (shaded) => ({ type: 'fraction', kind: 'grid', essential: true, shaded });
const bar = (parts, shaded) => ({ type: 'fraction', kind: 'bar', essential: true, parts, shaded });
const strips = (...rows) => ({ type: 'fraction', kind: 'strips', essential: true, rows });
const tenths = (marks) => ({ type: 'number-line', essential: true, from: 0, to: 1, step: 0.1, labelEvery: 5, marks });
const rectangle = (W, H, u, names) => straight('R', { W, H }, u, [0, 1], names);
// Two or more columns over time, with every value on a gridline. A tall graph labels every second line.
const columns = (yTitle, unit, points) => {
    const lines = Math.max(...points.map(p => p.v)) / unit + 1, half = lines > 8, step = half ? 2 * unit : unit;
    return { type: 'data-graph', kind: 'column', essential: true, step, top: step * Math.ceil(lines * unit / step), ...(half ? { minor: true } : {}), yTitle, points };
};

// ── Convert and order ────────────────────────────────────────────────────────
const FORMS = [
    (p) => { const [n, d] = lowest(p, 100); return F(n, d); },
    (p) => String(p / 100),
    (p) => `${p}\\%`,
];
const convert = {
    Easy: [
        function squareAsDecimal(rng) {
            const p = ri(rng, 3, 97), dec = rng() < 0.5, [n, d] = lowest(p, 100);
            if (!dec && d > 25) return null;
            return {
                clue: dec
                    ? rc(rng, ['Write the shaded part of this hundred square as a decimal.', 'The large square is one whole. What decimal does the shaded part show?'])
                    : rc(rng, ['Write the shaded part of this hundred square as a fraction in {{constraint:simplest form}}.', 'What fraction of this hundred square is shaded? Give your answer in {{constraint:simplest form}}.']),
                ...(dec ? number(p / 100) : mixed(p, 100)), worked: `$${p}$ of the $100$ squares are shaded: $${F(p, 100)} = ${dec ? p / 100 : F(n, d)}$`, diagram: grid(p),
            };
        },
        function lineAsPercent(rng) {
            const t = ri(rng, 1, 9);
            if (t === 5) return null;
            return {
                clue: rc(rng, ['Write the number marked A on this number line as a percentage.', 'The point A is on a number line marked in tenths. What percentage is it?']),
                ...percent(10 * t), worked: `A is at $${t / 10}$, and $${t / 10} \\times 100\\% = ${10 * t}\\%$.`, diagram: tenths([{ v: t / 10, s: 'A' }]),
            };
        },
        function barAsPercent(rng) {
            const d = rc(rng, [4, 5, 10, 20]), n = ri(rng, 1, d - 1), white = rng() < 0.35, top = white ? d - n : n;
            return {
                clue: white
                    ? rc(rng, ['What percentage of this bar is {{concept:not}} shaded?'])
                    : rc(rng, ['Write the shaded part of this bar as a percentage.', 'The bar is cut into equal parts. What percentage of it is shaded?']),
                ...percent(top * 100 / d), worked: `$${F(top, d)}$ of the bar is ${white ? 'not shaded' : 'shaded'}: $${F(top, d)} \\times 100\\% = ${top * 100 / d}\\%$`, diagram: bar(d, n),
            };
        },
    ],
    Medium: [
        function whichIsAtA(rng) {
            const t = rc(rng, [2, 3, 4, 6, 7, 8]), order = shuffled(rng, [0, 1, 2]), others = shuffled(rng, [t - 1, t + 1, t < 5 ? t + 3 : t - 3, 5]).filter(v => v !== t).slice(0, 2);
            if (new Set(others).size < 2) return null;
            const vals = [t, ...others], list = shuffled(rng, vals.map((v, i) => ({ v, s: `$${FORMS[order[i]](10 * v)}$` })));
            const right = list.find(x => x.v === t).s;
            return {
                clue: rc(rng, [
                    `Which of these numbers is at the point A: ${list[0].s}, ${list[1].s} or ${list[2].s}?`,
                    `The point A shows one of the numbers ${list[0].s}, ${list[1].s} and ${list[2].s}. Which one?`,
                ]),
                ...word(right), worked: `A is at $${t / 10}$. As decimals the numbers are ${list.map(x => `$${x.v / 10}$`).join(', ')}, so A is ${right}.`, diagram: tenths([{ v: t / 10, s: 'A' }]),
            };
        },
        function sectorAsPercent(rng) {
            const S = survey(rng), back = rng() < 0.4;
            if (!S) return null;
            const { names, pc, i } = S, angle = pc[i] * 3.6;
            return {
                clue: back
                    ? rc(rng, [`The ${names[i]} sector is $${pc[i]}\\%$ of the circle. Find its angle.`, `In this sector graph, $${pc[i]}\\%$ of the ${S.who} chose ${names[i]}. What is the angle of that sector?`])
                    : rc(rng, [`What percentage of the circle is the ${names[i]} sector?`, `The angle of one sector is shown. Write the ${names[i]} sector as a percentage of the whole circle.`]),
                ...(back ? degrees(angle) : percent(pc[i])),
                worked: back ? `$${F(pc[i], 100)} \\times 360 = ${angle}$°` : `$${F(angle, 360)} \\times 100\\% = ${pc[i]}\\%$`, diagram: sector(S, only([i, back ? '?' : `${angle}°`])),
            };
        },
        function threeBars(rng) {
            const rows = shuffled(rng, [4, 5, 8, 10]).slice(0, 3).map(d => ({ d, n: ri(rng, 1, d - 1) })), v = rows.map(r => r.n * 100 / r.d), most = rng() < 0.5, want = most ? Math.max(...v) : Math.min(...v);
            if (new Set(v).size < 3) return null;
            const name = 'ABC'[v.indexOf(want)];
            return {
                clue: rc(rng, [
                    `The bars are the same length. Write the ${most ? 'greatest' : 'smallest'} shaded amount as a percentage.`,
                    `Which bar has the ${most ? 'greatest' : 'smallest'} part shaded? Write that part as a percentage.`,
                ]),
                ...percent(want), answerDisplay: `${name}, $${want}\\%$`, answer: `${name}, ${want}%`,
                worked: rows.map((r, k) => `${'ABC'[k]}: $${F(r.n, r.d)} = ${v[k]}\\%$`).join('. ') + `. The ${most ? 'greatest' : 'smallest'} is ${name}.`,
                diagram: strips(...rows.map((r, k) => ({ parts: r.d, shaded: r.n, s: 'ABC'[k] }))),
            };
        },
    ],
    Hard: [
        function bestResult(rng) {
            const [a, b] = shuffled(rng, [20, 25, 40, 50]), x = ri(rng, Math.ceil(a * 0.55), a - 1), y = ri(rng, Math.ceil(b * 0.55), b - 1), p = ri(rng, 55, 96), v = [x * 100 / a, y * 100 / b, p];
            if (new Set(v).size < 3 || !v.every(whole) || Math.max(...v) - Math.min(...v) > 25) return null;
            const names = shuffled(rng, ['Maths', 'Science', 'English', 'History', 'Music']).slice(0, 3), who = pickName(rng), top = Math.max(...v), low = Math.min(...v);
            return {
                clue: `${who} scored $${F(x, a)}$ in ${names[0]}, $${F(y, b)}$ in ${names[1]} and $${p}\\%$ in ${names[2]}. ${rc(rng, [
                    'Find the difference between the best and the lowest result, in percentage points.', 'How many percentage points higher was the best result than the lowest one?',
                ])}`,
                ...number(top - low, ' percentage points'), unit: 'percentage points', worked: `${names[0]}: $${v[0]}\\%$. ${names[1]}: $${v[1]}\\%$. ${names[2]}: $${p}\\%$. $${top} - ${low} = ${top - low}$`,
            };
        },
        function halfwayBetween(rng) {
            const [p, q] = [ri(rng, 2, 18) * 5, ri(rng, 10, 95)], [f, g] = shuffled(rng, [0, 1, 2]);
            if (Math.abs(p - q) < 6 || (p + q) % 2 || (g === 0 && q % 4 && q % 5)) return null;
            const mid = (p + q) / 2, dec = rng() < 0.5;
            return {
                clue: rc(rng, [
                    `Find the number halfway between $${FORMS[f](p)}$ and $${FORMS[g](q)}$. Give your answer as a ${dec ? 'decimal' : 'percentage'}.`,
                    `What ${dec ? 'decimal' : 'percentage'} is exactly halfway between $${FORMS[f](p)}$ and $${FORMS[g](q)}$?`,
                ]),
                ...(dec ? number(mid / 100) : percent(mid)), worked: `As percentages they are $${p}\\%$ and $${q}\\%$. Halfway: $(${p} + ${q}) \\div 2 = ${mid}\\%$${dec ? ` $= ${mid / 100}$` : ''}`,
            };
        },
        function missingPart(rng) {
            const [a, b] = [rc(rng, [[1, 4], [2, 5], [3, 10], [1, 5], [7, 20], [3, 20], [9, 20], [6, 25], [8, 25]]), 5 * ri(rng, 3, 9)], pa = a[0] * 100 / a[1], c = 100 - pa - b, form = rc(rng, ['a decimal', 'a percentage']);
            if (c < 12 || c > 60) return null;
            const names = shuffled(rng, ['Food', 'Bills', 'Travel', 'Savings', 'Rent']).slice(0, 3);
            return {
                clue: rc(rng, [
                    `The bar shows how a family spends its money. Write the ${names[2]} part as ${form}.`,
                    `Each part of the bar shows its share of the whole. Find the share for ${names[2]}, as ${form}.`,
                ]),
                ...(form === 'a decimal' ? number(c / 100) : percent(c)), worked: `$${F(...a)} = ${pa}\\%$ and $${b / 100} = ${b}\\%$, so the rest is $100 - ${pa} - ${b} = ${c}\\%$${form === 'a decimal' ? ` $= ${c / 100}$` : ''}`,
                diagram: { type: 'divided-bar', essential: true, parts: [{ name: names[0], share: pa, s: `${a[0]}/${a[1]}` }, { name: names[1], share: b, s: String(b / 100) }, { name: names[2], share: c, s: '?' }] },
            };
        },
    ],
};

// ── Find a percentage ────────────────────────────────────────────────────────
const PEOPLE = [['students', 'at a school', 200, 900], ['people', 'at a concert', 300, 2000], ['seats', 'in a theatre', 200, 900], ['trees', 'on a farm', 100, 800], ['books', 'in a library', 500, 5000]];
const findPct = {
    Easy: [
        function tenParts(rng) {
            const [things, where, lo, hi] = rc(rng, PEOPLE), k = 5 * ri(rng, 4, 100), n = ri(rng, 2, 9), N = 10 * k;
            if (N < lo || N > Math.min(hi, 1000)) return null;
            return {
                clue: rc(rng, [
                    `The whole bar stands for the $${N}$ ${things} ${where}, and each part is $10\\%$. How many ${things} does the shaded part stand for?`,
                    `Each part of the bar is $10\\%$ of the $${N}$ ${things} ${where}. Find the number in the shaded part.`,
                ]),
                ...number(n * k, ` ${things}`), unit: things, worked: `$10\\%$ of $${N}$ is $${k}$, so $${10 * n}\\%$ is $${n} \\times ${k} = ${n * k}$.`, diagram: bar(10, n),
            };
        },
        function squareStandsFor(rng) {
            const k = rc(rng, [2, 3, 4, 5, 10]), p = ri(rng, 6, 95), [things, where, lo, hi] = rc(rng, PEOPLE), white = rng() < 0.3;
            if (100 * k < lo || 100 * k > hi) return null;
            const n = white ? 100 - p : p;
            return {
                clue: rc(rng, [
                    `The hundred square stands for the $${100 * k}$ ${things} ${where}. How many ${things} does the ${white ? 'unshaded' : 'shaded'} part stand for?`,
                    `Each small square is $1\\%$ of the $${100 * k}$ ${things} ${where}. Find the number of ${things} in the ${white ? 'unshaded' : 'shaded'} part.`,
                ]),
                ...number(n * k, ` ${things}`), unit: things, worked: `$${n}\\%$ is ${white ? 'not shaded' : 'shaded'}, and $1\\%$ of $${100 * k}$ is $${k}$: $${n} \\times ${k} = ${n * k}$`, diagram: grid(p),
            };
        },
    ],
    Medium: [
        function shareOfTotal(rng) {
            const D = columnData(rng);
            if (!D) return null;
            const total = sum(D.v), v = D.v[D.i], p = v * 100 / total;
            if (!whole(p)) return null;
            return {
                clue: rc(rng, [
                    `The graph shows ${D.shows}. What percentage of the ${D.one} ${D.at(D.i)}?`,
                    `Use the graph to find the total. What percentage of all the ${D.one} ${D.at(D.i)}?`,
                ]),
                ...percent(p), worked: `Total $= ${D.v.join(' + ')} = ${total}$, so $${F(v, total)} \\times 100\\% = ${p}\\%$`, diagram: columnGraph(D),
            };
        },
        function partOfGraph(rng) {
            const S = survey(rng), N = 20 * ri(rng, 2, 25);
            if (!S) return null;
            const { names, pc, i } = S, n = N * pc[i] / 100;
            return {
                clue: rc(rng, [
                    `The sector graph shows the favourite ${S.of} of $${N}$ ${S.who}. How many chose ${names[i]}?`,
                    `$${N}$ ${S.who} were asked about their favourite ${S.of}. Use the graph to find how many chose ${names[i]}.`,
                ]),
                ...number(n, ` ${S.who}`), unit: S.who, worked: `$${pc[i]}\\% \\times ${N} = ${F(pc[i], 100)} \\times ${N} = ${n}$`, diagram: sector(S, j => `${pc[j]}%`),
            };
        },
    ],
    Hard: [
        function areaCovered(rng) {
            const [W, H] = [ri(rng, 8, 25), ri(rng, 5, 20)], [w, h] = [ri(rng, 3, W - 2), ri(rng, 3, H - 2)], all = W * H, inside = rng() < 0.4, top = inside ? w * h : all - w * h, p = top * 100 / all;
            if (W <= H || w <= h || !whole(p) || w < W * 0.4 || h < H * 0.4) return null;
            const [inner, outer] = rc(rng, [['pond', 'lawn'], ['pool', 'paving'], ['garden bed', 'grass']]);
            return {
                clue: rc(rng, [
                    `The plan shows a rectangular ${inner} inside a rectangular yard. The rest of the yard is ${outer}. What percentage of the yard is ${inside ? `the ${inner}` : outer}?`,
                    `The inner rectangle is a ${inner} and everything around it is ${outer}. Find the percentage of the whole area that is ${inside ? `the ${inner}` : outer}.`,
                ]),
                ...percent(p), worked: `Whole: $${W} \\times ${H} = ${all}$ m². Inside: $${w} \\times ${h} = ${w * h}$ m².${inside ? '' : ` ${outer[0].toUpperCase() + outer.slice(1)}: $${all} - ${w * h} = ${top}$ m².`} $${F(top, all)} \\times 100\\% = ${p}\\%$`,
                diagram: holed({ W, H, w, h }, 'm'),
            };
        },
        function twoTests(rng) {
            const [a, b] = shuffled(rng, [15, 20, 25, 30, 35, 40, 45, 50, 60]), x = ri(rng, Math.ceil(a * 0.5), a), y = ri(rng, Math.ceil(b * 0.5), b), p = (x + y) * 100 / (a + b), who = pickName(rng);
            if (!whole(p) || a === b || x * b === y * a) return null;
            return {
                clue: rc(rng, [
                    `${who} scored $${x}$ out of $${a}$ on one test and $${y}$ out of $${b}$ on the next. What percentage of all the marks did ${who} get?`,
                    `On two tests ${who} got $${x}$ out of $${a}$ and $${y}$ out of $${b}$. Find ${who}'s total mark as a percentage.`,
                ]),
                ...percent(p), worked: `Marks: $${x} + ${y} = ${x + y}$. Out of: $${a} + ${b} = ${a + b}$. $${F(x + y, a + b)} \\times 100\\% = ${p}\\%$`,
            };
        },
        function percentOfRest(rng) {
            const a = 5 * ri(rng, 4, 14), b = 5 * ri(rng, 2, 16), N = 20 * ri(rng, 5, 40), rest = N * (100 - a) / 100, n = rest * b / 100;
            if (!whole(rest) || !whole(n) || a === b) return null;
            const [who, first, second] = rcFresh(rng, [
                ['students at a school', 'catch a bus', 'walk'], ['people at a concert', 'are adults', 'are teenagers'], ['books in a library', 'are fiction', 'are about history'], ['trees on a farm', 'are apple trees', 'are pear trees'],
            ], 'rest-of-group');
            const things = who.split(' ')[0];
            return {
                clue: rc(rng, [
                    `$${a}\\%$ of the $${N}$ ${who} ${first}, and $${b}\\%$ of the others ${second}. How many ${second}?`,
                    `There are $${N}$ ${who}. $${a}\\%$ of them ${first}. Of the rest, $${b}\\%$ ${second}. How many ${things} is that?`,
                ]),
                ...number(n, ` ${things}`), unit: things, worked: `The others: $${100 - a}\\% \\times ${N} = ${rest}$. $${b}\\% \\times ${rest} = ${n}$`,
            };
        },
        function otherSector(rng) {
            const S = survey(rng, { k: 4 }), k = ri(rng, 1, 5);
            if (!S) return null;
            const { names, pc, i } = S, j = (i + 1) % 4, g = gcd(gcd(pc[i], pc[j]), 100), n = pc[i] / g * k, N = 100 / g * k, m = pc[j] / g * k, all = rng() < 0.4;
            if (N < 20 || N > 400) return null;
            return {
                clue: all
                    ? rc(rng, [`The sector graph shows favourite ${S.of}. $${n}$ ${S.who} chose ${names[i]}. How many ${S.who} were asked altogether?`])
                    : rc(rng, [`The sector graph shows favourite ${S.of}. $${n}$ ${S.who} chose ${names[i]}. How many chose ${names[j]}?`, `$${n}$ ${S.who} are in the ${names[i]} sector of this graph. Find the number in the ${names[j]} sector.`]),
                ...number(all ? N : m, ` ${S.who}`), unit: S.who, worked: `$${pc[i]}\\%$ is $${n}$, so $100\\%$ is $${n} \\div ${pc[i] / 100} = ${N}$.${all ? '' : ` $${pc[j]}\\% \\times ${N} = ${m}$`}`, diagram: sector(S, t => `${pc[t]}%`),
            };
        },
    ],
};

// ── Increase and decrease ────────────────────────────────────────────────────
const GOODS = [['jacket', 60, 200], ['pair of shoes', 60, 200], ['backpack', 30, 100], ['bike', 200, 900], ['phone', 300, 1200], ['tent', 100, 400], ['jumper', 30, 90], ['game', 30, 90]];
const goods = (rng, price) => { const fit = GOODS.filter(([, lo, hi]) => price >= lo && price <= hi); return fit.length ? rc(rng, fit)[0] : null; };
const change = {
    Easy: [
        function salePriceBar(rng) {
            const n = ri(rng, 1, 5), k = ri(rng, 3, 40), P = 10 * k, item = goods(rng, P);
            if (!item) return null;
            return {
                clue: rc(rng, [
                    `The whole bar is the $\\$${P}$ price of a ${item}. The shaded part is the discount. Find the sale price.`,
                    `A ${item} costs $\\$${P}$. Each part of the bar is $10\\%$ of the price, and the shaded part is taken off. What is the sale price?`,
                ]),
                ...dollars(P - n * k), worked: `The discount is $${10 * n}\\%$ of $${P} = ${n * k}$, so $${P} - ${n * k} = ${P - n * k}$.`, diagram: bar(10, n),
            };
        },
    ],
    Medium: [
        function columnGrows(rng) {
            const D = columnData(rng), p = rc(rng, [5, 10, 15, 20, 25, 30, 40, 50]), up = rng() < 0.6;
            if (!D) return null;
            const v = D.v[D.i], ans = tidy(v * (100 + (up ? p : -p)) / 100);
            if (!whole(ans) || v < 10) return null;
            return {
                clue: rc(rng, [
                    `The graph shows ${D.shows}. Next time, the number ${D.verb ? `${D.verb} ` : ''}${D.at(D.i)} is expected to ${up ? 'rise' : 'fall'} by $${p}\\%$. Find the expected number.`,
                    `Read the number of ${D.items} ${D.verb ? `${D.verb} ` : ''}${D.at(D.i)} from the graph. What is it after ${up ? 'an increase' : 'a decrease'} of $${p}\\%$?`,
                ]),
                ...number(ans), worked: `The graph shows $${v}$. $${v} \\times ${(100 + (up ? p : -p)) / 100} = ${ans}$`, diagram: columnGraph(D),
            };
        },
        function sideGrows(rng) {
            const [L, W] = [ri(rng, 4, 30), ri(rng, 3, 24)], p = rc(rng, [10, 20, 25, 30, 40, 50]), up = rng() < 0.7, m = (100 + (up ? p : -p)) / 100, [l, w] = [tidy(L * m), tidy(W * m)], long = rng() < 0.5;
            if (L <= W || L > 2.5 * W || !whole(l) || !whole(w)) return null;
            return {
                clue: rc(rng, [
                    `Each side of this photo is ${up ? 'increased' : 'reduced'} by $${p}\\%$. Find the new ${long ? 'length' : 'width'}.`,
                    `This photo is ${up ? 'enlarged' : 'made smaller'} so that every side is $${p}\\%$ ${up ? 'longer' : 'shorter'}. What is its new ${long ? 'length' : 'width'}?`,
                ]),
                ...number(long ? l : w, ' cm'), worked: `The ${long ? 'length' : 'width'} is $${long ? L : W}$ cm: $${long ? L : W} \\times ${m} = ${long ? l : w}$ cm`, diagram: rectangle(L, W, 'cm'),
            };
        },
    ],
    Hard: [
        function areaAfter(rng) {
            const [L, W] = [ri(rng, 4, 30), ri(rng, 4, 24)], [p, q] = [rc(rng, [10, 20, 25, 30, 40, 50]), rc(rng, [10, 20, 25, 30, 40, 50])], wide = rng() < 0.5;
            const l = tidy(L * (100 + p) / 100), w = tidy(W * (100 + (wide ? q : -q)) / 100), A = tidy(l * w);
            if (L <= W || L > 2.5 * W || !whole(l) || !whole(w) || (p === q && wide)) return null;
            const place = rc(rng, ['garden', 'car park', 'playground', 'paddock']);
            return {
                clue: rc(rng, [
                    `The length of this ${place} is increased by $${p}\\%$ and its width is ${wide ? 'increased' : 'decreased'} by $${q}\\%$. Find the new area.`,
                    `This ${place} is changed so that it is $${p}\\%$ longer and $${q}\\%$ ${wide ? 'wider' : 'narrower'}. What is its area now?`,
                ]),
                ...number(A, ' m²'), worked: `Length: $${L} \\times ${(100 + p) / 100} = ${l}$ m. Width: $${W} \\times ${(100 + (wide ? q : -q)) / 100} = ${w}$ m. Area: $${l} \\times ${w} = ${grp(A)}$ m²`,
                diagram: rectangle(L, W, 'm'),
            };
        },
        function singleDiscount(rng) {
            const [a, b] = [rc(rng, [10, 20, 25, 30, 40, 50]), rc(rng, [10, 20, 25, 30, 50])], left = (100 - a) * (100 - b) / 100;
            if (!whole(left)) return null;
            return {
                clue: rc(rng, [
                    `A shop takes $${a}\\%$ off a price, then a further $${b}\\%$ off the sale price. What single percentage discount is this the same as?`,
                    `Jo says that $${a}\\%$ off followed by $${b}\\%$ off is the same as $${a + b}\\%$ off. Find the correct total discount.`,
                ]),
                ...percent(100 - left), worked: `On $\\$100$: $100 \\times ${(100 - a) / 100} = ${100 - a}$, then $${100 - a} \\times ${(100 - b) / 100} = ${left}$. The discount is $100 - ${left} = ${100 - left}\\%$`,
            };
        },
        function betterOffer(rng) {
            const P = 20 * ri(rng, 3, 45), p = rc(rng, [15, 20, 25, 30, 35, 40]), cut = 5 * ri(rng, 2, 60), off = P * p / 100, item = goods(rng, P);
            if (!item || !whole(off) || off === cut || cut < P * 0.1 || cut > P * 0.45) return null;
            const less = P - Math.max(off, cut);
            return {
                clue: rc(rng, [
                    `A ${item} costs $\\$${P}$. One shop takes $${p}\\%$ off and another takes $\\$${cut}$ off. What is the lower sale price?`,
                    `Two shops sell the same $\\$${P}$ ${item}. One offers $${p}\\%$ off and the other offers $\\$${cut}$ off. Find the cheaper price.`,
                ]),
                ...dollars(less), worked: `$${p}\\%$ off: $${P} - ${off} = ${P - off}$. $\\$${cut}$ off: $${P} - ${cut} = ${P - cut}$. The lower price is $\\$${less}$.`,
            };
        },
    ],
};

// ── Percentage change and working backwards ──────────────────────────────────
const GROWTH = [['Members', 'the number of members of a club', [5, 10, 20]], ['Trees', 'the number of trees in a park', [10, 20, 50]], ['Visitors', 'the number of visitors to a lookout', [10, 20, 50]], ['Bikes sold', 'the number of bikes sold by a shop', [5, 10, 20]]];
const years = (rng, k) => { const y = ri(rng, 2016, 2024 - k); return Array.from({ length: k }, (_, i) => String(y + i)); };
const reverse = {
    Easy: [
        function twoColumns(rng) {
            const [y, shows, steps] = rc(rng, GROWTH), step = rc(rng, steps), a = step * ri(rng, 2, 10), p = rc(rng, [10, 20, 25, 40, 50, 100]), up = p === 100 || rng() < 0.6, b = tidy(a * (100 + (up ? p : -p)) / 100);
            if (b % step || Math.max(a, b) / step > 10) return null;
            const at = years(rng, 2);
            return {
                clue: rc(rng, [
                    `The graph shows ${shows} in two years. Find the percentage ${up ? 'increase' : 'decrease'}.`,
                    `Read the two columns, then work out the percentage ${up ? 'increase' : 'decrease'} from ${at[0]} to ${at[1]}.`,
                ]),
                ...percent(p), worked: `The change is $${Math.max(a, b)} - ${Math.min(a, b)} = ${Math.abs(b - a)}$, and $${F(Math.abs(b - a), a)} \\times 100\\% = ${p}\\%$`,
                diagram: columns(y, step, [{ x: at[0], v: a }, { x: at[1], v: b }]),
            };
        },
        function wholeOfTen(rng) {
            const [things, where, lo, hi] = rc(rng, PEOPLE), n = ri(rng, 2, 9), k = 5 * ri(rng, 4, 60);
            if (10 * k < lo || 10 * k > Math.min(hi, 1000)) return null;
            return {
                clue: rc(rng, [
                    `The shaded part of the bar stands for $${n * k}$ ${things}, and the whole bar stands for all the ${things} ${where}. How many are there altogether?`,
                    `$${n * k}$ of the ${things} ${where} are in the shaded part of this bar. Find the number of ${things} in the whole bar.`,
                ]),
                ...number(10 * k, ` ${things}`), unit: things, worked: `$${10 * n}\\%$ is $${n * k}$, so $10\\%$ is $${n * k} \\div ${n} = ${k}$ and $100\\%$ is $${10 * k}$.`, diagram: bar(10, n),
            };
        },
    ],
    Medium: [
        function columnsChange(rng) {
            const [y, shows, steps] = rc(rng, GROWTH), step = rc(rng, steps), v = Array.from({ length: 4 }, () => step * ri(rng, 2, 10)), at = years(rng, 4), i = ri(rng, 0, 2), [a, b] = [v[i], v[i + 1]], p = Math.abs(b - a) * 100 / a;
            if (a === b || !whole(p) || p > 150) return null;
            return {
                clue: rc(rng, [
                    `The graph shows ${shows}. Find the percentage ${b > a ? 'increase' : 'decrease'} from ${at[i]} to ${at[i + 1]}.`,
                    `Use the graph to work out the percentage ${b > a ? 'increase' : 'decrease'} between ${at[i]} and ${at[i + 1]}.`,
                ]),
                ...percent(p), worked: `$${a}$ changes to $${b}$: $${F(Math.abs(b - a), a)} \\times 100\\% = ${p}\\%$`, diagram: columns(y, step, v.map((x, k) => ({ x: at[k], v: x }))),
            };
        },
        function wholeFromSector(rng) {
            const S = survey(rng), k = ri(rng, 1, 12);
            if (!S) return null;
            const { names, pc, i } = S, n = pc[i] / 5 * k, N = 20 * k;
            if (N < 20) return null;
            return {
                clue: rc(rng, [
                    `$${n}$ ${S.who} chose ${names[i]}, as shown on the graph. Find the total number of ${S.who}.`,
                    `One sector is labelled. It stands for $${n}$ ${S.who}. How many ${S.who} does the whole graph stand for?`,
                ]),
                ...number(N, ` ${S.who}`), unit: S.who, worked: `$${pc[i]}\\%$ is $${n}$, so $100\\%$ is $${n} \\div ${pc[i] / 100} = ${N}$.`, diagram: sector(S, only([i, `${pc[i]}%`])),
            };
        },
    ],
    Hard: [
        function areaChange(rng) {
            const [L, W] = [ri(rng, 5, 30), ri(rng, 4, 24)], p = rc(rng, [10, 20, 25, 30, 40, 50]), up = rng() < 0.7, m = (100 + (up ? p : -p)) / 100, both = tidy(Math.abs(m * m - 1) * 100), l = tidy(L * m), w = tidy(W * m);
            if (L <= W || L > 2.5 * W || !whole(l) || !whole(w)) return null;
            return {
                clue: rc(rng, [
                    `Both the length and the width of this rectangle are ${up ? 'increased' : 'reduced'} by $${p}\\%$. By what percentage does its area ${up ? 'increase' : 'decrease'}?`,
                    `This photo is ${up ? 'enlarged' : 'made smaller'} so that every side is $${p}\\%$ ${up ? 'longer' : 'shorter'}. Find the percentage ${up ? 'increase' : 'decrease'} in its area.`,
                ]),
                ...percent(both), worked: `Old area: $${L} \\times ${W} = ${L * W}$ cm². New area: $${l} \\times ${w} = ${tidy(l * w)}$ cm². $${F(tidy(Math.abs(l * w - L * W)), L * W)} \\times 100\\% = ${both}\\%$`,
                diagram: rectangle(L, W, 'cm'),
            };
        },
        function areaBefore(rng) {
            const [L, W] = [ri(rng, 6, 30), ri(rng, 4, 24)], p = rc(rng, [10, 20, 25, 50, 60]), w0 = tidy(W / (100 + p) * 100);
            if (L <= W || L > 3 * W || !whole(w0)) return null;
            const place = rc(rng, ['deck', 'garden', 'car park', 'patio']);
            return {
                clue: rc(rng, [
                    `This ${place} was made $${p}\\%$ wider, and the length stayed the same. The plan shows its new size. Find its area before the change.`,
                    `The plan shows a ${place} after its width was increased by $${p}\\%$. What was the area of the ${place} before that?`,
                ]),
                ...number(L * w0, ' m²'), worked: `Old width: $${W} \\div ${(100 + p) / 100} = ${w0}$ m. Old area: $${L} \\times ${w0} = ${L * w0}$ m²`, diagram: rectangle(L, W, 'm'),
            };
        },
        function backToStart(rng) {
            // [first change %, the change that undoes it %, whether the price goes up first]
            const [p, q, up] = rc(rng, [[25, 20, true], [60, 37.5, true], [100, 50, true], [150, 60, true], [20, 25, false], [50, 100, false], [60, 150, false]]);
            const P = 20 * ri(rng, 2, 30), m = (100 + (up ? p : -p)) / 100, now = tidy(P * m), gap = Math.abs(now - P);
            if (!whole(now)) return null;
            return {
                clue: rc(rng, [
                    `A price of $\\$${P}$ goes ${up ? 'up' : 'down'} by $${p}\\%$. By what percentage must the new price ${up ? 'fall' : 'rise'} to get back to $\\$${P}$?`,
                    `The price of a flight ${up ? 'rises' : 'falls'} by $${p}\\%$ from $\\$${P}$. What percentage ${up ? 'decrease' : 'increase'} would return it to $\\$${P}$?`,
                ]),
                ...percent(q), worked: `New price: $${P} \\times ${m} = ${now}$. The ${up ? 'fall' : 'rise'} is $${gap}$, and $${F(gap, now)} \\times 100\\% = ${q}\\%$`,
            };
        },
        function steepestYear(rng) {
            const [y, shows, steps] = rc(rng, GROWTH), step = rc(rng, steps), at = years(rng, 4), v = [step * ri(rng, 2, 5)];
            for (let i = 1; i < 4; i++) v.push(v[i - 1] + step * ri(rng, 1, 4));
            const p = v.slice(1).map((x, i) => (x - v[i]) * 100 / v[i]), best = Math.max(...p), k = p.indexOf(best), rises = v.slice(1).map((x, i) => x - v[i]);
            if (!p.every(whole) || p.filter(x => x === best).length > 1 || v[3] / step > 12 || rises[k] === Math.max(...rises) && rises.filter(r => r === rises[k]).length === 1 && rng() < 0.7) return null;
            return {
                clue: rc(rng, [
                    `The graph shows ${shows}. Work out the percentage increase from each year to the next. What is the greatest one?`,
                    `Find the greatest percentage increase from one year to the next on this graph of ${shows}.`,
                ]),
                ...percent(best), worked: `${p.map((x, i) => `${at[i]} to ${at[i + 1]}: $${F(rises[i], v[i])} = ${x}\\%$`).join('. ')}. The greatest is $${best}\\%$.`, diagram: columns(y, step, v.map((x, i) => ({ x: at[i], v: x }))),
            };
        },
    ],
};

// The kind of question is chosen first and then gets every try, so one whose numbers rarely work out isn't crowded out.
const from = (skill) => ({
    exclusive: false,
    fn: (rng, diff) => {
        if (!skill[diff]) return null;
        const make = rc(rng, skill[diff]), q = attempt(() => make(rng));
        return q && { ...q, exact: true };
    },
});

export const EXAM_OPS = {
    'Percentages': {
        'fdp-convert-order': from(convert),
        'find-pct': from(findPct),
        'increase-decrease': from(change),
        'reverse-change': from(reverse),
    },
};
