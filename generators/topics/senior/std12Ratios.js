// generators/topics/senior/std12Ratios.js — Year 12 Standard, Ratios and rates (MST-12-S1-05 and
// MST-12-S2-05), first half: ratios, then scale drawings, building plans and, for Standard 2, rainfall
// on land measured by an offset survey and the trapezoidal rule.
//   Easy   — simplify, one share, one length from a scale, read a plan
//   Medium — a whole from one share, floor area, a cost
//   Hard   — several steps: change a mixture, paint or tile a room, the rain a block catches

import { mcq, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, eq, merged, n, onEdge, say, step, thin } from '../../shared/senior.js';
import { is } from '../../shared/measures.js';
import { gcd } from '../../shared/lineTex.js';

const low = (...v) => { const g = v.reduce(gcd); return v.map(x => x / g); };
const isLow = (...v) => v.reduce(gcd) === 1;
const rat = (...v) => v.join(' : ');
const ratioAnswer = (...v) => ({ answer: v.join(':'), answerDisplay: `$${rat(...v)}$` });

// ── Ratios and dividing a quantity ──────────────────────────────────────────────
// Things mixed or shared: [what, first part, second part, unit, common ratios, size of one part]
const MIXES = [
    { is: 'Cordial', a: 'syrup', b: 'water', unit: 'mL', r: [[1, 4], [1, 5], [1, 6], [2, 7]], part: [40, 200, 10] },
    { is: 'Mortar', a: 'cement', b: 'sand', unit: 'kg', r: [[1, 3], [1, 4], [2, 5], [2, 7]], part: [5, 30, 1] },
    { is: 'A paint mix', a: 'blue', b: 'white', unit: 'mL', r: [[1, 3], [2, 3], [2, 5], [3, 7]], part: [50, 300, 10] },
    { is: 'Two-stroke fuel', a: 'oil', b: 'petrol', unit: 'mL', r: [[1, 25], [1, 40], [1, 50]], part: [20, 120, 10] },
    { is: 'A potting mix', a: 'sand', b: 'compost', unit: 'L', r: [[2, 3], [1, 4], [3, 5], [2, 7]], part: [2, 12, 1] },
    { is: 'A trail mix', a: 'nuts', b: 'dried fruit', unit: 'g', r: [[3, 2], [5, 3], [4, 3], [3, 5]], part: [20, 90, 5] },
];
const mix = (rng, key) => { const m = rcFresh(rng, MIXES, `s12 mix ${key}`), [p, q] = rc(rng, m.r); return { ...m, p, q, u: step(rng, ...m.part) }; };
const SHARED = ['A prize', 'The profit of a market stall', 'A gift of money', 'The cost of a holiday house', 'The money from a school fete'];
const PAIRS = [['Mia', 'Liam'], ['Priya', 'Jack'], ['Zara', 'Ethan'], ['Kai', 'Sofia'], ['Omar', 'Lucy'], ['Wei', 'Isla'], ['Maya', 'Leo'], ['Tom', 'Hana']];
const bar = (parts, more = {}) => ({ type: 'divided-bar', essential: true, parts, ...more });
const RATIO = {
    Easy: [
        function simplify(rng) {
            const a = ri(rng, 1, 9), b = ri(rng, 2, 11), g = ri(rng, 2, 12);
            return isLow(a, b) && a !== b ? { clue: `Simplify the ratio $${rat(a * g, b * g)}$.`, ...ratioAnswer(a, b), worked: `Divide both parts by $${g}$: $${rat(a, b)}$` } : null;
        },
        function sameUnits(rng) {
            const [big, small, k] = rc(rng, [['m', 'cm', 100], ['kg', 'g', 1000], ['L', 'mL', 1000], ['h', 'min', 60]]), v = ri(rng, 1, 4), s = { m: 10, kg: 50, L: 50, h: 5 }[big] * ri(rng, 2, 15), [p, q] = low(v * k, s);
            return p + q < 80 && s < v * k ? { clue: `Write $${v}$ ${big} to $${s}$ ${small} as a ratio in simplest form.`, ...ratioAnswer(p, q), worked: `$${v}$ ${big} is $${thin(v * k)}$ ${small}. $${rat(thin(v * k), s)}$ simplifies to $${rat(p, q)}$` } : null;
        },
        function missing(rng) {
            const m = mix(rng, 'miss');
            return { clue: `${m.is} uses ${m.a} and ${m.b} in the ratio $${rat(m.p, m.q)}$. How much ${m.b} goes with ${n(m.p * m.u)} ${m.unit} of ${m.a}?`, ...amount(m.q * m.u, ` ${m.unit}`), worked: `One part is $${m.p * m.u} \\div ${m.p} = ${m.u}$ ${m.unit}. $${m.q} \\times ${m.u} = ${m.q * m.u}$` };
        },
        function fractionOf(rng) {
            const m = mix(rng, 'frac');
            return { clue: `${m.is} uses ${m.a} and ${m.b} in the ratio $${rat(m.p, m.q)}$. What fraction of it is ${m.a}?`, answer: `${m.p}/${m.p + m.q}`, answerDisplay: `$\\frac{${m.p}}{${m.p + m.q}}$`, worked: `There are $${m.p} + ${m.q} = ${m.p + m.q}$ parts, and $${m.p}$ of them ${m.p === 1 ? 'is' : 'are'} ${m.a}` };
        },
        function fromBar(rng) {
            const [x, y] = rcFresh(rng, [['Bus', 'Car'], ['Cats', 'Dogs'], ['Juice', 'Milk'], ['Sand', 'Soil'], ['Netball', 'Soccer']], 's12 bar'), a = ri(rng, 1, 6), b = ri(rng, 2, 7), g = rc(rng, [5, 10, 15, 20]);
            return isLow(a, b) && a !== b && a / b > 0.34 && b / a > 0.34 ? { clue: `The bar shows two groups. Write the ratio of ${x.toLowerCase()} to ${y.toLowerCase()} in simplest form.`, ...ratioAnswer(a, b), worked: `$${rat(a * g, b * g)}$. Divide both parts by $${g}$: $${rat(a, b)}$`, diagram: bar([{ name: x, share: a * g, s: String(a * g) }, { name: y, share: b * g, s: String(b * g) }]) } : null;
        },
        function shareSmall(rng) {
            const [A, B] = rcFresh(rng, PAIRS, 's12 pairs'), [p, q] = rc(rng, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [3, 2], [5, 3], [2, 5]]), u = 5 * ri(rng, 2, 12);
            return { clue: `${A} and ${B} share ${cash((p + q) * u)} in the ratio $${rat(p, q)}$. How much does ${A} get?`, ...cashAnswer(p * u), worked: `There are $${p + q}$ parts. $${(p + q) * u} \\div ${p + q} = ${u}$, and $${p} \\times ${u} = ${p * u}$` };
        },
    ],
    Medium: [
        function wholeFromShare(rng) {
            const [A, B] = rcFresh(rng, PAIRS, 's12 pairs'), what = rcFresh(rng, SHARED.filter(s => !s.includes('cost')), 's12 shared'), [p, q] = rc(rng, [[2, 3], [3, 4], [5, 3], [2, 5], [4, 5], [7, 3]]), u = 10 * ri(rng, 3, 30);
            return { clue: `${what} is shared by ${A} and ${B} in the ratio $${rat(p, q)}$. ${A} gets ${cash(p * u)}. How much was shared altogether?`, ...cashAnswer((p + q) * u), worked: `One part is $${p * u} \\div ${p} = ${u}$. There are $${p + q}$ parts: $${p + q} \\times ${u} = ${(p + q) * u}$` };
        },
        function threeParts(rng) {
            const c = rcFresh(rng, [['Concrete is made from cement, sand and gravel', 'gravel', 'kg', 5], ['A fertiliser has nitrogen, phosphorus and potassium', 'potassium', 'g', 10], ['Three farms share water', 'the third farm', 'ML', 2], ['Three partners own a shop and share its profit', 'the third partner', '$', 500]], 's12 three'), [a, b, d] = rc(rng, [[1, 2, 3], [1, 2, 4], [2, 3, 5], [1, 3, 5], [2, 3, 4], [3, 4, 5]]), u = c[3] * ri(rng, 2, 15), T = (a + b + d) * u, cashy = c[2] === '$';
            return { clue: `${c[0]} in the ratio $${rat(a, b, d)}$. The total is ${cashy ? cash(T) : `${n(T)} ${c[2]}`}. How much is ${c[1]}${/^the/.test(c[1]) ? '\'s share' : ''}?`, ...(cashy ? cashAnswer(d * u) : amount(d * u, ` ${c[2]}`)), worked: `There are $${a} + ${b} + ${d} = ${a + b + d}$ parts. $${T} \\div ${a + b + d} = ${u}$, and $${d} \\times ${u} = ${d * u}$` };
        },
        function difference(rng) {
            const [A, B] = rcFresh(rng, PAIRS, 's12 pairs'), [p, q] = rc(rng, [[2, 5], [3, 7], [1, 4], [3, 5], [4, 9], [5, 8]]), u = 5 * ri(rng, 3, 24);
            return { clue: `${A} and ${B} share ${cash((p + q) * u)} in the ratio $${rat(p, q)}$. How much more does ${B} get than ${A}?`, ...cashAnswer((q - p) * u), worked: `One part is $${(p + q) * u} \\div ${p + q} = ${u}$. ${B} gets $${q} - ${p} = ${q - p}$ more parts: $${q - p} \\times ${u} = ${(q - p) * u}$` };
        },
        function sharesByCost(rng) {
            const [A, B] = rcFresh(rng, PAIRS, 's12 pairs'), g = rc(rng, [500, 1000, 2000]), a = ri(rng, 2, 7), b = ri(rng, 2, 9), u = 50 * ri(rng, 2, 16);
            return isLow(a, b) && a !== b ? { clue: `${A} puts ${cash(a * g)} into a business and ${B} puts in ${cash(b * g)}. They share a profit of ${cash((a + b) * u)} in the same ratio. How much does ${B} get?`, ...cashAnswer(b * u), worked: `$${rat(thin(a * g), thin(b * g))}$ simplifies to $${rat(a, b)}$. One part is $${(a + b) * u} \\div ${a + b} = ${u}$, and $${b} \\times ${u} = ${b * u}$` } : null;
        },
        function mixtureTotal(rng) {
            const m = mix(rng, 'tot'), T = (m.p + m.q) * m.u;
            return { clue: `${m.is} uses ${m.a} and ${m.b} in the ratio $${rat(m.p, m.q)}$. How much ${m.a} is needed to make ${n(T)} ${m.unit}?`, ...amount(m.p * m.u, ` ${m.unit}`), worked: `There are $${m.p + m.q}$ parts. $${T} \\div ${m.p + m.q} = ${m.u}$, and $${m.p} \\times ${m.u} = ${m.p * m.u}$` };
        },
        function oneInN(rng) {
            const [who, whom, k] = rcFresh(rng, [['adults', 'children', [4, 5, 8, 10, 11, 15]], ['teachers', 'students', [10, 15, 20, 25]], ['nurses', 'patients', [4, 5, 6]], ['lifeguards', 'swimmers', [20, 25, 50]]], 's12 carers'), r = rc(rng, k), N = r * ri(rng, 3, 12) + ri(rng, 1, r - 1), a = Math.ceil(N / r);
            return { clue: `The ratio of ${who} to ${whom} must be at least $${rat(1, r)}$. How many ${who} are needed for ${n(N)} ${whom}?`, ...amount(a, ` ${who}`), worked: `$${N} \\div ${r} ${eq(N / r, round(N / r, 2))} ${round(N / r, 2)}$. Round up, because there must be enough ${who}: $${a}$` };
        },
        function backToPart(rng) {
            const [x, y] = rcFresh(rng, [['teachers', 'students'], ['ewes', 'lambs'], ['adults', 'children'], ['cars', 'bikes']], 's12 diff'), [p, q] = rc(rng, [[1, 4], [2, 5], [3, 7], [1, 6], [2, 9]]), u = ri(rng, 6, 40);
            return { clue: `The ratio of ${x} to ${y} is $${rat(p, q)}$. There are ${n((q - p) * u)} more ${y} than ${x}. How many ${y} are there?`, ...amount(q * u), worked: `The difference is $${q} - ${p} = ${q - p}$ parts. One part is $${(q - p) * u} \\div ${q - p} = ${u}$, and $${q} \\times ${u} = ${q * u}$` };
        },
    ],
    Hard: [
        function changeMix(rng) {
            const [p, q, q2] = rc(rng, [[1, 4, 5], [1, 3, 4], [2, 5, 7], [2, 3, 5], [1, 5, 8], [3, 5, 7], [1, 4, 6]]), u = 50 * ri(rng, 1, 8), T = (p + q) * u, add = (q2 - q) * u;
            return { clue: `${n(T)} mL of cordial has syrup and water in the ratio $${rat(p, q)}$. How much water must be added to make the ratio $${rat(p, q2)}$?`, ...amount(add, ' mL'), worked: `One part is $${T} \\div ${p + q} = ${u}$ mL, so there is $${p} \\times ${u} = ${p * u}$ mL of syrup\nWater now: $${q} \\times ${u} = ${q * u}$ mL. Water needed: $${q2} \\times ${u} = ${q2 * u}$ mL\n$${q2 * u} - ${q * u} = ${add}$` };
        },
        function joinRatios(rng) {
            const c = rcFresh(rng, [['oats', 'nuts', 'seeds'], ['red', 'white', 'blue'], ['sand', 'soil', 'compost'], ['flour', 'sugar', 'butter']], 's12 join'), a = ri(rng, 1, 5), b = ri(rng, 2, 6), b2 = ri(rng, 2, 6), d = ri(rng, 1, 5), L = b * b2 / gcd(b, b2);
            if (b === b2 || !isLow(a, b) || !isLow(b2, d) || L > 12) return null;
            const r = [a * L / b, L, d * L / b2];
            return isLow(...r) ? { clue: `In a mix, the ratio of ${c[0]} to ${c[1]} is $${rat(a, b)}$ and the ratio of ${c[1]} to ${c[2]} is $${rat(b2, d)}$. Find the ratio of ${c[0]} to ${c[1]} to ${c[2]}.`, ...ratioAnswer(...r), worked: `Make the ${c[1]} parts equal, using $${L}$\n$${rat(a, b)}$ becomes $${rat(r[0], L)}$, and $${rat(b2, d)}$ becomes $${rat(L, r[2])}$\nSo the ratio is $${rat(...r)}$` } : null;
        },
        function mixtureCost(rng) {
            const [x, y, thing] = rcFresh(rng, [['almonds', 'raisins', 'trail mix'], ['arabica beans', 'robusta beans', 'coffee'], ['ryegrass seed', 'clover seed', 'lawn seed']], 's12 mix cost'), [p, q] = rc(rng, [[2, 3], [1, 4], [3, 2], [3, 5], [1, 3]]), u = ri(rng, 2, 9), a = ri(rng, 14, 32), b = ri(rng, 6, a - 4), v = p * u * a + q * u * b;
            return { clue: `A shop makes ${n((p + q) * u)} kg of ${thing} from ${x} and ${y} in the ratio $${rat(p, q)}$. The ${x} cost ${cash(a)} a kilogram and the ${y} cost ${cash(b)} a kilogram. Find the total cost.`.replace(/The (\w+ seed) cost/, 'The $1 costs').replace(/the (\w+ seed) cost/, 'the $1 costs'), ...cashAnswer(v), worked: `One part is $${(p + q) * u} \\div ${p + q} = ${u}$ kg, giving $${p * u}$ kg and $${q * u}$ kg\n$${p * u} \\times ${a} = ${p * u * a}$ and $${q * u} \\times ${b} = ${q * u * b}$\n$${p * u * a} + ${q * u * b} = ${thin(v)}$` };
        },
        function limitingPart(rng) {
            const m = mix(rng, 'limit'), k = ri(rng, 2, 9), a = m.p * m.u * k, b = m.q * m.u * k + m.u * ri(rng, 1, m.q - (m.q > 1 ? 1 : 0)), T = (m.p + m.q) * m.u * k;
            return m.q > 1 && m.q < 10 ? { clue: `${m.is} uses ${m.a} and ${m.b} in the ratio $${rat(m.p, m.q)}$. There is ${n(a)} ${m.unit} of ${m.a} and ${n(b)} ${m.unit} of ${m.b}. What is the greatest amount that can be made?`, ...amount(T, ` ${m.unit}`), worked: `The ${m.a} would need $${a} \\div ${m.p} \\times ${m.q} = ${a / m.p * m.q}$ ${m.unit} of ${m.b}\nThere is enough ${m.b}, so all the ${m.a} is used\n$${a} + ${a / m.p * m.q} = ${thin(T)}$` } : null;
        },
        function threeWithOne(rng) {
            const N = shuffled(rng, ['Ava', 'Ben', 'Cruz', 'Dev', 'Ellie', 'Finn']).slice(0, 3), [a, b, d] = shuffled(rng, rc(rng, [[2, 3, 5], [1, 3, 4], [2, 4, 5], [3, 4, 5], [2, 3, 7]])), u = 25 * ri(rng, 2, 20);
            return { clue: `${N[0]}, ${N[1]} and ${N[2]} share the profit of a business in the ratio $${rat(a, b, d)}$. ${N[1]} gets ${cash(b * u)}. How much more or less than ${N[2]} does ${N[0]} get?`, ...say(`${cash(Math.abs(a - d) * u)} ${a > d ? 'more' : 'less'}`), worked: `One part is $${b * u} \\div ${b} = ${u}$\n${N[0]} gets $${a} \\times ${u} = ${a * u}$ and ${N[2]} gets $${d} \\times ${u} = ${d * u}$\nThe difference is $${Math.max(a, d) * u} - ${Math.min(a, d) * u} = ${Math.abs(a - d) * u}$` };
        },
        function newMember(rng) {
            const [x, y] = rcFresh(rng, [['boys', 'girls'], ['juniors', 'seniors'], ['beginners', 'experts']], 's12 join club'), [p, q] = rc(rng, [[2, 3], [3, 5], [3, 4], [1, 3], [4, 7]]), u = ri(rng, 4, 15), add = ri(rng, 2, 14), r = low(p * u + add, q * u);
            return r[0] + r[1] < 40 && r[1] !== 1 ? { clue: `A club of ${n((p + q) * u)} people has ${x} and ${y} in the ratio $${rat(p, q)}$. Then ${n(add)} more ${x} join. What is the new ratio of ${x} to ${y} in simplest form?`, ...ratioAnswer(...r), worked: `One part is $${(p + q) * u} \\div ${p + q} = ${u}$, so there are $${p * u}$ ${x} and $${q * u}$ ${y}\nAfter $${add}$ join, there are $${p * u} + ${add} = ${p * u + add}$ ${x}\n$${rat(p * u + add, q * u)}$ simplifies to $${rat(...r)}$` } : null;
        },
    ],
};
// Capture and recapture: Standard 2 only
const ANIMALS = [['trout', 'a lake'], ['possums', 'a forest'], ['turtles', 'a lagoon'], ['quolls', 'a reserve'], ['bream', 'an estuary'], ['wombats', 'a valley']];
const RECAPTURE = {
    Medium: [
        function estimate(rng) {
            const [who, where] = rcFresh(rng, ANIMALS, 's12 recapture'), M = 10 * ri(rng, 3, 15), m = ri(rng, 4, 12), C = m * rc(rng, [4, 5, 8, 10, 12]), N = M * C / m;
            return { clue: `In ${where}, ${n(M)} ${who} are caught, tagged and let go. Later, ${n(C)} are caught and ${n(m)} of them have tags. Estimate the number of ${who} there.`, ...amount(N, ` ${who}`), worked: `$\\frac{${M}}{N} = \\frac{${m}}{${C}}$, so $N = \\frac{${M} \\times ${C}}{${m}} = ${thin(N)}$` };
        },
    ],
    Hard: [
        function expectTags(rng) {
            const [who, where] = rcFresh(rng, ANIMALS, 's12 recapture'), M = 10 * ri(rng, 4, 12), m = ri(rng, 4, 10), C = m * rc(rng, [4, 5, 8, 10]), N = M * C / m, C2 = C + 10 * ri(rng, 2, 9), k = C2 * M / N;
            return Number.isInteger(k) ? { clue: `In ${where}, ${n(M)} ${who} are tagged and let go. Later, ${n(C)} are caught and ${n(m)} have tags. Estimate the population, then find how many tags to expect in a catch of ${n(C2)}.`, ...say(`${n(N)} ${who}, and ${n(k)} tags`), worked: `$N = \\frac{${M} \\times ${C}}{${m}} = ${thin(N)}$\nThe tagged fraction is $\\frac{${m}}{${C}}$\n$${C2} \\times \\frac{${m}}{${C}} = ${k}$` } : null;
        },
    ],
};

// ── Scale drawings, maps and plans ──────────────────────────────────────────────
// Four small homes, corner at (0, 0), measured in metres. `free` is a corner of a room clear of its name.
const HOMES = [
    { rooms: [['Living', 0, 0, 6, 4], ['Kitchen', 6, 0, 4, 4], ['Bed 1', 0, 4, 4, 4], ['Bath', 4, 4, 2, 4], ['Bed 2', 6, 4, 4, 4]], doors: [[2.6, 4, 0.9], [6, 1, 0.9, 1], [4.6, 4, 0.8], [7, 4, 0.9]], windows: [[1.5, 0, 2.5], [1, 8, 2], [7.5, 8, 1.5], [10, 1, 1.5, 1]], bath: 'Bath', wet: { toilet: [4.2, 6.9, 0.7, 1], bath: [4.1, 4.9, 0.8, 0.1] } },
    { rooms: [['Bed 1', 0, 0, 4, 3], ['Bed 2', 0, 3, 4, 3], ['Bath', 0, 6, 4, 2], ['Living', 4, 0, 7, 5], ['Kitchen', 4, 5, 7, 3]], doors: [[4, 1.6, 0.9, 1], [4, 3.6, 0.9, 1], [4, 6.6, 0.8, 1], [6, 5, 1.2], [8, 0, 1]], windows: [[0, 1, 1.4, 1], [0, 4, 1.4, 1], [5, 0, 2], [7, 8, 2]] },
    { rooms: [['Garage', 0, 0, 6, 6], ['Laundry', 6, 0, 3, 2], ['Store', 6, 2, 3, 4], ['Office', 9, 0, 4, 6]], doors: [[6, 0.6, 0.8, 1], [6, 3.4, 0.9, 1], [9, 4.5, 0.9, 1], [10, 0, 0.9]], windows: [[2, 6, 2], [10, 6, 2], [13, 2, 2, 1]] },
    { rooms: [['Shop', 0, 0, 8, 6], ['Kitchen', 8, 0, 4, 3], ['Toilet', 8, 3, 4, 3]], doors: [[3, 0, 1.2], [8, 1, 0.9, 1], [8, 4, 0.8, 1]], windows: [[5, 0, 2], [0, 2, 2, 1], [9, 6, 1]] },
];
const room = ([name, x, y, w, h], size) => ({ name, x, y, w, h, ...(size && { size }) });
const opening = ([x, y, w, up]) => ({ x, y, w, ...(up && { up: true }) });
const plan = (H, { size = true, ...more } = {}) => ({ type: 'floor-plan', essential: true, rooms: H.rooms.map(r => room(r, typeof size === 'function' ? size(r) : size)), doors: H.doors.map(opening), windows: H.windows.map(opening), ...more });
const home = (rng, key) => rcFresh(rng, HOMES, `s12 home ${key}`);
const the = (r) => (/^Bed/.test(r[0]) ? `${r[0]}` : `the ${r[0] === 'Living' ? 'living room' : r[0].toLowerCase()}`);
const RECT = { stairs: [2.4, 1], sink: [0.9, 0.7], toilet: [0.7, 1.1], bath: [1.7, 0.8], shower: [1, 1], stove: [1, 0.9] };
const SYMBOLS = { stairs: 'Stairs', sink: 'A sink', toilet: 'A toilet', bath: 'A bath', shower: 'A shower', stove: 'A stove' };
const COVER = [['carpet', 35, 80], ['timber boards', 60, 130], ['vinyl', 25, 60], ['tiles', 45, 110]];
const SCALE = {
    Easy: [
        function planToReal(rng) {
            const k = rc(rng, [20, 50, 100, 200, 500]), c = step(rng, 2, 15, 0.5), v = round(c * k / 100, 3), what = rcFresh(rng, ['A wall', 'A driveway', 'A fence', 'A deck', 'A hallway', 'A garden bed'], 's12 scaled');
            return { clue: `${what} is ${n(c)} cm long on a plan with a scale of $1 : ${k}$. Find its real length in metres.`, ...amount(v, ' m'), worked: `$${c} \\times ${k} = ${round(c * k, 3)}$ cm, which is $${v}$ m` };
        },
        function realToPlan(rng) {
            const k = rc(rng, [20, 50, 100, 200]), v = step(rng, 1, 18, 0.5), c = round(v * 100 / k, 3);
            return c === round(c, 1) && c <= 30 ? { clue: `A room is ${n(v)} m long. How long is it, in centimetres, on a plan with a scale of $1 : ${k}$?`, ...amount(c, ' cm'), worked: `$${v}$ m is $${v * 100}$ cm. $${v * 100} \\div ${k} = ${c}$` } : null;
        },
        function symbol(rng) {
            const H = rc(rng, HOMES.slice(0, 2)), kind = rcFresh(rng, Object.keys(RECT), 's12 symbols'), [w, h] = RECT[kind], big = H.rooms.find(r => r[0] === { stairs: 'Living', sink: 'Kitchen', stove: 'Kitchen' }[kind]) ?? H.rooms.find(r => r[0] === 'Bath');
            const wrong = shuffled(rng, Object.keys(SYMBOLS).filter(s => s !== kind)).slice(0, 3);
            return { ...mcq(rng, 'What does the symbol marked A show on this plan?', [SYMBOLS[kind], ...wrong.map(s => SYMBOLS[s])]), worked: `The symbol is ${{ stairs: 'a set of steps with an arrow', sink: 'a bowl with a drain', toilet: 'a cistern with a bowl', bath: 'a long tub with a drain', shower: 'a square with a cross', stove: 'four burners' }[kind]}`, diagram: plan({ ...H, rooms: H.rooms.map(r => (r === big ? ['', ...r.slice(1)] : r)) }, { size: false, fittings: [{ kind, x: big[1] + 0.2, y: big[2] + big[4] - h - 0.2, w, h, tag: 'A' }] }) };
        },
        function roomArea(rng) {
            const H = home(rng, 'area'), r = rc(rng, H.rooms.filter(q => q[3] >= 3));
            return { clue: `Measurements on this plan are in metres. Find the floor area of ${the(r)}.`, ...amount(r[3] * r[4], ' m²'), worked: `$${r[3]} \\times ${r[4]} = ${r[3] * r[4]}$`, diagram: plan(H, { size: (q) => q[3] >= 3 && q[4] >= 3 || q === r }) };
        },
        function mapDistance(rng) {
            const k = rc(rng, [2, 5, 10, 20, 25, 50]), c = step(rng, 1.5, 12, 0.5), [a, b] = rcFresh(rng, [['two towns', 'apart'], ['a lookout and a camp', 'apart'], ['two islands', 'apart'], ['a school and a beach', 'apart']], 's12 map');
            return { clue: `On a map, $1$ cm stands for ${n(k)} km. On the map, ${a} are ${n(c)} cm ${b}. Find the real distance.`, ...amount(round(c * k, 2), ' km'), worked: `$${c} \\times ${k} = ${round(c * k, 2)}$` };
        },
        function writeScale(rng) {
            const c = rc(rng, [1, 2, 4, 5]), k = rc(rng, [20, 50, 100, 200, 250, 500, 1000]), m = c * k / 100;
            return m >= 1 && Number.isInteger(m) ? { clue: `On a plan, ${n(c)} cm stands for ${n(m)} m. Write the scale in the form $1 : n$.`, ...ratioAnswer(1, k), worked: `$${m}$ m is $${thin(m * 100)}$ cm. $${rat(c, thin(m * 100))}$ simplifies to $${rat(1, thin(k))}$` } : null;
        },
    ],
    Medium: [
        function wholeFloor(rng) {
            const H = home(rng, 'floor'), W = Math.max(...H.rooms.map(r => r[1] + r[3])), D = Math.max(...H.rooms.map(r => r[2] + r[4])), c = 50 * ri(rng, 36, 64);
            return { clue: `This building costs ${cash(c)} a square metre to build. Find the cost, using the outside measurements.`, ...cashAnswer(W * D * c), worked: `The floor area is $${W} \\times ${D} = ${W * D}$ m². $${W * D} \\times ${c} = ${cashTex(W * D * c)}$`, diagram: plan(H, { size: false, dims: true }) };
        },
        function coverRoom(rng) {
            const H = home(rng, 'cover'), r = rc(rng, H.rooms.filter(q => q[3] >= 3 && q[4] >= 3)), [what, a, b] = rcFresh(rng, COVER, 's12 cover'), c = ri(rng, a, b);
            return { clue: `Measurements are in metres. ${what[0].toUpperCase()}${what.slice(1)} cost${/s$/.test(what) ? '' : 's'} ${cash(c)} a square metre. Find the cost for the floor of ${the(r)}.`, ...cashAnswer(r[3] * r[4] * c), worked: `The area is $${r[3]} \\times ${r[4]} = ${r[3] * r[4]}$ m². $${r[3] * r[4]} \\times ${c} = ${cashTex(r[3] * r[4] * c)}$`, diagram: plan(H, { size: (q) => q[3] >= 3 && q[4] >= 3 }) };
        },
        function skirting(rng) {
            const L = step(rng, 3, 7, 0.5), W = step(rng, 2.5, 5, 0.5), d = rc(rng, [0.8, 0.9, 1]), c = step(rng, 6, 18, 0.5), P = 2 * (L + W), v = round((P - d) * c, 2);
            return L > W ? { clue: `A room is ${n(L)} m by ${n(W)} m with one doorway ${n(d)} m wide. Skirting board goes around the floor, but not across the doorway. It costs ${cash(c)} a metre. Find the cost.`, ...cashAnswer(v), worked: `The perimeter is $2 \\times (${L} + ${W}) = ${P}$ m. $${P} - ${d} = ${round(P - d, 2)}$ m, and $${round(P - d, 2)} \\times ${c} = ${cashTex(v)}$` } : null;
        },
        function scaleFromLengths(rng) {
            const k = rc(rng, [20, 25, 50, 100, 200, 500]), c = step(rng, 2, 16, 0.5), m = round(c * k / 100, 3);
            return m === round(m, 1) ? { clue: `A path ${n(m)} m long is ${n(c)} cm long on a plan. Find the scale of the plan in the form $1 : n$.`, ...ratioAnswer(1, k), worked: `$${m}$ m is $${thin(round(m * 100, 1))}$ cm. $${round(m * 100, 1)} \\div ${c} = ${k}$, so the scale is $${rat(1, k)}$` } : null;
        },
        function ratioMap(rng) {
            const k = rc(rng, [25000, 50000, 100000, 200000, 250000]), c = step(rng, 2, 14, 0.5), v = round(c * k / 100000, 3);
            return { clue: `A map has a scale of $1 : ${thin(k)}$. Two places are ${n(c)} cm apart on the map. How many kilometres apart are they?`, ...amount(v, ' km'), worked: `$${c} \\times ${thin(k)} = ${thin(c * k)}$ cm. $1$ km is $100\\,000$ cm, and $${thin(c * k)} \\div 100\\,000 = ${v}$` };
        },
        function areaFromPlan(rng) {
            const k = rc(rng, [50, 100, 200]), a = step(rng, 3, 9, 0.5), b = step(rng, 2, 7, 0.5), A = round(a * k / 100, 2), B = round(b * k / 100, 2), v = round(A * B, 4);
            return a > b ? { clue: `A rectangular room measures ${n(a)} cm by ${n(b)} cm on a plan with a scale of $1 : ${k}$. Find the real floor area.`, ...amount(v, ' m²'), worked: `$${a} \\times ${k} = ${a * k}$ cm, or $${A}$ m. $${b} \\times ${k} = ${b * k}$ cm, or $${B}$ m. $${A} \\times ${B} = ${v}$` } : null;
        },
    ],
    Hard: [
        function paintRoom(rng) {
            const L = step(rng, 3, 7, 0.5), W = step(rng, 2.5, 6, 0.5), H = rc(rng, [2.4, 2.5, 2.7, 3]), o = step(rng, 2, 5, 0.5), cover = rc(rng, [12, 14, 16]), w = round(2 * (L + W) * H, 2), a = round(w - o, 2), T = 2 * a / cover, k = Math.ceil(T / 4);
            return L > W && k > 1 && T / 4 % 1 > 0.05 && T / 4 % 1 < 0.95 ? { clue: `A room is ${n(L)} m by ${n(W)} m, with walls ${n(H)} m high. The door and windows take up ${n(o)} m². The walls need two coats of paint, and a litre covers ${n(cover)} m². How many $4$ L tins are needed?`, ...amount(k, ' tins'), worked: `Walls: $2 \\times (${L} + ${W}) \\times ${H} - ${o} = ${a}$ m²\nTwo coats: $2 \\times ${a} \\div ${cover} ${eq(T, round(T, 2))} ${round(T, 2)}$ L\n$${round(T, 2)} \\div 4 ${eq(round(T, 2) / 4, round(T / 4, 2))} ${round(T / 4, 2)}$, so $${k}$ tins` } : null;
        },
        function tileBoxes(rng) {
            const L = step(rng, 2.4, 6, 0.3), W = step(rng, 1.8, 4.8, 0.3), t = rc(rng, [0.2, 0.3, 0.6]), per = rc(rng, [6, 8, 10, 12, 20]), a = round(L / t, 4), b = round(W / t, 4), N = a * b, k = Math.ceil(N / per), c = step(rng, 28, 75, 1);
            return Number.isInteger(a) && Number.isInteger(b) && L > W && N < 400 ? { clue: `A floor is ${n(L)} m by ${n(W)} m. Square tiles with sides of ${n(round(t * 100, 0))} cm are sold in boxes of ${n(per)} at ${cash(c)} a box. Find the cost of enough tiles.`, ...cashAnswer(k * c), worked: `Tiles: $${L} \\div ${t} = ${a}$ along and $${W} \\div ${t} = ${b}$ across, so $${a} \\times ${b} = ${N}$\nBoxes: $${N} \\div ${per} ${eq(N / per, round(N / per, 2))} ${round(N / per, 2)}$, so $${k}$ boxes\n$${k} \\times ${c} = ${cashTex(k * c)}$` } : null;
        },
        function twoRooms(rng) {
            const H = home(rng, 'two'), ok = H.rooms.filter(q => q[3] >= 3 && q[4] >= 3), [r, s] = shuffled(rng, ok), [what, a, b] = rcFresh(rng, COVER, 's12 cover'), c = ri(rng, a, b), f = 10 * ri(rng, 8, 30), A = r[3] * r[4], B = s[3] * s[4];
            return { clue: `Measurements are in metres. ${what[0].toUpperCase()}${what.slice(1)} for ${the(r)} and ${the(s)} cost${/s$/.test(what) ? '' : 's'} ${cash(c)} a square metre, plus ${cash(f)} to lay. Find the total cost.`, ...cashAnswer((A + B) * c + f), worked: `Areas: $${r[3]} \\times ${r[4]} = ${A}$ m² and $${s[3]} \\times ${s[4]} = ${B}$ m²\n$(${A} + ${B}) \\times ${c} = ${(A + B) * c}$\n$${(A + B) * c} + ${f} = ${cashTex((A + B) * c + f)}$`, diagram: plan(H, { size: (q) => q[3] >= 3 && q[4] >= 3 }) };
        },
        function pathAround(rng) {
            const L = ri(rng, 6, 15), W = ri(rng, 3, 9), p = rc(rng, [1, 1.5, 2]), c = 5 * ri(rng, 8, 24), A = (L + 2 * p) * (W + 2 * p), v = round(A - L * W, 2);
            return L > W ? { clue: `A pool is ${n(L)} m by ${n(W)} m. A path ${n(p)} m wide goes all the way around it. Paving costs ${cash(c)} a square metre. Find the cost of the path.`, ...cashAnswer(v * c), worked: `Pool and path: $(${L} + 2 \\times ${p}) \\times (${W} + 2 \\times ${p}) = ${A}$ m²\nPath: $${A} - ${L} \\times ${W} = ${v}$ m²\n$${v} \\times ${c} = ${cashTex(v * c)}$` } : null;
        },
        function planCost(rng) {
            const k = rc(rng, [50, 100, 200]), a = step(rng, 4, 12, 0.5), b = step(rng, 3, 9, 0.5), A = round(a * k / 100, 2), B = round(b * k / 100, 2), c = 5 * ri(rng, 8, 30), v = round(A * B * c, 6), what = rcFresh(rng, ['deck', 'driveway', 'patio', 'shed floor'], 's12 plan cost');
            return a > b && v === round(v, 2) ? { clue: `A rectangular ${what} is ${n(a)} cm by ${n(b)} cm on a plan with a scale of $1 : ${k}$. It costs ${cash(c)} a square metre. Find the total cost.`, ...cashAnswer(v), worked: `Real length: $${a} \\times ${k} \\div 100 = ${A}$ m\nReal width: $${b} \\times ${k} \\div 100 = ${B}$ m\n$${A} \\times ${B} \\times ${c} = ${cashTex(v)}$` } : null;
        },
        function walkMap(rng) {
            const k = rc(rng, [25000, 50000, 100000]), c = step(rng, 6, 24, 0.5), s = rc(rng, [4, 5, 6]), d = round(c * k / 100000, 3), m = d / s * 60;
            return Number.isInteger(round(m, 6)) && m > 30 ? { clue: `A track is ${n(c)} cm long on a map with a scale of $1 : ${thin(k)}$. How many minutes does it take to walk at ${n(s)} km/h?`, ...amount(round(m, 6), ' minutes'), worked: `$${c} \\times ${thin(k)} = ${thin(c * k)}$ cm\n$${thin(c * k)} \\div 100\\,000 = ${d}$ km\n$${d} \\div ${s} \\times 60 = ${round(m, 6)}$` } : null;
        },
    ],
};

// ── Rainfall and site plans: Standard 2 only ────────────────────────────────────
const KL = '($1$ m³ holds $1\\,000$ L)';
/** A block between a straight fence and a creek, with offsets every h metres. */
const creek = (rng, m) => { const h = rc(rng, [5, 10, 15, 20]), y = [ri(rng, 8, Math.min(30, m * h))]; while (y.length <= m) y.push(Math.max(6, Math.min(Math.round(1.1 * m * h), 36, y.at(-1) + rc(rng, [-6, -4, -3, 2, 3, 5, 7])))); return { h, y, at: y.map((_, i) => i * h), area: y.slice(1).reduce((s, v, i) => s + h * (v + y[i]) / 2, 0) }; };
const survey = (B) => ({ type: 'offset-survey', essential: true, curved: true, at: B.at, above: B.y });
const strips = (B) => B.y.slice(1).map((v, i) => `\\frac{${B.h}}{2}(${B.y[i]} + ${v})`).join(' + ');
const RAIN = {
    Easy: [
        function roofRain(rng) {
            const A = 10 * ri(rng, 8, 40), mm = ri(rng, 4, 40), where = rcFresh(rng, ['roof', 'car park', 'shed roof', 'courtyard'], 's12 roof');
            return { clue: `How many litres of water fall on a ${where} of ${n(A)} m² when it rains ${n(mm)} mm? ($1$ mm of rain on $1$ m² is $1$ L)`, ...amount(A * mm, ' L'), worked: `$${A} \\times ${mm} = ${thin(A * mm)}$` };
        },
    ],
    Medium: [
        function blockArea(rng) {
            const B = creek(rng, 2);
            return { clue: 'A block has a straight fence and a creek. Use two applications of the trapezoidal rule to estimate its area.', ...amount(B.area, ' m²'), worked: `$${strips(B)} = ${B.area}$`, diagram: survey(B) };
        },
        function volumeRain(rng) {
            const L = 5 * ri(rng, 4, 16), W = 5 * ri(rng, 3, 12), mm = 5 * ri(rng, 2, 16), v = round(L * W * mm / 1000, 3);
            return L > W ? { clue: `A field is ${n(L)} m by ${n(W)} m. In a storm, ${n(mm)} mm of rain falls. Use $V = Ah$ to find the volume of water in cubic metres.`, ...amount(v, ' m³'), worked: `$A = ${L} \\times ${W} = ${L * W}$ m² and $h = ${mm} \\div 1000 = ${mm / 1000}$ m. $V = ${L * W} \\times ${mm / 1000} = ${v}$` } : null;
        },
    ],
    Hard: [
        function creekRain(rng) {
            const B = creek(rng, rc(rng, [2, 3])), mm = 5 * ri(rng, 2, 12), L = B.area * mm;
            return { clue: `The plan shows a block beside a creek. Use the trapezoidal rule to estimate its area, then find how many litres of water fall on it when it rains ${n(mm)} mm. ${KL}`, ...amount(L, ' L'), worked: `$A = ${strips(B)} = ${B.area}$ m²\n$V = ${B.area} \\times ${mm / 1000} = ${round(L / 1000, 4)}$ m³\n$${round(L / 1000, 4)} \\times 1000 = ${thin(L)}$`, diagram: survey(B) };
        },
        function tankRain(rng) {
            const A = 20 * ri(rng, 5, 18), p = rc(rng, [80, 85, 90]), T = 500 * ri(rng, 4, 24), v = T / (A * p / 100);
            return onEdge(v, 0) || v < 5 || v > 90 ? null : { clue: `A roof of ${n(A)} m² catches ${n(p)}% of the rain that falls on it. How many millimetres of rain fill an empty tank of ${n(T)} L, to the nearest millimetre? ($1$ mm of rain on $1$ m² is $1$ L)`, ...amount(round(v, 0), ' mm'), worked: `$1$ mm of rain gives $${A} \\times 1 = ${A}$ L on the roof\nThe tank gets $${p / 100} \\times ${A} = ${round(A * p / 100, 2)}$ L for each millimetre\n$${T} \\div ${round(A * p / 100, 2)} ${is(v, 0)}$` };
        },
    ],
};

export const RATIOS_1 = { ratio: RATIO, scale: SCALE };
export const RATIOS_2 = { ratio: merged(RATIO, RECAPTURE), scale: merged(SCALE, RAIN) };
