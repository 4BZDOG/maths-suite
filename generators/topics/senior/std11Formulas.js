// generators/topics/senior/std11Formulas.js — Year 11 Standard, Formulas and equations (MST-11-01):
// substitute into a formula, change its subject, and write an equation from words. Speed, blood
// alcohol content and medication are in std11Driving.js and std11Medicine.js.
//   Easy   — one step: find the subject, undo one or two operations
//   Medium — change a unit first, clear a fraction, form the equation and solve it
//   Hard   — two formulas in a row, a square to undo, or an answer that has to be interpreted

import { mcq, pickName, rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, cash, cashAnswer, eq, formula, n, onEdge, rounded, sheet, step, thin } from '../../shared/senior.js';

const find = (rng, v, when) => rc(rng, [`Find $${v}$ when ${when}.`, `Calculate $${v}$ when ${when}.`]);

// ── Substitute into formulas ────────────────────────────────────────────────────
const FEES = [
    { who: 'A plumber', F: [60, 110, 5], r: [75, 120, 5], job: 'a job', v: 't', unit: 'hours', n: [2, 6, 0.5] },
    { who: 'A photographer', F: [90, 200, 10], r: [110, 180, 10], job: 'a booking', v: 't', unit: 'hours', n: [2, 6, 0.5] },
    { who: 'A dog groomer', F: [15, 30, 5], r: [35, 60, 5], job: 'a visit', v: 'd', unit: 'dogs', n: [2, 5, 1] },
    { who: 'A caterer', F: [80, 200, 10], r: [22, 45, 1], job: 'a function', v: 'g', unit: 'guests', n: [20, 90, 5] },
];
const SUBSTITUTE = {
    Easy: [
        function fee(rng) {
            const c = rcFresh(rng, FEES, 's6 fees'), F = step(rng, ...c.F), r = step(rng, ...c.r), x = step(rng, ...c.n), v = F + r * x;
            return { clue: `${c.who} uses the formula $C = ${F} + ${r}${c.v}$ for the cost, $C$ dollars, of ${c.job} with $${c.v}$ ${c.unit}. ${find(rng, 'C', `$${c.v} = ${x}$`)}`, ...cashAnswer(v), worked: `$C = ${F} + ${r} \\times ${x} = ${F} + ${thin(r * x)} = ${thin(v)}$` };
        },
        function temperature(rng) {
            const C = 5 * ri(rng, 1, 9), F = 9 * C / 5 + 32;
            return { clue: `Use $F = \\frac{9C}{5} + 32$ to change ${n(C)}°C to degrees Fahrenheit.`, ...amount(F, '°F'), worked: `$F = \\frac{9 \\times ${C}}{5} + 32 = ${9 * C / 5} + 32 = ${F}$` };
        },
        function power(rng) {
            const V = rc(rng, [12, 230, 240]), I = V === 12 ? step(rng, 1.5, 9.5, 0.5) : step(rng, 2, 9.5, 0.5), P = round(V * I, 2);
            return { clue: `The power of an appliance is $P = VI$, where $P$ is in watts, $V$ is in volts and $I$ is in amps. ${rc(rng, ['Find the power of a', 'Calculate the power of a'])} ${V}-volt appliance that draws ${n(I)} amps.`, ...amount(P, ' W'), worked: `$P = ${V} \\times ${I} = ${thin(P)}$` };
        },
        function velocity(rng) {
            const u = ri(rng, 2, 15), a = ri(rng, 2, 6), t = ri(rng, 3, 9);
            return { clue: `The formula $v = u + at$ gives the final speed $v$ of a cyclist, in m/s. ${find(rng, 'v', `$u = ${u}$, $a = ${a / 10}$ and $t = ${t}$`)}`, ...amount(round(u + a * t / 10, 1), ' m/s'), worked: `$v = ${u} + ${a / 10} \\times ${t} = ${u} + ${round(a * t / 10, 1)} = ${round(u + a * t / 10, 1)}$` };
        },
        function falling(rng) {
            const t = ri(rng, 2, 7), d = round(4.9 * t * t, 1);
            return { clue: `A stone falls $d = 4.9t^2$ metres in $t$ seconds. ${rc(rng, [`How far does it fall in ${n(t)} seconds?`, `Find the distance it falls in the first ${n(t)} seconds.`])}`, ...amount(d, ' m'), worked: `$d = 4.9 \\times ${t}^2 = 4.9 \\times ${t * t} = ${d}$` };
        },
        function spreadsheet(rng) {
            const F = step(rng, 20, 90, 5), r = step(rng, 12, 48, 2), h = ri(rng, 3, 9), what = rc(rng, ['Hall hire', 'Kayak hire', 'Bike hire', 'Room hire']);
            return { clue: `Cell B4 of this spreadsheet holds the formula =B1+B2*B3. What value does B4 show?`, ...amount(F + r * h), worked: `B1 is $${F}$, B2 is $${r}$ and B3 is $${h}$: $${F} + ${r} \\times ${h} = ${F + r * h}$`, diagram: sheet(null, [[`${what}: fee ($)`, F], ['Rate per hour ($)', r], ['Hours', h], ['Cost ($)', '?']]) };
        },
        function anglesIn(rng) {
            const k = ri(rng, 5, 15), v = 180 * (k - 2);
            return { clue: `The angles of a polygon with $k$ sides add to $S = 180(k - 2)$ degrees. ${find(rng, 'S', `$k = ${k}$`)}`, answer: String(v), answerDisplay: `${n(v)}°`, worked: `$S = 180 \\times (${k} - 2) = 180 \\times ${k - 2} = ${thin(v)}$` };
        },
    ],
    Medium: [
        function energy(rng) {
            const [what, W] = rc(rng, [['A microwave', 1200], ['A heater', 2400], ['A kettle', 2000], ['An iron', 1800], ['A television', 150], ['An air conditioner', 2500], ['A hair dryer', 1600]]), m = rc(rng, [15, 30, 45, 90, 120, 150]), E = W / 1000 * m / 60;
            return round(E, 3) === E ? { clue: `The energy an appliance uses is $E = Pt$, with $E$ in kilowatt hours, $P$ in kilowatts and $t$ in hours. ${what} rated at ${n(W)} watts runs for ${n(m)} minutes. ${rc(rng, ['How much energy does it use?', 'Calculate the energy used.'])}`, ...amount(E, ' kWh'), worked: `$P = ${thin(W)} \\div 1000 = ${W / 1000}$ and $t = ${m} \\div 60 = ${m / 60}$. $E = ${W / 1000} \\times ${m / 60} = ${E}$` } : null;
        },
        function concrete(rng) {
            const [what, l, w, mm] = rc(rng, [['driveway', [6, 14], [3, 6], [100, 125, 150]], ['patio', [4, 9], [3, 6], [75, 100]], ['shed floor', [3, 7], [2, 4], [75, 100, 120]], ['path', [10, 25], [1, 2], [75, 80, 100]]]), a = ri(rng, ...l), b = ri(rng, ...w), h = rc(rng, mm), V = round(a * b * h / 1000, 3);
            return a > b ? { clue: `A concrete ${what} is ${n(a)} m long, ${n(b)} m wide and ${n(h)} mm thick. Use $V = lwh$ to find the volume of concrete in cubic metres.`, ...amount(V, ' m³'), worked: `$h = ${h} \\div 1000 = ${h / 1000}$. $V = ${a} \\times ${b} \\times ${h / 1000} = ${V}$` } : null;
        },
        function roofWater(rng) {
            const A = step(rng, 90, 240, 10), mm = ri(rng, 6, 45), V = round(A * mm / 1000, 3);
            return { clue: `Rain on a roof gives $V = Ah$ cubic metres of water, where $A$ is the area of the roof in m² and $h$ is the rainfall in metres. ${rc(rng, ['Find', 'Calculate'])} $V$ for a roof of ${n(A)} m² and ${n(mm)} mm of rain.`, ...amount(V, ' m³'), worked: `$h = ${mm} \\div 1000 = ${mm / 1000}$. $V = ${A} \\times ${mm / 1000} = ${V}$` };
        },
        function interest(rng) {
            const P = step(rng, 1000, 9000, 500), r = step(rng, 3, 9, 0.5), m = rc(rng, [3, 6, 9, 18, 30]), I = round(P * r / 100 * m / 12, 2);
            return Number.isInteger(I * 100) && !onEdge(P * r / 100 * m / 12, 2) ? { clue: `Simple interest is $I = Prn$, where $r$ is the yearly rate as a decimal and $n$ is in years. Find the interest on ${cash(P)} at $${r}\\%$ per year for ${n(m)} months.`, ...cashAnswer(I), worked: `$r = ${round(r / 100, 4)}$ and $n = ${m} \\div 12 = ${m / 12}$. $I = ${thin(P)} \\times ${round(r / 100, 4)} \\times ${m / 12} = ${Number.isInteger(I) ? thin(I) : thin(I.toFixed(2))}$` } : null;
        },
        function weight(rng) {
            const [what, g] = rc(rng, [['mobile phone', [160, 240, 10]], ['cricket ball', [150, 170, 5]], ['textbook', [600, 950, 50]], ['pair of runners', [450, 750, 50]], ['bag of sugar', [500, 900, 100]]]), m = step(rng, ...g), W = round(9.8 * m / 1000, 3), R = round(W, 1);
            return !onEdge(W, 1) ? { clue: `The weight of an object is $W = 9.8m$ newtons, where $m$ is its mass in kilograms. Find the weight of a ${what} with a mass of ${n(m)} g, to 1 decimal place.`, ...amount(R.toFixed(1), ' N'), worked: `$m = ${m} \\div 1000 = ${m / 1000}$. $W = 9.8 \\times ${m / 1000} = ${W}${R === W ? '' : ` \\approx ${R.toFixed(1)}`}$` } : null;
        },
        function roast(rng) {
            const [what, a, b] = rc(rng, [['chicken', 45, 20], ['leg of lamb', 50, 25], ['turkey', 35, 30], ['piece of beef', 40, 20]]), g = step(rng, 1400, 3600, 200), T = round(a * g / 1000 + b, 1);
            return Number.isInteger(T) ? { clue: `The time to roast a ${what} is $T = ${a}m + ${b}$ minutes, where $m$ is its mass in kilograms. ${rc(rng, [`How long does a ${what} of ${n(g)} g take?`, `Find the time for a ${what} of ${n(g)} g.`])}`, ...amount(T, ' min'), worked: `$m = ${thin(g)} \\div 1000 = ${g / 1000}$. $T = ${a} \\times ${g / 1000} + ${b} = ${a * g / 1000} + ${b} = ${T}$` } : null;
        },
        function density(rng) {
            const [what, d] = rc(rng, [['cooking oil', 0.92], ['honey', 1.42], ['milk', 1.03], ['petrol', 0.74], ['sea water', 1.03]]), L = step(rng, 1.5, 8, 0.5), m = round(d * L * 1000, 1);
            return { clue: `The mass of a liquid is $M = DV$, with $M$ in grams, $D$ in g/mL and $V$ in millilitres. The density of ${what} is ${n(d)} g/mL. Find the mass of ${n(L)} L of ${what}.`, ...amount(m, ' g'), worked: `$V = ${L} \\times 1000 = ${thin(L * 1000)}$. $M = ${d} \\times ${thin(L * 1000)} = ${thin(m)}$` };
        },
    ],
    Hard: [
        function ohmPower(rng) {
            const R = rc(rng, [8, 10, 12, 15, 16, 20, 24, 30, 40, 48, 60]), I = step(rng, 0.5, 8, 0.5), V = R * I, P = round(V * I, 2);
            return V <= 240 && V >= 6 ? { clue: `Use $I = \\frac{V}{R}$ to find the current in a ${n(R)} ohm resistor at ${n(V)} volts, then use $P = VI$ to find its power in watts.`, ...amount(P, ' W'), worked: `$I = \\frac{${V}}{${R}} = ${I}$. $P = ${V} \\times ${I} = ${thin(P)}$` } : null;
        },
        function heron(rng) {
            const [a, b, c] = rcFresh(rng, [[13, 14, 15], [5, 5, 6], [5, 5, 8], [10, 13, 13], [7, 15, 20], [9, 10, 17], [13, 20, 21], [11, 13, 20], [10, 17, 21], [17, 25, 28], [8, 15, 17]], 's6 heron'), k = ri(rng, 1, 3), A = [a * k, b * k, c * k], s = (A[0] + A[1] + A[2]) / 2, p = s * (s - A[0]) * (s - A[1]) * (s - A[2]), area = Math.sqrt(p);
            return Number.isInteger(area) && A[2] <= 60 ? { clue: `A triangular garden has sides of ${n(A[0])} m, ${n(A[1])} m and ${n(A[2])} m. Find $s = \\frac{a + b + c}{2}$, then use $A = \\sqrt{s(s - a)(s - b)(s - c)}$ to find its area.`, ...amount(area, ' m²'), worked: `$s = \\frac{${A[0]} + ${A[1]} + ${A[2]}}{2} = ${s}$. $A = \\sqrt{${s} \\times ${s - A[0]} \\times ${s - A[1]} \\times ${s - A[2]}} = \\sqrt{${thin(p)}} = ${area}$` } : null;
        },
        function runningCost(rng) {
            const [what, W] = rc(rng, [['pool pump', 1100], ['clothes dryer', 2400], ['air conditioner', 3500], ['fan heater', 2000], ['oven', 2800], ['dehumidifier', 500]]), h = step(rng, 2, 8, 0.5), days = rc(rng, [7, 14, 30, 90]), c = ri(rng, 28, 42), E = round(W / 1000 * h * days, 3), C = E * c / 100;
            return !onEdge(C, 2) && C < 1200 ? { clue: `The ${what} in a house is rated at ${n(W / 1000)} kW and runs for ${n(h)} hours a day. Use $E = Pt$ to find the kilowatt hours used in ${n(days)} days, then find the cost at ${n(c)} cents per kilowatt hour, to the nearest cent.`, ...cashAnswer(round(C, 2)), worked: `$E = ${W / 1000} \\times ${h} \\times ${days} = ${thin(E)}$. Cost $= ${thin(E)} \\times ${c / 100} ${Math.abs(C - round(C, 2)) < 1e-9 ? '=' : '\\approx'} ${thin(round(C, 2).toFixed(2))}$` } : null;
        },
        function twoMotion(rng) {
            const u = ri(rng, 4, 20), a = step(rng, 0.5, 3, 0.5), t = ri(rng, 4, 10), v = round(u + a * t, 1), s = round((u + v) / 2 * t, 2);
            return { clue: `A car travelling at ${n(u)} m/s speeds up at ${n(a)} m/s² for ${n(t)} seconds. Use $v = u + at$ to find its final speed, then $s = \\frac{(u + v)t}{2}$ to find how far it travels.`, ...amount(s, ' m'), worked: `$v = ${u} + ${a} \\times ${t} = ${v}$. $s = \\frac{(${u} + ${v}) \\times ${t}}{2} = ${s}$` };
        },
        function slabMass(rng) {
            const l = ri(rng, 3, 9), w = ri(rng, 2, 5), mm = rc(rng, [75, 100, 120, 125, 150]), V = round(l * w * mm / 1000, 3), M = round(V * 2.4, 3), R = round(M, 1);
            return !onEdge(M, 1) && l > w ? { clue: `A concrete slab is ${n(l)} m by ${n(w)} m and ${n(mm)} mm thick. Use $V = lwh$ to find its volume in cubic metres, then $M = 2.4V$ to find its mass in tonnes, to 1 decimal place.`, ...amount(R.toFixed(1), ' t'), worked: `$V = ${l} \\times ${w} \\times ${mm / 1000} = ${V}$. $M = 2.4 \\times ${V} = ${M}${R === M ? '' : ` \\approx ${R.toFixed(1)}`}$` } : null;
        },
        function dropSpeed(rng) {
            const t = ri(rng, 2, 9), d = round(4.9 * t * t, 1), v = round(9.8 * t, 1);
            return { clue: `A rock dropped from a cliff takes $t$ seconds to fall $d = 4.9t^2$ metres, and lands at $v = 9.8t$ m/s. The cliff is ${n(d)} m high. ${rc(rng, ['How fast is the rock going when it lands?', 'Find the speed of the rock when it lands.'])}`, ...amount(v, ' m/s'), worked: `$4.9t^2 = ${d}$, so $t^2 = ${t * t}$ and $t = ${t}$. $v = 9.8 \\times ${t} = ${v}$` };
        },
        function kelvin(rng) {
            const C = 5 * ri(rng, -8, 24), F = 9 * C / 5 + 32, K = C + 273;
            return C !== 0 ? { clue: `Use $C = \\frac{5}{9}(F - 32)$ and then $K = C + 273$ to change ${n(F)}°F to kelvins.`, ...amount(K, ' K'), worked: `$C = \\frac{5}{9} \\times (${F} - 32) = \\frac{5}{9} \\times ${F - 32 < 0 ? `(${F - 32})` : F - 32} = ${C}$. $K = ${C} + 273 = ${K}$` } : null;
        },
    ],
};

// ── Change the subject ──────────────────────────────────────────────────────────
const subject = (rng, v, tex) => rc(rng, [`Make $${v}$ the subject of the formula $${tex}$.`, `Rearrange $${tex}$ to make $${v}$ the subject.`, `Change the subject of $${tex}$ to $${v}$.`]);
/** The rearrangements with no numbers of their own: [formula, new subject, result, working]. */
const rearranged = (list, tag) => function rearrange(rng) {
    const [tex, v, out, how] = rcFresh(rng, list, tag);
    return { clue: subject(rng, v, tex), ...formula(`${v} = ${out}`), worked: how };
};
const LINEAR = [
    ['V = IR', 'R', '\\frac{V}{I}', 'Divide both sides by $I$: $\\frac{V}{I} = R$'],
    ['D = ST', 'T', '\\frac{D}{S}', 'Divide both sides by $S$: $\\frac{D}{S} = T$'],
    ['C = 2\\pi r', 'r', '\\frac{C}{2\\pi}', 'Divide both sides by $2\\pi$: $\\frac{C}{2\\pi} = r$'],
    ['P = a + b + c', 'c', 'P - a - b', 'Subtract $a$ and $b$ from both sides: $P - a - b = c$'],
    ['V = lwh', 'h', '\\frac{V}{lw}', 'Divide both sides by $lw$: $\\frac{V}{lw} = h$'],
    ['M = DV', 'D', '\\frac{M}{V}', 'Divide both sides by $V$: $\\frac{M}{V} = D$'],
    ['K = C + 273', 'C', 'K - 273', 'Subtract $273$ from both sides: $K - 273 = C$'],
    ['P = S - C', 'S', 'P + C', 'Add $C$ to both sides: $P + C = S$'],
    ['I = Prn', 'P', '\\frac{I}{rn}', 'Divide both sides by $rn$: $\\frac{I}{rn} = P$'],
];
const WITH_FRACTIONS = [
    ['A = \\frac{bh}{2}', 'h', '\\frac{2A}{b}', 'Multiply both sides by $2$: $2A = bh$. Divide by $b$: $h = \\frac{2A}{b}$'],
    ['S = \\frac{D}{T}', 'T', '\\frac{D}{S}', 'Multiply both sides by $T$: $ST = D$. Divide by $S$: $T = \\frac{D}{S}$'],
    ['M = \\frac{a + b}{2}', 'b', '2M - a', 'Multiply both sides by $2$: $2M = a + b$. Subtract $a$: $b = 2M - a$'],
    ['v = u + at', 'a', '\\frac{v - u}{t}', 'Subtract $u$: $v - u = at$. Divide by $t$: $a = \\frac{v - u}{t}$'],
    ['P = 2(l + w)', 'w', '\\frac{P}{2} - l', 'Divide both sides by $2$: $\\frac{P}{2} = l + w$. Subtract $l$: $w = \\frac{P}{2} - l$'],
    ['V = \\frac{Ah}{3}', 'A', '\\frac{3V}{h}', 'Multiply both sides by $3$: $3V = Ah$. Divide by $h$: $A = \\frac{3V}{h}$'],
    ['A = \\frac{h(a + b)}{2}', 'h', '\\frac{2A}{a + b}', 'Multiply both sides by $2$: $2A = h(a + b)$. Divide by $(a + b)$: $h = \\frac{2A}{a + b}$'],
    ['F = \\frac{9C}{5} + 32', 'C', '\\frac{5(F - 32)}{9}', 'Subtract $32$: $F - 32 = \\frac{9C}{5}$. Multiply by $5$ and divide by $9$: $C = \\frac{5(F - 32)}{9}$'],
];
const SQUARES = [
    ['A = \\pi r^2', 'r', '\\sqrt{\\frac{A}{\\pi}}', 'Divide by $\\pi$: $\\frac{A}{\\pi} = r^2$. $r$ is a length, so take the positive square root: $r = \\sqrt{\\frac{A}{\\pi}}$'],
    ['V = \\pi r^2 h', 'r', '\\sqrt{\\frac{V}{\\pi h}}', 'Divide by $\\pi h$: $\\frac{V}{\\pi h} = r^2$. $r$ is a length, so take the positive square root: $r = \\sqrt{\\frac{V}{\\pi h}}$'],
    ['E = \\frac{mv^2}{2}', 'v', '\\sqrt{\\frac{2E}{m}}', 'Multiply by $2$ and divide by $m$: $\\frac{2E}{m} = v^2$. Speed is positive, so $v = \\sqrt{\\frac{2E}{m}}$'],
    ['S = 4\\pi r^2', 'r', '\\sqrt{\\frac{S}{4\\pi}}', 'Divide by $4\\pi$: $\\frac{S}{4\\pi} = r^2$. $r$ is a length, so take the positive square root: $r = \\sqrt{\\frac{S}{4\\pi}}$'],
    ['c^2 = a^2 + b^2', 'a', '\\sqrt{c^2 - b^2}', 'Subtract $b^2$: $c^2 - b^2 = a^2$. $a$ is a length, so take the positive square root: $a = \\sqrt{c^2 - b^2}$'],
];
const positive = (v) => `, where $${v} > 0$`;
const SUBJECT = {
    Easy: [
        rearranged(LINEAR, 's6 subject linear'),
        function twoSteps(rng) {
            const a = ri(rng, 2, 9), c = ri(rng, 1, 15), minus = rng() < 0.5;
            return { clue: subject(rng, 'x', `y = ${a}x ${minus ? '-' : '+'} ${c}`), ...formula(`x = \\frac{y ${minus ? '+' : '-'} ${c}}{${a}}`), worked: `${minus ? 'Add' : 'Subtract'} $${c}$: $y ${minus ? '+' : '-'} ${c} = ${a}x$. Divide by $${a}$: $x = \\frac{y ${minus ? '+' : '-'} ${c}}{${a}}$` };
        },
        function costRule(rng) {
            const c = rcFresh(rng, FEES, 's6 fees subject'), F = step(rng, ...c.F), r = step(rng, ...c.r);
            return { clue: `${c.who} charges $C = ${F} + ${r}${c.v}$ dollars for $${c.v}$ ${c.unit}. Make $${c.v}$ the subject of the formula.`, ...formula(`${c.v} = \\frac{C - ${F}}{${r}}`), worked: `Subtract $${F}$: $C - ${F} = ${r}${c.v}$. Divide by $${r}$: $${c.v} = \\frac{C - ${F}}{${r}}$` };
        },
        function whichStep(rng) {
            const a = ri(rng, 3, 9), c = ri(rng, 2, 15);
            return a === c ? null : { ...mcq(rng, `What is the first step to make $x$ the subject of $y = ${a}x + ${c}$?`, [`Subtract $${c}$ from both sides`, `Add $${c}$ to both sides`, `Multiply both sides by $${a}$`, `Subtract $${a}$ from both sides`]), worked: `$${c}$ is added last, so undo it first: $y - ${c} = ${a}x$` };
        },
        function useNew(rng) {
            const [V, I, R] = [ri(rng, 3, 12), ri(rng, 2, 9)].reduce((x, y) => [x * y, x, y]);
            return { clue: `Make $I$ the subject of $V = IR$, then find $I$ when $V = ${V}$ and $R = ${R}$.`, ...formula(`I = \\frac{V}{R} = ${I}`), worked: `Divide both sides by $R$: $I = \\frac{V}{R}$. $I = \\frac{${V}}{${R}} = ${I}$` };
        },
        function lessThan(rng) {
            const a = ri(rng, 20, 90), b = ri(rng, 2, 9), v = rc(rng, ['t', 'n', 'd']);
            return { clue: rc(rng, [`The amount left is $A = ${a} - ${b}${v}$. Write a formula for $${v}$.`, `Solve $A = ${a} - ${b}${v}$ for $${v}$.`]), ...formula(`${v} = \\frac{${a} - A}{${b}}`), worked: `Add $${b}${v}$ and subtract $A$: $${b}${v} = ${a} - A$. Divide by $${b}$: $${v} = \\frac{${a} - A}{${b}}$` };
        },
    ],
    Medium: [
        rearranged(WITH_FRACTIONS, 's6 subject fractions'),
        function overNumber(rng) {
            const a = ri(rng, 2, 9), c = ri(rng, 1, 12), minus = rng() < 0.5;
            return { clue: subject(rng, 'x', `y = \\frac{x}{${a}} ${minus ? '-' : '+'} ${c}`), ...formula(`x = ${a}(y ${minus ? '+' : '-'} ${c})`), worked: `${minus ? 'Add' : 'Subtract'} $${c}$: $y ${minus ? '+' : '-'} ${c} = \\frac{x}{${a}}$. Multiply by $${a}$: $x = ${a}(y ${minus ? '+' : '-'} ${c})$` };
        },
        function bracketOver(rng) {
            const a = ri(rng, 2, 7), b = ri(rng, 2, 9), c = ri(rng, 1, 12);
            return a !== b ? { clue: subject(rng, 'x', `y = \\frac{${a}x + ${c}}{${b}}`), ...formula(`x = \\frac{${b}y - ${c}}{${a}}`), worked: `Multiply by $${b}$: $${b}y = ${a}x + ${c}$. Subtract $${c}$, then divide by $${a}$: $x = \\frac{${b}y - ${c}}{${a}}$` } : null;
        },
        function triangleHeight(rng) {
            const b = 2 * ri(rng, 3, 12), h = ri(rng, 4, 18), A = b * h / 2;
            return { clue: `The area of a triangle is $A = \\frac{bh}{2}$. Make $h$ the subject, then find the height of a triangle with an area of ${n(A)} cm² and a base of ${n(b)} cm.`, ...amount(h, ' cm'), worked: `$2A = bh$, so $h = \\frac{2A}{b}$. $h = \\frac{2 \\times ${A}}{${b}} = ${h}$` };
        },
        function celsius(rng) {
            const C = 5 * ri(rng, 2, 20), F = 9 * C / 5 + 32;
            return { clue: `Rearrange $F = \\frac{9C}{5} + 32$ to make $C$ the subject. Use it to change ${n(F)}°F to degrees Celsius.`, ...amount(C, '°C'), worked: `$C = \\frac{5(F - 32)}{9}$. $C = \\frac{5 \\times (${F} - 32)}{9} = \\frac{${5 * (F - 32)}}{9} = ${C}$` };
        },
        function wrongLine(rng) {
            const a = ri(rng, 2, 8), c = ri(rng, 2, 12), who = pickName(rng);
            return { clue: `${who} rearranges $y = \\frac{x}{${a}} + ${c}$ and gets $x = ${a}y - ${c}$. Write the correct formula for $x$.`, ...formula(`x = ${a}(y - ${c})`), worked: `Subtract $${c}$ first: $y - ${c} = \\frac{x}{${a}}$. Multiply all of the left side by $${a}$: $x = ${a}(y - ${c})$. ${who} multiplied only $y$` };
        },
        function rateFind(rng) {
            const P = step(rng, 2000, 9000, 500), r = ri(rng, 3, 8), t = ri(rng, 2, 5), I = P * r * t / 100;
            return { clue: `Make $r$ the subject of $I = Prn$. Then find the yearly rate, {{constraint:as a percentage}}, that earns ${cash(I)} in simple interest on ${cash(P)} in ${n(t)} years.`, answer: String(r), answerDisplay: `$${r}\\%$`, worked: `$r = \\frac{I}{Pn}$. $r = \\frac{${thin(I)}}{${thin(P)} \\times ${t}} = ${r / 100}$, which is $${r}\\%$` };
        },
    ],
    Hard: [
        function squareSubject(rng) {
            const [tex, v, out, how] = rcFresh(rng, SQUARES, 's6 subject squares');
            return { clue: subject(rng, v, tex).replace(/\.$/, `${positive(v)}.`), ...formula(`${v} = ${out}`), worked: how };
        },
        function parabola(rng) {
            const a = ri(rng, 2, 9), c = ri(rng, 1, 20), minus = rng() < 0.5;
            return { clue: rc(rng, [`Make $x$ the subject of $y = ${a}x^2 ${minus ? '-' : '+'} ${c}$.`, `Rearrange $y = ${a}x^2 ${minus ? '-' : '+'} ${c}$ to make $x$ the subject. Give both square roots.`]), ...formula(`x = \\pm\\sqrt{\\frac{y ${minus ? '+' : '-'} ${c}}{${a}}}`), worked: `${minus ? 'Add' : 'Subtract'} $${c}$ and divide by $${a}$: $\\frac{y ${minus ? '+' : '-'} ${c}}{${a}} = x^2$. A square has two roots: $x = \\pm\\sqrt{\\frac{y ${minus ? '+' : '-'} ${c}}{${a}}}$` };
        },
        function fallTime(rng) {
            const t = ri(rng, 2, 8), h = 5 * ri(rng, 1, 14), H = h + 5 * t * t;
            return H <= 400 ? { clue: `The height of a falling drone is $h = ${H} - 5t^2$ metres after $t$ seconds. Make $t$ the subject, then find when the drone is ${n(h)} m high.`, ...amount(t, ' s'), worked: `$t^2 = \\frac{${H} - h}{5}$, and time is positive, so $t = \\sqrt{\\frac{${H} - h}{5}}$. $t = \\sqrt{\\frac{${H} - ${h}}{5}} = \\sqrt{${t * t}} = ${t}$` } : null;
        },
        function chooseRoot(rng) {
            const x = ri(rng, 3, 12), a = ri(rng, 2, 5), c = 5 * ri(rng, 2, 20);
            return { clue: `The cost of a square paved area is $C = ${a}0x^2 + ${c}$ dollars, where $x$ metres is the side length. Find the side length that costs ${cash(a * 10 * x * x + c)}, and say why there is only one answer.`, answer: `${x} m, a length is positive`, answerDisplay: `${n(x)} m, as a length is positive`, worked: `$x^2 = \\frac{${thin(a * 10 * x * x + c)} - ${c}}{${a}0} = ${x * x}$, so $x = ${x}$ or $x = -${x}$. A length can't be negative` };
        },
        function radius(rng) {
            const A = step(rng, 20, 400, 5), r = Math.sqrt(A / Math.PI), R = rounded(r, 1);
            return !onEdge(r, 1) ? { clue: `The area of a circle is $A = \\pi r^2$. Make $r$ the subject, then find the radius of a circular pond with an area of ${n(A)} m², to 1 decimal place.`, ...amount(R.v.toFixed(1), ' m'), worked: `$r = \\sqrt{\\frac{A}{\\pi}}$. $r = \\sqrt{\\frac{${A}}{\\pi}} \\approx ${R.v.toFixed(1)}$` } : null;
        },
        function spotSquare(rng) {
            const a = ri(rng, 2, 9), c = ri(rng, 2, 15), who = pickName(rng);
            return { ...mcq(rng, `${who} rearranges $y = ${a}x^2 + ${c}$, with $x > 0$, and gets $x = \\sqrt{\\frac{y}{${a}} - ${c}}$. What is the mistake?`, [`$${c}$ should be subtracted before dividing by $${a}$`, `$${c}$ should be added, not subtracted`, `The square root should be taken first`, `There is no mistake`]), worked: `$y - ${c} = ${a}x^2$, so $x = \\sqrt{\\frac{y - ${c}}{${a}}}$. The $${c}$ has to be divided by $${a}$ as well` };
        },
        function cylinder(rng) {
            const r = ri(rng, 2, 9), h = ri(rng, 5, 20), V = Math.round(Math.PI * r * r * h), x = Math.sqrt(V / (Math.PI * h));
            return round(x, 1) === r && !onEdge(x, 1) ? { clue: `A tin holds $V = \\pi r^2 h$ cm³. Make $r$ the subject, then find the radius of a tin that is ${n(h)} cm high and holds ${n(V)} cm³. Give your answer to the nearest centimetre.`, ...amount(r, ' cm'), worked: `$r = \\sqrt{\\frac{V}{\\pi h}}$. $r = \\sqrt{\\frac{${thin(V)}}{\\pi \\times ${h}}} \\approx ${r}$` } : null;
        },
    ],
};

// ── Worded equations ────────────────────────────────────────────────────────────
const both = (eqn, ans, unit = '') => ({ answer: `${eqn.replace(/\s+/g, '')},${ans}`, answerDisplay: `$${eqn}$, ${unit === '$' ? cash(ans) : `${n(ans)}${unit}`}` });
const equationFor = (rng) => rc(rng, ['Write an equation and solve it.', 'Form an equation and solve it.']);
const WORDED = {
    Easy: [
        function moreThan(rng) {
            const x = ri(rng, 12, 60), a = ri(rng, 7, 35), more = rng() < 0.5;
            return { clue: `${rc(rng, ['A number', 'An unknown number'])} $x$ ${more ? `plus $${a}$` : `minus $${a}$`} is $${more ? x + a : x}$. ${equationFor(rng)}`, ...both(more ? `x + ${a} = ${x + a}` : `x - ${a} = ${x}`, more ? x : x + a), worked: more ? `$x + ${a} = ${x + a}$, so $x = ${x + a} - ${a} = ${x}$` : `$x - ${a} = ${x}$, so $x = ${x} + ${a} = ${x + a}$` };
        },
        function tickets(rng) {
            const [what, p] = rc(rng, [['movie tickets', [14, 22]], ['train tickets', [6, 12]], ['concert tickets', [65, 120]], ['pool passes', [7, 9]], ['museum tickets', [15, 28]]]), c = ri(rng, ...p), k = ri(rng, 3, 9);
            return { clue: `${n(k)} ${what} cost ${cash(c * k)} altogether. Let each one cost $c$ dollars. ${equationFor(rng)}`, ...both(`${k}c = ${c * k}`, c, '$'), worked: `$${k}c = ${c * k}$, so $c = ${c * k} \\div ${k} = ${c}$` };
        },
        function shared(rng) {
            const k = ri(rng, 3, 8), s = ri(rng, 12, 45), who = rc(rng, ['friends', 'housemates', 'workers']);
            return { clue: `A bill of $b$ dollars is shared equally by ${n(k)} ${who}. Each pays ${cash(s)}. ${equationFor(rng)}`, ...both(`\\frac{b}{${k}} = ${s}`, k * s, '$'), worked: `$\\frac{b}{${k}} = ${s}$, so $b = ${s} \\times ${k} = ${k * s}$` };
        },
        function saved(rng) {
            const s = step(rng, 120, 480, 20), left = step(rng, 90, 700, 10);
            return { clue: `${pickName(rng)} spends ${cash(s)} and has ${cash(left)} left. Let $m$ dollars be the amount at the start. ${equationFor(rng)}`, ...both(`m - ${s} = ${left}`, s + left, '$'), worked: `$m - ${s} = ${left}$, so $m = ${left} + ${s} = ${thin(s + left)}$` };
        },
        function whichEquation(rng) {
            const a = ri(rng, 3, 9), b = ri(rng, 11, 30), x = ri(rng, 4, 12), t = a * x + b;
            return { ...mcq(rng, `Hiring a bike costs ${cash(b)} plus ${cash(a)} an hour. A hire of $h$ hours costs ${cash(t)}. Which equation is correct?`, [`$${a}h + ${b} = ${t}$`, `$${b}h + ${a} = ${t}$`, `$${a}h = ${t} + ${b}$`, `$${a + b}h = ${t}$`]), worked: `The hours cost $${a}h$, and the $${b}$ is added once: $${a}h + ${b} = ${t}$` };
        },
        function ages(rng) {
            const x = ri(rng, 9, 17), d = ri(rng, 22, 34), [a, b] = [pickName(rng), rc(rng, ['parent', 'aunt', 'coach'])];
            return { clue: `${a}'s ${b} is ${n(d)} years older than ${a} and is ${n(x + d)}. Let ${a} be $x$ years old. ${equationFor(rng)}`, ...both(`x + ${d} = ${x + d}`, x, ' years'), worked: `$x + ${d} = ${x + d}$, so $x = ${x + d} - ${d} = ${x}$` };
        },
    ],
    Medium: [
        function hireTime(rng) {
            const c = rcFresh(rng, FEES, 's6 fees worded'), F = step(rng, ...c.F), r = step(rng, ...c.r), x = ri(rng, Math.ceil(c.n[0]), c.n[1]), t = F + r * x;
            return { clue: `${c.who} charges a fee of ${cash(F)} plus ${cash(r)} for each of $${c.v}$ ${c.unit}. The bill is ${cash(t)}. ${rc(rng, [`Form an equation and find $${c.v}$.`, `Write an equation and solve it to find the number of ${c.unit}.`])}`, ...both(`${F} + ${r}${c.v} = ${t}`, x, ` ${c.unit}`), worked: `$${F} + ${r}${c.v} = ${thin(t)}$, so $${r}${c.v} = ${thin(t - F)}$ and $${c.v} = ${thin(t - F)} \\div ${r} = ${x}$` };
        },
        function paddock(rng) {
            const w = ri(rng, 12, 60), d = ri(rng, 5, 40), P = 2 * (2 * w + d), what = rc(rng, ['paddock', 'sports field', 'car park', 'garden']);
            return { clue: `A rectangular ${what} is ${n(d)} m longer than it is wide, and its perimeter is ${n(P)} m. Let the width be $w$ metres. Form an equation and find the width.`, ...both(`4w + ${2 * d} = ${P}`, w, ' m'), worked: `$2w + 2(w + ${d}) = ${P}$, so $4w + ${2 * d} = ${P}$, $4w = ${P - 2 * d}$ and $w = ${w}$` };
        },
        function consecutive(rng) {
            const x = ri(rng, 12, 80), k = rc(rng, [3, 4]), s = k === 3 ? 3 * x + 3 : 4 * x + 6;
            return { clue: `The sum of ${k === 3 ? 'three' : 'four'} consecutive whole numbers is ${n(s)}. Let the smallest be $x$. ${rc(rng, ['Form an equation and find the smallest number.', 'Write an equation, then solve it to find the smallest number.'])}`, ...both(`${k}x + ${k === 3 ? 3 : 6} = ${s}`, x), worked: `$x + (x + 1) + (x + 2)${k === 4 ? ' + (x + 3)' : ''} = ${s}$, so $${k}x + ${k === 3 ? 3 : 6} = ${s}$, $${k}x = ${s - (k === 3 ? 3 : 6)}$ and $x = ${x}$` };
        },
        function twoPay(rng) {
            const x = step(rng, 120, 480, 5), d = step(rng, 25, 140, 5), T = 2 * x + d, [a, b] = [pickName(rng), pickName(rng)];
            return a !== b ? { clue: `${a} and ${b} earn ${cash(T)} between them. ${b} earns ${cash(d)} more than ${a}. Let ${a} earn $x$ dollars. Form an equation and find what ${a} earns.`, ...both(`2x + ${d} = ${T}`, x, '$'), worked: `$x + (x + ${d}) = ${thin(T)}$, so $2x = ${thin(T - d)}$ and $x = ${thin(x)}$` } : null;
        },
        function triangleAngles(rng) {
            const x = ri(rng, 15, 40), a = rc(rng, [2, 3]), b = 180 - x - a * x;
            return b >= 20 && b <= 120 ? { clue: `The angles of a triangle are $x$°, $${a}x$° and ${n(b)}°. Form an equation and find $x$.`, ...both(`${a + 1}x + ${b} = 180`, x), worked: `$x + ${a}x + ${b} = 180$, so $${a + 1}x = ${180 - b}$ and $x = ${x}$` } : null;
        },
        function fromTheMean(rng) {
            const list = [ri(rng, 55, 90), ri(rng, 55, 90), ri(rng, 55, 90)], m = ri(rng, 65, 85), x = 4 * m - list[0] - list[1] - list[2];
            return x >= 45 && x <= 100 ? { clue: `${pickName(rng)} scores $${list.join('$, $')}$ and $x$ in four tests, with a mean of ${n(m)}. Write an equation and find $x$.`, ...both(`\\frac{${list[0] + list[1] + list[2]} + x}{4} = ${m}`, x), worked: `$\\frac{${list[0] + list[1] + list[2]} + x}{4} = ${m}$, so $${list[0] + list[1] + list[2]} + x = ${4 * m}$ and $x = ${x}$` } : null;
        },
        function removed(rng) {
            const [what, u, T, r] = rc(rng, [['A tank', 'L', [400, 900, 50], [15, 45, 5]], ['A roll of cable', 'm', [100, 300, 10], [4, 12, 1]], ['A bag of dog food', 'g', [8000, 15000, 500], [250, 450, 50]]]), a = step(rng, ...T), b = step(rng, ...r), x = ri(rng, 5, 18), left = a - b * x;
            return left > 0 ? { clue: `${what} has ${n(a)} ${u} in it, and ${n(b)} ${u} is used each day. After $d$ days ${n(left)} ${u} is left. Form an equation and find $d$.`, ...both(`${thin(a)} - ${b}d = ${thin(left)}`, x, ' days'), worked: `$${thin(a)} - ${b}d = ${thin(left)}$, so $${b}d = ${thin(a - left)}$ and $d = ${thin(a - left)} \\div ${b} = ${x}$` } : null;
        },
    ],
    Hard: [
        function sameCost(rng) {
            const x = ri(rng, 4, 15), [r1, r2] = [ri(rng, 14, 30), ri(rng, 6, 13)], F1 = 5 * ri(rng, 2, 8), F2 = F1 + (r1 - r2) * x, what = rc(rng, [['gyms', 'visits', 'visit'], ['kayak hire shops', 'hours', 'hour'], ['music apps', 'months', 'month'], ['parking stations', 'days', 'day']]);
            return F2 <= 240 ? { clue: `Two ${what[0]} have different prices. A charges ${cash(F1)} plus ${cash(r1)} per ${what[2]}, and B charges ${cash(F2)} plus ${cash(r2)} per ${what[2]}. For how many ${what[1]} do they cost the same, and which is cheaper after that?`, answer: `${x}, B`, answerDisplay: `${n(x)} ${what[1]}, then B`, worked: `$${F1} + ${r1}x = ${F2} + ${r2}x$, so $${r1 - r2}x = ${F2 - F1}$ and $x = ${x}$. After that B is cheaper, because it charges less per ${what[2]}` } : null;
        },
        function mostUnder(rng) {
            const c = rcFresh(rng, [{ what: 'a party at a bowling alley', F: [60, 120, 10], r: [16, 27, 1], u: 'guests', one: 'guest' }, { what: 'a school bus trip', F: [250, 420, 10], r: [13, 24, 1], u: 'students', one: 'student' }, { what: 'a team dinner', F: [50, 110, 10], r: [28, 46, 1], u: 'people', one: 'person' }], 's6 budget'), F = step(rng, ...c.F), r = step(rng, ...c.r), B = step(rng, 400, 900, 50), x = (B - F) / r, k = Math.floor(x);
            return !Number.isInteger(x) && k >= 5 && x - k > 0.05 && k + 1 - x > 0.05 ? { clue: `The cost of ${c.what} is ${cash(F)} plus ${cash(r)} per ${c.one}. The budget is ${cash(B)}. Solve an equation to find the greatest number of ${c.u} it pays for.`, ...amount(k, ` ${c.u}`), worked: `$${F} + ${r}x = ${B}$, so $${r}x = ${B - F}$ and $x \\approx ${round(x, 2)}$. The number of ${c.u} is whole and the budget can't be passed, so round down to $${k}$` } : null;
        },
        function howManyBuses(rng) {
            const s = rc(rng, [45, 48, 52, 57]), t = ri(rng, 6, 14), P = ri(rng, 180, 420), x = (P + t) / s, k = Math.ceil(x);
            return !Number.isInteger(x) ? { clue: `A school hires $b$ buses with ${n(s)} seats each for ${n(P)} students and ${n(t)} teachers. Solve an equation for $b$, then say how many buses are needed.`, ...amount(k, ' buses'), worked: `$${s}b = ${P} + ${t} = ${P + t}$, so $b = ${P + t} \\div ${s} ${eq(x, round(x, 2))} ${round(x, 2)}$. $${k - 1}$ buses would leave people behind, so $${k}$ are needed` } : null;
        },
        function coins(rng) {
            const x = ri(rng, 8, 40), y = ri(rng, 8, 40), N = x + y, T = 2 * x + y;
            return x !== y ? { clue: `A jar holds ${n(N)} coins, all $\\$1$ and $\\$2$, worth ${cash(T)} altogether. Let there be $x$ two-dollar coins. Form an equation and find how many of each coin there are.`, answer: `${x} two-dollar, ${y} one-dollar`, answerDisplay: `${n(x)} of $\\$2$ and ${n(y)} of $\\$1$`, worked: `$2x + (${N} - x) = ${T}$, so $x + ${N} = ${T}$ and $x = ${x}$. The others are $${N} - ${x} = ${y}$` } : null;
        },
        function agesLater(rng) {
            const k = rc(rng, [2, 3]), later = ri(rng, 3, 12), c = ri(rng, 4, 14), p = k * (c + later) - later, [a] = [pickName(rng)];
            return p >= 26 && p <= 60 && p - c >= 20 && p - c <= 42 ? { clue: `${a} is ${n(c)} and ${a}'s parent is ${n(p)}. Form an equation to find in how many years the parent will be ${k === 2 ? 'twice' : 'three times'} as old as ${a}.`, ...amount(later, ' years'), worked: `$${p} + x = ${k}(${c} + x)$, so $${p} + x = ${k * c} + ${k}x$, $${k === 2 ? '' : 2}x = ${p - k * c}$ and $x = ${later}$` } : null;
        },
        function breakEven(rng) {
            const [what, c, p] = rc(rng, [['candles', [4, 7], [12, 18]], ['cupcakes', [1, 2], [4, 6]], ['T-shirts', [9, 14], [25, 35]], ['plants', [3, 5], [9, 14]]]), a = ri(rng, ...c), b = ri(rng, ...p), x = ri(rng, 12, 60), F = (b - a) * x;
            return F >= 60 && F <= 900 ? { clue: `A market stall costs ${cash(F)} to rent. Its ${what} cost ${cash(a)} each to make and sell for ${cash(b)}. Write an equation for the number of ${what} that must be sold to break even, solve it, and say what happens if fewer are sold.`, answer: `${x}, a loss if fewer`, answerDisplay: `${n(x)} ${what}; fewer means a loss`, worked: `Costs equal income: $${F} + ${a}x = ${b}x$, so $${b - a}x = ${F}$ and $x = ${x}$. With fewer sold the costs are greater than the income` } : null;
        },
        function impossible(rng) {
            const a = rc(rng, [4, 5, 8]), b = ri(rng, 3, 9), k = ri(rng, 6, 20), t = a * k + b + rc(rng, [1, 2, 3]), x = (t - b) / a;
            return !Number.isInteger(x) ? { clue: `${pickName(rng)} says a box of $x$ pens at ${cash(a)} each plus ${cash(b)} postage cost exactly ${cash(t)}. Solve an equation for $x$ and explain why this can't be right.`, answer: 'x is not whole', answerDisplay: `$x = ${round(x, 2)}$, not a whole number`, worked: `$${a}x + ${b} = ${t}$, so $${a}x = ${t - b}$ and $x = ${round(x, 2)}$. The number of pens has to be whole` } : null;
        },
    ],
};

export const FORMULA_KINDS = { substitute: SUBSTITUTE, subject: SUBJECT, worded: WORDED };
