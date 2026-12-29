// generators/topics/senior/std11Driving.js — Year 11 Standard, Formulas and equations (MST-11-01):
// speed, distance, time and stopping distance, blood alcohol content (BAC), and medication dosage.
// The formulas are the ones in the syllabus: stopping distance = reaction distance + braking distance,
// BAC = (10N − 7.5H) ÷ (6.8M or 5.5M), hours to zero = BAC ÷ 0.015, and Fried's, Young's and Clark's rules.
// BAC and dosage questions are plain calculations with the formula printed. Their ops carry a `note`
// (generators/subOps.js) that says so in the top margin of the sheet.
//   Easy   — put the numbers into the named formula
//   Medium — change a unit or choose the formula first
//   Hard   — two results compared, a value worked back to, or a judgement about the model

import { mcq, pickName, rc, rcFresh, ri, round } from '../../genUtils.js';
import { capitalise } from '../../shared/number.js';
import { amount, clock, eq, hoursMinutes, n, onEdge, rounded, say, step, table } from '../../shared/senior.js';

// ── Speed, distance, time and stopping distance ─────────────────────────────────
const TRIPS = [
    { who: 'A train', v: [60, 140, 5] }, { who: 'A car', v: [50, 110, 5] }, { who: 'A coach', v: [60, 100, 5] },
    { who: 'A cyclist', v: [14, 30, 1] }, { who: 'A truck', v: [55, 95, 5] }, { who: 'A ferry', v: [20, 45, 5] },
];
const trip = (rng) => { const c = rcFresh(rng, TRIPS, 's6 trips'); return { ...c, v: step(rng, ...c.v) }; };
/** A usual braking distance on a dry road for a speed in km/h (about v² ÷ 160), to the nearest metre. */
const braking = (v, wet = 1) => Math.round(v * v / 160 * wet);

const SPEED = {
    Easy: [
        function findSpeed(rng) {
            const c = trip(rng), t = rc(rng, [2, 3, 4, 5]);
            return { clue: `${c.who} travels ${n(c.v * t)} km in ${n(t)} hours. ${rc(rng, ['Find its average speed.', 'What is its average speed?'])}`, ...amount(c.v, ' km/h'), worked: `Speed $= \\frac{\\text{distance}}{\\text{time}} = \\frac{${c.v * t}}{${t}} = ${c.v}$ km/h` };
        },
        function findDistance(rng) {
            const c = trip(rng), t = rc(rng, [1.5, 2, 2.5, 3, 3.5, 4]);
            return { clue: `${c.who} travels at an average of ${n(c.v)} km/h for ${n(t)} hours. ${rc(rng, ['How far does it go?', 'Find the distance.'])}`, ...amount(c.v * t, ' km'), worked: `Distance $=$ speed $\\times$ time. $${c.v} \\times ${t} = ${c.v * t}$ km` };
        },
        function findTime(rng) {
            const c = trip(rng), t = rc(rng, [2, 2.5, 3, 3.5, 4, 5]);
            return { clue: `How long does it take to travel ${n(c.v * t)} km at an average speed of ${n(c.v)} km/h?`, ...amount(t, ' hours'), worked: `Time $= \\frac{\\text{distance}}{\\text{speed}} = \\frac{${c.v * t}}{${c.v}} = ${t}$ hours` };
        },
        function stopping(rng) {
            const v = step(rng, 40, 110, 10), r = Math.round(v / 3.6 * step(rng, 0.8, 1.5, 0.1)), b = braking(v);
            return { clue: `At ${n(v)} km/h a driver travels ${n(r)} m before braking and ${n(b)} m while braking. ${rc(rng, ['Find the stopping distance.', 'What is the total stopping distance?'])}`, ...amount(r + b, ' m'), worked: `Stopping distance $=$ reaction distance $+$ braking distance. $${r} + ${b} = ${r + b}$ m` };
        },
        function reaction(rng) {
            const v = ri(rng, 8, 30), t = step(rng, 0.6, 1.8, 0.2), d = round(v * t, 1);
            return { clue: `A driver takes ${n(t)} seconds to react. The car is moving at ${n(v)} m/s. How far does it travel in that time?`, ...amount(d, ' m'), worked: `Distance $=$ speed $\\times$ time. $${v} \\times ${t} = ${d}$ m` };
        },
        function brakingLeft(rng) {
            const v = step(rng, 50, 110, 10), r = Math.round(v / 3.6 * step(rng, 0.8, 1.5, 0.1)), b = braking(v);
            return { clue: `The stopping distance of a car is ${n(r + b)} m. Its reaction distance is ${n(r)} m. Find the braking distance.`, ...amount(b, ' m'), worked: `Braking distance $=$ stopping distance $-$ reaction distance. $${r + b} - ${r} = ${b}$ m` };
        },
    ],
    Medium: [
        function reactionKmh(rng) {
            const v = step(rng, 40, 110, 10), t = step(rng, 0.7, 2, 0.1), d = v / 3.6 * t, R = rounded(d, 1);
            return !onEdge(d, 1) ? { clue: `A car is travelling at ${n(v)} km/h when a kangaroo jumps out. The driver takes ${n(t)} seconds to brake. How far does the car go in that time? Give your answer to 1 decimal place.`, ...amount(R.v.toFixed(1), ' m'), worked: `Change km/h to m/s by dividing by $3.6$. $\\frac{${v}}{3.6} \\times ${t} ${R.eq} ${R.v.toFixed(1)}$ m` } : null;
        },
        function toKmh(rng) {
            const [who, lo, hi] = rc(rng, [['A sprinter', 8, 10], ['A greyhound', 15, 19], ['A cheetah', 25, 30], ['A racing cyclist', 11, 17]]), t = ri(rng, 5, 12), v = step(rng, lo, hi, 0.5), d = v * t;
            return { clue: `${who} covers ${n(d)} m in ${n(t)} seconds. Find the average speed in km/h.`, ...amount(round(v * 3.6, 1), ' km/h'), worked: `$${d} \\div ${t} = ${v}$ m/s. Multiply by $3.6$ for km/h: $${v} \\times 3.6 = ${round(v * 3.6, 1)}$` };
        },
        function hoursAndMinutes(rng) {
            const c = trip(rng), m = 5 * ri(rng, 13, 55), d = c.v * m / 60;
            return Number.isInteger(d) && m % 60 ? { clue: `${c.who} covers ${n(d)} km at an average speed of ${n(c.v)} km/h. How long does the trip take, in hours and minutes?`, answer: `${Math.floor(m / 60)} h ${m % 60} min`, answerDisplay: hoursMinutes(m), worked: `$${d} \\div ${c.v} \\times 60 = ${m}$ minutes, which is ${hoursMinutes(m)}` } : null;
        },
        function fromMinutes(rng) {
            const c = trip(rng), m = rc(rng, [12, 15, 20, 24, 36, 40, 45, 48, 75, 80, 90, 105]), d = c.v * m / 60;
            return Number.isInteger(d) && d > 4 ? { clue: `${c.who} takes ${n(m)} minutes to travel ${n(d)} km. ${rc(rng, ['Find its average speed in km/h.', 'Calculate its average speed in kilometres per hour.'])}`, ...amount(c.v, ' km/h'), worked: `$${m}$ minutes is $\\frac{${m}}{60}$ of an hour. $${d} \\div \\frac{${m}}{60} = ${c.v}$ km/h` } : null;
        },
        function wholeStop(rng) {
            const v = step(rng, 40, 110, 10), t = step(rng, 0.8, 2, 0.1), b = braking(v, rc(rng, [1, 1.4])), d = v / 3.6 * t + b;
            return !onEdge(d, 0) ? { clue: `A car travels at ${n(v)} km/h. The driver's reaction time is ${n(t)} seconds and the braking distance is ${n(b)} m. Find the stopping distance to the nearest metre.`, ...amount(Math.round(d), ' m'), worked: `Reaction distance $= \\frac{${v}}{3.6} \\times ${t} ${eq(v / 3.6 * t, round(v / 3.6 * t, 2))} ${round(v / 3.6 * t, 2)}$ m. $${round(v / 3.6 * t, 2)} + ${b} ${eq(round(v / 3.6 * t, 2) + b, Math.round(d))} ${Math.round(d)}$ m` } : null;
        },
        function arrival(rng) {
            const c = trip(rng), m = 5 * ri(rng, 10, 48), d = c.v * m / 60, start = 60 * ri(rng, 6, 15) + 5 * ri(rng, 0, 11);
            return Number.isInteger(d) ? { clue: `${c.who} leaves at ${clock(start)} and averages ${n(c.v)} km/h over ${n(d)} km. At what time does it arrive?`, ...say(clock(start + m)), answer: clock(start + m).replace(/\$/g, ''), worked: `$${d} \\div ${c.v} \\times 60 = ${m}$ minutes, which is ${hoursMinutes(m)} after ${clock(start)}` } : null;
        },
    ],
    Hard: [
        function twoDrivers(rng) {
            const v = step(rng, 50, 110, 10), t1 = step(rng, 0.7, 1.1, 0.1), t2 = round(t1 + step(rng, 0.5, 1.6, 0.1), 1), d = v / 3.6 * (t2 - t1), [a, b] = [pickName(rng), pickName(rng)];
            return a !== b && !onEdge(d, 1) ? { clue: `${a} and ${b} each drive at ${n(v)} km/h in the same kind of car. ${a}'s reaction time is ${n(t1)} s. ${b} is looking at a phone and takes ${n(t2)} s. How much longer is ${b}'s stopping distance, to 1 decimal place?`, ...amount(round(d, 1).toFixed(1), ' m'), worked: `The braking distances are equal, so only the reaction times matter. $${t2} - ${t1} = ${round(t2 - t1, 1)}$ s, and $\\frac{${v}}{3.6} \\times ${round(t2 - t1, 1)} ${eq(d, round(d, 1))} ${round(d, 1).toFixed(1)}$ m` } : null;
        },
        function willItStop(rng) {
            const v = step(rng, 50, 100, 10), t = step(rng, 1, 2, 0.1), b = braking(v), s = v / 3.6 * t + b, gap = Math.round(s) + rc(rng, [-1, 1]) * ri(rng, 3, 14), ok = s < gap, diff = Math.abs(gap - Math.round(s));
            return !onEdge(s, 0) ? { clue: `A driver at ${n(v)} km/h sees a fallen tree ${n(gap)} m ahead. The reaction time is ${n(t)} s and the braking distance is ${n(b)} m. Does the car stop in time? Give the distance to spare or the distance short, to the nearest metre.`, answer: `${ok ? 'Yes' : 'No'}, ${diff} m`, answerDisplay: `${ok ? 'Yes' : 'No'}, ${n(diff)} m ${ok ? 'to spare' : 'short'}`, worked: `$\\frac{${v}}{3.6} \\times ${t} + ${b} ${eq(s, Math.round(s))} ${Math.round(s)}$ m to stop. $${Math.max(gap, Math.round(s))} - ${Math.min(gap, Math.round(s))} = ${diff}$ m ${ok ? 'to spare' : 'too far'}` } : null;
        },
        function reactionBack(rng) {
            const u = ri(rng, 12, 30), t = step(rng, 0.8, 2.2, 0.1), v = round(u * 3.6, 1), b = braking(v), s = round(u * t + b, 1);
            return Number.isInteger(v) ? { clue: `A car travelling at ${n(v)} km/h stops in ${n(s)} m. The braking distance is ${n(b)} m. Find the driver's reaction time.`, ...amount(t, ' s'), worked: `Reaction distance $= ${s} - ${b} = ${round(s - b, 1)}$ m, and $${v} \\div 3.6 = ${u}$ m/s. $${round(s - b, 1)} \\div ${u} = ${t}$ s` } : null;
        },
        function twoLegs(rng) {
            const c = trip(rng), v1 = c.v, v2 = step(rng, ...TRIPS.find(x => x.who === c.who).v), t1 = rc(rng, [1.5, 2, 2.5, 3]), t2 = rc(rng, [0.5, 1.5, 2]), D = v1 * t1 + v2 * t2, avg = D / (t1 + t2);
            return v1 !== v2 && !onEdge(avg, 1) ? { clue: `${c.who} travels for ${n(t1)} hours at ${n(v1)} km/h and then for ${n(t2)} hours at ${n(v2)} km/h. Find its average speed for the whole trip, to 1 decimal place.`, ...amount(round(avg, 1).toFixed(1), ' km/h'), worked: `Total distance $= ${v1} \\times ${t1} + ${v2} \\times ${t2} = ${round(D, 1)}$ km. Total time $= ${t1 + t2}$ h. $${round(D, 1)} \\div ${t1 + t2} ${eq(avg, round(avg, 1))} ${round(avg, 1).toFixed(1)}$ km/h` } : null;
        },
        function camera(rng) {
            const limit = rc(rng, [80, 90, 100, 110]), m = ri(rng, 12, 40), over = rng() < 0.6 ? ri(rng, 3, 14) : -ri(rng, 2, 8), d = round((limit + over) * m / 60, 1), v = d / m * 60;
            return !onEdge(v, 0) && Math.round(v) !== limit ? { clue: `Two cameras on a highway are ${n(d)} km apart. A truck passes the second one ${n(m)} minutes after the first. The limit is ${n(limit)} km/h. Find the truck's average speed to the nearest km/h, and say whether it was over the limit.`, answer: `${Math.round(v)} km/h, ${v > limit ? 'yes' : 'no'}`, answerDisplay: `${n(Math.round(v))} km/h, ${v > limit ? 'over' : 'not over'} the limit`, worked: `$${d} \\div ${m} \\times 60 ${eq(v, Math.round(v))} ${Math.round(v)}$ km/h, which is ${v > limit ? 'more' : 'less'} than $${limit}$ km/h` } : null;
        },
        function twoSpeeds(rng) {
            const v = step(rng, 40, 80, 10), w = v + rc(rng, [10, 20, 30]), f = (x) => 5 * x / 18 + x * x / 170, d = Math.round(f(w)) - Math.round(f(v));
            return !onEdge(f(v), 0) && !onEdge(f(w), 0) && Math.round(f(w) - f(v)) === d ? { clue: `The stopping distance of a car is $d = \\frac{5V}{18} + \\frac{V^2}{170}$ metres at $V$ km/h, with a reaction time of $1$ second. How much further does it take to stop at ${n(w)} km/h than at ${n(v)} km/h, to the nearest metre?`, ...amount(d, ' m'), worked: `At $${w}$: $\\frac{5 \\times ${w}}{18} + \\frac{${w}^2}{170} \\approx ${Math.round(f(w))}$ m. At $${v}$: $\\frac{5 \\times ${v}}{18} + \\frac{${v}^2}{170} \\approx ${Math.round(f(v))}$ m. $${Math.round(f(w))} - ${Math.round(f(v))} = ${d}$ m` } : null;
        },
        function restStop(rng) {
            const v = step(rng, 70, 105, 5), m = 5 * ri(rng, 30, 66), d = v * m / 60, rest = rc(rng, [15, 20, 30, 45]), arrive = 60 * ri(rng, 13, 19) + 5 * ri(rng, 0, 11);
            return Number.isInteger(d) ? { clue: `A family has to drive ${n(d)} km and arrive by ${clock(arrive)}. They will average ${n(v)} km/h and stop once for ${n(rest)} minutes. What is the latest time they can leave?`, ...say(clock(arrive - m - rest)), answer: clock(arrive - m - rest).replace(/\$/g, ''), worked: `Driving takes $${d} \\div ${v} \\times 60 = ${m}$ minutes. With the stop, $${m} + ${rest} = ${m + rest}$ minutes, which is ${hoursMinutes(m + rest)} before ${clock(arrive)}` } : null;
        },
    ],
};

// ── Blood alcohol content ───────────────────────────────────────────────────────
const SEX = { male: { k: 6.8, kg: [62, 110] }, female: { k: 5.5, kg: [50, 95] } };
const bacTex = (k) => `\\text{BAC} = \\frac{10N - 7.5H}{${k}M}`;
const BOTH_BAC = 'The BAC formulas are:\nMale: $\\frac{10N - 7.5H}{6.8M}$\nFemale: $\\frac{10N - 7.5H}{5.5M}$\n';
const MEANS = 'where $N$ is standard drinks, $H$ is hours of drinking and $M$ is mass in kilograms';
/** An adult, what they had and their estimated BAC, between 0.01 and 0.15 and clear of a rounding edge. */
function drinker(rng, { whole = true } = {}) {
    const sex = rc(rng, ['male', 'female']), { k, kg } = SEX[sex], M = ri(rng, ...kg), N = whole ? ri(rng, 2, 8) : step(rng, 2.2, 8.4, 0.2), H = ri(rng, 1, 5), top = 10 * N - 7.5 * H, b = top / (k * M);
    return b > 0.012 && b < 0.15 && !onEdge(b, 3) && round(top, 1) === top ? { sex, k, M, N, H, b, B: round(b, 3), sub: `\\frac{10 \\times ${N} - 7.5 \\times ${H}}{${k} \\times ${M}}` } : null;
}
const three = (v) => round(v, 3).toFixed(3);
const drinks = (d) => `${n(d.N)} standard drinks in ${n(d.H)} hour${d.H === 1 ? '' : 's'}`;

const single = (s) => s.replace(/^glasses/, 'glass').replace(/^(\w+[^s])s /, '$1 ');
const serves = (k, s) => `${n(k)} ${k === 1 ? single(s) : s}`;

const BAC = {
    Easy: [
        function direct(rng) {
            const d = drinker(rng);
            return d && { clue: `Use $${bacTex(d.k)}$, ${MEANS}, to estimate the BAC of a ${d.sex} weighing ${n(d.M)} kg after ${drinks(d)}. Give your answer to 3 decimal places.`, ...amount(three(d.b)), worked: `$\\text{BAC} = ${d.sub} \\approx ${three(d.b)}$` };
        },
        function givenLetters(rng) {
            const d = drinker(rng);
            return d && { clue: `Find the BAC when $N = ${d.N}$, $H = ${d.H}$ and $M = ${d.M}$, using the formula for ${d.sex}s, $${bacTex(d.k)}$. Give your answer to 3 decimal places.`, ...amount(three(d.b)), worked: `$\\text{BAC} = ${d.sub} \\approx ${three(d.b)}$` };
        },
        function toZero(rng) {
            const B = step(rng, 0.03, 0.12, 0.003), t = round(B / 0.015, 1);
            return round(t * 0.015, 5) === round(B, 5) ? { clue: `The time for a BAC to return to zero is $T = \\frac{\\text{BAC}}{0.015}$ hours. ${rc(rng, [`Find the time for a BAC of $${three(B)}$.`, `How long does a BAC of $${three(B)}$ take?`])}`, ...amount(t, ' hours'), worked: `$\\frac{${three(B)}}{0.015} = ${t}$ hours` } : null;
        },
        function countDrinks(rng) {
            const items = rcFresh(rng, [[['schooners of beer', 1.6], ['glasses of wine', 1.5]], [['cans of cider', 1.4], ['nips of spirits', 1]], [['bottles of light beer', 0.8], ['glasses of wine', 1.5]], [['cans of beer', 1.4], ['schooners of beer', 1.6]]], 's6 drinks'), a = ri(rng, 1, 4), b = ri(rng, 1, 3), N = round(a * items[0][1] + b * items[1][1], 1);
            return { clue: `The table shows the standard drinks in one serve. Find the value of $N$ for ${serves(a, items[0][0])} and ${serves(b, items[1][0])}.`, ...amount(N), worked: `$${a} \\times ${items[0][1]} + ${b} \\times ${items[1][1]} = ${N}$`, diagram: table(['Serve', 'Standard drinks'], items.map(([s, v]) => [capitalise(single(s)), v])) };
        },
        function hoursFrom(rng) {
            const s = 30 * ri(rng, 35, 42), h = ri(rng, 2, 6);
            return { clue: `In the BAC formula $${bacTex(rc(rng, [6.8, 5.5]))}$, $H$ is the number of hours spent drinking. What is $H$ for a party from ${clock(s)} to ${clock(s + 60 * h)}?`, ...amount(h), worked: `From ${clock(s)} to ${clock(s + 60 * h)} is $${h}$ hours` };
        },
        function overLimit(rng) {
            const a = step(rng, 0.021, 0.049, 0.002), b = step(rng, 0.052, 0.098, 0.002), v = rng() < 0.5 ? a : b;
            return { clue: `The BAC limit for a driver on a full licence is $0.05$. A driver's estimated BAC is $${three(v)}$. Is it over the limit, and by how much?`, answer: `${v > 0.05 ? 'Yes' : 'No'}, ${three(Math.abs(v - 0.05))}`, answerDisplay: v > 0.05 ? `Yes, by $${three(v - 0.05)}$` : `No, it is $${three(0.05 - v)}$ under`, worked: v > 0.05 ? `$${three(v)} - 0.05 = ${three(v - 0.05)}$ over` : `$0.05 - ${three(v)} = ${three(0.05 - v)}$ under` };
        },
    ],
    Medium: [
        function hoursToZero(rng) {
            const d = drinker(rng), t = d && d.b / 0.015;
            return d && !onEdge(t, 1) && round(d.B / 0.015, 1) === round(t, 1) ? { clue: `For ${d.sex}s, $${bacTex(d.k)}$. Estimate the BAC of a ${d.sex} weighing ${n(d.M)} kg after ${drinks(d)}, then divide by $0.015$ to find how many hours it takes to reach zero. Give your answer to 1 decimal place.`, ...amount(round(t, 1).toFixed(1), ' hours'), worked: `$\\text{BAC} = ${d.sub} \\approx ${three(d.b)}$. $\\frac{${three(d.b)}}{0.015} ${eq(d.B / 0.015, round(t, 1))} ${round(t, 1).toFixed(1)}$ hours` } : null;
        },
        function partDrinks(rng) {
            const d = drinker(rng, { whole: false }), kind = rc(rng, [['cans', 1.4], ['schooners', 1.6], ['glasses of wine', 1.5]]), c = ri(rng, 2, 5), N = round(c * kind[1], 1), b = d && (10 * N - 7.5 * d.H) / (d.k * d.M);
            return d && b > 0.012 && b < 0.15 && !onEdge(b, 3) ? { clue: `A ${d.sex} weighing ${n(d.M)} kg has ${n(c)} ${kind[0]} of ${n(kind[1])} standard drinks each in ${n(d.H)} hour${d.H === 1 ? '' : 's'}. Use $${bacTex(d.k)}$ to estimate the BAC to 3 decimal places.`.replace('glasses of wine of', 'glasses of wine at'), ...amount(three(b)), worked: `$N = ${c} \\times ${kind[1]} = ${N}$. $\\text{BAC} = \\frac{10 \\times ${N} - 7.5 \\times ${d.H}}{${d.k} \\times ${d.M}} \\approx ${three(b)}$` } : null;
        },
        function chooseFormula(rng) {
            const d = drinker(rng), o = d && (d.sex === 'male' ? 5.5 : 6.8);
            return d && { clue: `${BOTH_BAC}A ${d.sex} weighing ${n(d.M)} kg has ${drinks(d)}. Is the estimated BAC over $0.05$? Give the BAC to 3 decimal places.`, answer: `${three(d.b)}, ${d.B > 0.05 ? 'yes' : 'no'}`, answerDisplay: `$${three(d.b)}$, ${d.B > 0.05 ? 'over' : 'not over'}`, worked: `Use $${d.k}M$, not $${o}M$. $\\text{BAC} = ${d.sub} \\approx ${three(d.b)}$` };
        },
        function clockZero(rng) {
            const t = step(rng, 2, 7, 0.2), B = round(t * 0.015, 3), stop = 30 * ri(rng, 42, 47), m = Math.round(t * 60);
            return round(B / 0.015, 1) === t && B >= 0.03 ? { clue: `${rc(rng, ['At', 'When drinking stops at'])} ${clock(stop)} an adult has a BAC of $${three(B)}$. It falls by $0.015$ each hour. At what time does it reach zero?`, ...say(clock(stop + m)), answer: clock(stop + m).replace(/\$/g, ''), worked: `$${three(B)} \\div 0.015 = ${t}$ hours, which is ${hoursMinutes(m)} after ${clock(stop)}` } : null;
        },
        function sameDrinks(rng) {
            const M = ri(rng, 58, 90), N = ri(rng, 3, 6), H = ri(rng, 1, 3), t = 10 * N - 7.5 * H, a = t / (5.5 * M), b = t / (6.8 * M);
            return b > 0.02 && a < 0.14 && !onEdge(a, 3) && !onEdge(b, 3) ? { clue: `${BOTH_BAC}A male and a female, each ${n(M)} kg, have ${n(N)} standard drinks in ${n(H)} hour${H === 1 ? '' : 's'}. Find both estimates to 3 decimal places.`, answer: `male ${three(b)}, female ${three(a)}`, answerDisplay: `Male $${three(b)}$, female $${three(a)}$`, worked: `$10 \\times ${N} - 7.5 \\times ${H} = ${t}$. Male: $\\frac{${t}}{6.8 \\times ${M}} \\approx ${three(b)}$. Female: $\\frac{${t}}{5.5 \\times ${M}} \\approx ${three(a)}$` } : null;
        },
        function untilLegal(rng) {
            const t = step(rng, 1, 5, 0.2), B = round(0.05 + t * 0.015, 3);
            return round((B - 0.05) / 0.015, 1) === t ? { clue: `An adult's estimated BAC is $${three(B)}$. It falls by $0.015$ each hour. How long until it is down to $0.05$? ${rc(rng, ['Answer in hours and minutes.', 'Give the time in hours and minutes.'])}`, answer: hoursMinutes(Math.round(t * 60)).replace(/\$/g, ''), answerDisplay: hoursMinutes(Math.round(t * 60)), worked: `$${three(B)} - 0.05 = ${three(B - 0.05)}$. $${three(B - 0.05)} \\div 0.015 = ${t}$ hours, which is ${hoursMinutes(Math.round(t * 60))}` } : null;
        },
    ],
    Hard: [
        function mostDrinks(rng) {
            const sex = rc(rng, ['male', 'female']), { k, kg } = SEX[sex], M = ri(rng, ...kg), H = ri(rng, 2, 6), x = (0.05 * k * M + 7.5 * H) / 10, N = Math.floor(x);
            return N >= 2 && x - N > 0.03 && N + 1 - x > 0.03 ? { clue: `A ${sex} weighing ${n(M)} kg is out for ${n(H)} hours. Use $${bacTex(k)}$ to find the greatest whole number of standard drinks that keeps the estimated BAC below $0.05$.`, ...amount(N, ' standard drinks'), worked: `$\\frac{10N - 7.5 \\times ${H}}{${k} \\times ${M}} = 0.05$, so $10N = 0.05 \\times ${k} \\times ${M} + ${7.5 * H} = ${round(10 * x, 4)}$ and $N \\approx ${round(x, 2)}$. Round down to $${N}$` } : null;
        },
        function limitation(rng) {
            const right = rc(rng, ['It does not allow for food eaten or for general health', 'It assumes every body removes alcohol at the same rate', 'It uses body mass but not fitness, food or medicines', 'It gives the same result for all people of one sex and mass']);
            const wrong = [rc(rng, ['It ignores the number of standard drinks', 'It ignores how much a person has had']), rc(rng, ['It ignores the time spent drinking', 'It leaves out the hours']), rc(rng, ['It ignores body mass', 'It works only for a mass of $70$ kg'])];
            return { ...mcq(rng, rc(rng, [`Two people of the same sex and mass have the same drinks in the same time, but a breath test gives different readings. Which limitation of $${bacTex(rc(rng, [6.8, 5.5]))}$ explains this?`, `Why might a real BAC differ from the estimate given by $${bacTex(rc(rng, [6.8, 5.5]))}$?`]), [right, ...wrong]), worked: 'The formula uses only sex, mass, standard drinks and hours. Anything else that changes a BAC is left out, so the result is an estimate' };
        },
        function hoursBack(rng) {
            const d = drinker(rng);
            return d && d.N >= 3 && round((10 * d.N - d.B * d.k * d.M) / 7.5, 0) === d.H ? { clue: `A ${d.sex} weighing ${n(d.M)} kg has ${n(d.N)} standard drinks and an estimated BAC of $${three(d.b)}$. Use $${bacTex(d.k)}$ to find $H$, the hours spent drinking, to the nearest hour.`, ...amount(d.H, d.H === 1 ? ' hour' : ' hours'), worked: `$10 \\times ${d.N} - 7.5H = ${three(d.b)} \\times ${d.k} \\times ${d.M} ${eq(d.B * d.k * d.M, round(d.B * d.k * d.M, 2))} ${round(d.B * d.k * d.M, 2)}$, so $7.5H \\approx ${round(10 * d.N - round(d.B * d.k * d.M, 2), 2)}$ and $H \\approx ${d.H}$` } : null;
        },
        function massBack(rng) {
            const d = drinker(rng), M = d && (10 * d.N - 7.5 * d.H) / (d.k * d.B);
            return d && !onEdge(M, 0) && M >= 50 && M <= 115 ? { clue: `The formula $${bacTex(d.k)}$ gives a ${d.sex} a BAC of $${three(d.b)}$ after ${drinks(d)}. Find the person's mass to the nearest kilogram.`, ...amount(Math.round(M), ' kg'), worked: `$M = \\frac{10N - 7.5H}{${d.k} \\times \\text{BAC}} = \\frac{${10 * d.N - 7.5 * d.H}}{${d.k} \\times ${three(d.b)}} \\approx ${Math.round(M)}$` } : null;
        },
        function driveHome(rng) {
            const d = drinker(rng), t = d && (d.B - 0.05) / 0.015, m = d && t * 60, end = 60 * ri(rng, 21, 23);
            return d && t > 0.6 && !onEdge(m, 0) ? { clue: `At ${clock(end)} a ${d.sex} weighing ${n(d.M)} kg finishes ${drinks(d)}. Use $${bacTex(d.k)}$ to 3 decimal places. The BAC then falls by $0.015$ each hour. At what time does it reach $0.05$, to the nearest minute?`, ...say(clock(end + m)), answer: clock(end + m).replace(/\$/g, ''), worked: `$\\text{BAC} = ${d.sub} \\approx ${three(d.b)}$. $\\frac{${three(d.b)} - 0.05}{0.015} \\times 60 ${eq(m, Math.round(m))} ${Math.round(m)}$ minutes after ${clock(end)}` } : null;
        },
        function slower(rng) {
            const d = drinker(rng), H2 = d && d.H + ri(rng, 1, 3), b2 = d && (10 * d.N - 7.5 * H2) / (d.k * d.M), D = d && d.B - round(b2, 3);
            return d && b2 > 0.005 && !onEdge(b2, 3) ? { clue: `A ${d.sex} weighing ${n(d.M)} kg plans to have ${n(d.N)} standard drinks. Use $${bacTex(d.k)}$ to find how much lower the estimate is over ${n(H2)} hours than over ${n(d.H)} hour${d.H === 1 ? '' : 's'}. Round each BAC to 3 decimal places first.`, ...amount(three(D)), worked: `Over $${d.H}$: $\\frac{10 \\times ${d.N} - 7.5 \\times ${d.H}}{${d.k} \\times ${d.M}} \\approx ${three(d.b)}$. Over $${H2}$: $\\frac{10 \\times ${d.N} - 7.5 \\times ${H2}}{${d.k} \\times ${d.M}} \\approx ${three(b2)}$. $${three(d.b)} - ${three(b2)} = ${three(D)}$` } : null;
        },
    ],
};

// ── Medication dosage ───────────────────────────────────────────────────────────
const RULES = {
    fried: { name: 'Fried', tex: 'D = \\frac{mA}{150}', given: 'where $m$ is the age in months and $A$ is the adult dose', of: (m, A) => m * A / 150, sub: (m, A) => `\\frac{${m} \\times ${A}}{150}` },
    young: { name: 'Young', tex: 'D = \\frac{yA}{y + 12}', given: 'where $y$ is the age in years and $A$ is the adult dose', of: (y, A) => y * A / (y + 12), sub: (y, A) => `\\frac{${y} \\times ${A}}{${y} + 12}` },
    clark: { name: 'Clark', tex: 'D = \\frac{kA}{70}', given: 'where $k$ is the mass in kilograms and $A$ is the adult dose', of: (k, A) => k * A / 70, sub: (k, A) => `\\frac{${k} \\times ${A}}{70}` },
};
const ADULT = [200, 250, 300, 400, 450, 500, 600, 750, 900, 1000];
/** A child, an adult dose in mg and the child's dose by one rule: a whole number, or null. */
function child(rng, rule) {
    const x = rule === 'fried' ? ri(rng, 12, 23) : rule === 'young' ? ri(rng, 2, 11) : ri(rng, 10, 42), A = rc(rng, ADULT), D = RULES[rule].of(x, A);
    return Number.isInteger(D) ? { x, A, D, R: RULES[rule], who: rule === 'fried' ? `a child aged ${n(x)} months` : rule === 'young' ? `a child aged ${n(x)}` : `a child of ${n(x)} kg` } : null;
}
const useRule = (rule) => function named(rng) {
    const c = child(rng, rule);
    return c && { clue: `${c.R.name}'s formula for a child's dose is $${c.R.tex}$, ${c.R.given}. ${rc(rng, ['Find the dose for', 'Calculate the dose for'])} ${c.who} when the adult dose is ${n(c.A)} mg.`, ...amount(c.D, ' mg'), worked: `$D = ${c.R.sub(c.x, c.A)} = ${c.D}$ mg` };
};
const rulesTable = () => table(['Formula', 'Used for', "Dose (A = adult dose)"], [['Fried', '1 to 2 years', 'months × A ÷ 150'], ['Young', '1 to 12 years', 'years × A ÷ (years + 12)'], ['Clark', 'any mass (kg)', 'mass × A ÷ 70']]);
const DOSE = {
    Easy: [
        useRule('fried'), useRule('young'), useRule('clark'),
        function perDay(rng) {
            const D = rc(rng, [125, 150, 200, 250, 500]), k = rc(rng, [2, 3, 4]), days = ri(rng, 5, 10);
            return { clue: `A patient takes ${n(D)} mg of a medicine ${n(k)} times a day for ${n(days)} days. Find the total amount taken, in milligrams.`, ...amount(D * k * days, ' mg'), worked: `$${D} \\times ${k} \\times ${days} = ${D * k * days}$ mg` };
        },
        function volume(rng) {
            const s = rc(rng, [20, 25, 40, 50, 100]), v = step(rng, 2, 15, 0.5), D = s * v;
            return Number.isInteger(D) ? { clue: `A liquid medicine has ${n(s)} mg in each millilitre. ${rc(rng, ['What volume holds', 'How many millilitres hold'])} a dose of ${n(D)} mg?`, ...amount(v, ' mL'), worked: `$${D} \\div ${s} = ${v}$ mL` } : null;
        },
        function tabletsNeeded(rng) {
            const s = rc(rng, [125, 250, 500, 200, 400]), k = rc(rng, [0.5, 1.5, 2, 2.5, 3]), D = s * k;
            return Number.isInteger(D) ? { clue: `Each tablet of a medicine has ${n(s)} mg. How many tablets make a dose of ${n(D)} mg?`, ...amount(k, k === 0.5 || k === 1 ? ' tablet' : ' tablets'), worked: `$${D} \\div ${s} = ${k}$` } : null;
        },
        function byMass(rng) {
            const d = rc(rng, [5, 7.5, 8, 10, 12, 15]), k = ri(rng, 12, 85), D = d * k;
            return { clue: `A dose is ${n(d)} mg for each kilogram of body mass. Find the dose for a patient of ${n(k)} kg.`, ...amount(D, ' mg'), worked: `$${d} \\times ${k} = ${D}$ mg` };
        },
    ],
    Medium: [
        function chooseRule(rng) {
            const rule = rc(rng, ['fried', 'young', 'clark']), c = child(rng, rule);
            if (!c) return null;
            const know = rule === 'fried' ? `is ${n(c.x)} months old` : rule === 'young' ? `is ${n(c.x)} years old` : `has a mass of ${n(c.x)} kg, and the age is not known`;
            return { clue: `Choose a formula from the table. A child ${know}. The adult dose is ${n(c.A)} mg. ${rc(rng, ["Find the child's dose.", "Calculate the child's dose."])}`, ...amount(c.D, ' mg'), worked: `Use ${c.R.name}'s formula. $D = ${c.R.sub(c.x, c.A)} = ${c.D}$ mg`, diagram: rulesTable() };
        },
        function yearsAndMonths(rng) {
            const m = ri(rng, 13, 23), A = rc(rng, ADULT), D = m * A / 150;
            return Number.isInteger(D) ? { clue: `Fried's formula is $D = \\frac{mA}{150}$, ${RULES.fried.given}. Find the dose for a child aged ${n(1)} year and ${n(m - 12)} month${m === 13 ? '' : 's'} when the adult dose is ${n(A)} mg.`, ...amount(D, ' mg'), worked: `$m = 12 + ${m - 12} = ${m}$. $D = \\frac{${m} \\times ${A}}{150} = ${D}$ mg` } : null;
        },
        function gramsFirst(rng) {
            const k = ri(rng, 14, 42), g = rc(rng, [0.4, 0.5, 0.6, 0.75, 0.9, 1, 1.5]), D = k * g * 1000 / 70;
            return Number.isInteger(round(D, 6)) ? { clue: `The adult dose of a medicine is ${n(g)} g. Use Clark's formula, $D = \\frac{kA}{70}$ with $k$ the mass in kilograms, to find the dose in milligrams for a child of ${n(k)} kg.`, ...amount(round(D, 6), ' mg'), worked: `$${g}$ g is $${g * 1000}$ mg. $D = \\frac{${k} \\times ${g * 1000}}{70} = ${round(D, 6)}$ mg` } : null;
        },
        function fractionOf(rng) {
            const y = rc(rng, [2, 3, 4, 6, 8, 12]), top = y, den = y + 12, g = (a, b) => (b ? g(b, a % b) : a), q = g(top, den);
            return { clue: `By Young's formula a child aged $y$ has $\\frac{y}{y + 12}$ of the adult dose. What fraction of the adult dose does a child aged ${n(y)} have, in simplest form?`, answer: `${top / q}/${den / q}`, answerDisplay: `$\\frac{${top / q}}{${den / q}}$`, worked: `$\\frac{${y}}{${y} + 12} = \\frac{${top}}{${den}} = \\frac{${top / q}}{${den / q}}$` };
        },
        function strengthRatio(rng) {
            const [mg, mL] = rc(rng, [[125, 5], [250, 5], [100, 5], [120, 5], [240, 5], [200, 10]]), v = step(rng, 2, 18, 1), D = mg * v / mL;
            return Number.isInteger(D) && v !== mL ? { clue: `A mixture is labelled ${n(mg)} mg per ${n(mL)} mL. ${rc(rng, [`Find the volume of a dose of ${n(D)} mg.`, `What volume is a dose of ${n(D)} mg?`])}`, ...amount(v, ' mL'), worked: `$\\frac{${D}}{${mg}} \\times ${mL} = ${v}$ mL` } : null;
        },
        function dailyMax(rng) {
            const d = rc(rng, [10, 12, 15]), k = ri(rng, 15, 60), t = rc(rng, [3, 4]), g = d * k * t / 1000;
            return { clue: `A medicine is given ${n(t)} times a day at ${n(d)} mg per kilogram of body mass. Find the total for one day, in grams, for a patient of ${n(k)} kg.`, ...amount(round(g, 3), ' g'), worked: `$${d} \\times ${k} \\times ${t} = ${d * k * t}$ mg. $${d * k * t} \\div 1000 = ${round(g, 3)}$ g` };
        },
        function dripRate(rng) {
            const V = rc(rng, [500, 1000, 750, 250]), h = rc(rng, [2, 4, 5, 8, 10]), r = V / h;
            return Number.isInteger(r) ? { clue: `A patient is given ${n(V >= 1000 ? V / 1000 : V)} ${V >= 1000 ? 'L' : 'mL'} of fluid through a drip over ${n(60 * h)} minutes. Find the rate in millilitres per hour.`, ...amount(r, ' mL/h'), worked: `$${60 * h} \\div 60 = ${h}$ hours. $${V} \\div ${h} = ${r}$ mL/h` } : null;
        },
    ],
    Hard: [
        function doseThenVolume(rng) {
            const rule = rc(rng, ['fried', 'young', 'clark']), c = child(rng, rule), [mg, mL] = rc(rng, [[125, 5], [250, 5], [100, 5], [50, 1], [20, 1], [40, 1]]), v = c && c.D / mg * mL;
            return c && round(v, 1) === v && v >= 1 && v <= 30 ? { clue: `Use ${c.R.name}'s formula, $${c.R.tex}$, ${c.R.given}. A mixture has ${n(mg)} mg in every ${mL === 1 ? 'millilitre' : `${n(mL)} mL`}. The adult dose is ${n(c.A)} mg. What volume of the mixture is the dose for ${c.who}?`, ...amount(v, ' mL'), worked: `$D = ${c.R.sub(c.x, c.A)} = ${c.D}$ mg. $\\frac{${c.D}}{${mg}} \\times ${mL} = ${v}$ mL` } : null;
        },
        function adultBack(rng) {
            const rule = rc(rng, ['fried', 'young', 'clark']), c = child(rng, rule);
            return c && { clue: `By ${c.R.name}'s formula, $${c.R.tex}$, the dose for ${c.who} is ${n(c.D)} mg. ${rc(rng, ['Find the adult dose, $A$.', 'What is the adult dose, $A$?'])}`, ...amount(c.A, ' mg'), worked: rule === 'fried' ? `$${c.x}A = ${c.D} \\times 150$, so $A = \\frac{${c.D * 150}}{${c.x}} = ${c.A}$ mg` : rule === 'young' ? `$${c.x}A = ${c.D} \\times ${c.x + 12}$, so $A = \\frac{${c.D * (c.x + 12)}}{${c.x}} = ${c.A}$ mg` : `$${c.x}A = ${c.D} \\times 70$, so $A = \\frac{${c.D * 70}}{${c.x}} = ${c.A}$ mg` };
        },
        function ageBack(rng) {
            const c = child(rng, 'young');
            return c && { clue: `Young's formula is $D = \\frac{yA}{y + 12}$, with $y$ the age in years. The adult dose is ${n(c.A)} mg and a child's dose is ${n(c.D)} mg. Solve an equation to find the child's age.`, ...amount(c.x, ' years'), worked: `$${c.D}(y + 12) = ${c.A}y$, so $${c.D * 12} = ${c.A}y - ${c.D}y = ${c.A - c.D}y$ and $y = ${c.x}$` };
        },
        function twoRules(rng) {
            const y = ri(rng, 3, 11), k = Math.round(2 * y + 8 + ri(rng, -2, 5)), A = rc(rng, ADULT), a = y * A / (y + 12), b = k * A / 70;
            return !onEdge(a, 0) && !onEdge(b, 0) && Math.abs(Math.round(a) - Math.round(b)) >= 3 ? { clue: `A child is ${n(y)} years old with a mass of ${n(k)} kg. The adult dose is ${n(A)} mg.\nYoung's formula: $\\frac{yA}{y + 12}$\nClark's formula: $\\frac{kA}{70}$\nWhich gives the larger dose, and by how much? Round each dose to the nearest milligram.`, answer: `${a > b ? 'Young' : 'Clark'}, ${Math.abs(Math.round(a) - Math.round(b))} mg`, answerDisplay: `${a > b ? "Young's" : "Clark's"}, by ${n(Math.abs(Math.round(a) - Math.round(b)))} mg`, worked: `Young: $\\frac{${y} \\times ${A}}{${y} + 12} ${eq(a, Math.round(a))} ${Math.round(a)}$ mg. Clark: $\\frac{${k} \\times ${A}}{70} ${eq(b, Math.round(b))} ${Math.round(b)}$ mg. $${Math.max(Math.round(a), Math.round(b))} - ${Math.min(Math.round(a), Math.round(b))} = ${Math.abs(Math.round(a) - Math.round(b))}$ mg` } : null;
        },
        function bottleLasts(rng) {
            const [mg, mL] = rc(rng, [[125, 5], [250, 5], [100, 5]]), v = step(rng, 4, 12, 1), D = mg * v / mL, t = rc(rng, [2, 3, 4]), B = rc(rng, [100, 150, 200]), days = B / (v * t), f = Math.floor(days);
            return !Number.isInteger(days) && f >= 3 ? { clue: `A child needs ${n(D)} mg of a medicine ${n(t)} times a day. A ${n(B)} mL bottle is labelled ${n(mg)} mg per ${n(mL)} mL. For how many full days does the bottle last?`, ...amount(f, ' days'), worked: `Each dose is $\\frac{${D}}{${mg}} \\times ${mL} = ${v}$ mL, so a day uses $${v} \\times ${t} = ${v * t}$ mL. $${B} \\div ${v * t} ${eq(days, round(days, 2))} ${round(days, 2)}$, which is $${f}$ full days` } : null;
        },
        function massBack(rng) {
            const c = child(rng, 'clark'), s = rc(rng, [20, 25, 50]), v = c && c.D / s;
            return c && round(v, 1) === v && v >= 2 ? { clue: `A child is given ${n(v)} mL of a liquid that has ${n(s)} mg in each millilitre. The dose came from Clark's formula, $D = \\frac{kA}{70}$, with an adult dose of ${n(c.A)} mg. Find the child's mass, $k$ kilograms.`, ...amount(c.x, ' kg'), worked: `$D = ${v} \\times ${s} = ${c.D}$ mg. $k = \\frac{70D}{A} = \\frac{70 \\times ${c.D}}{${c.A}} = ${c.x}$` } : null;
        },
        function dripEnds(rng) {
            const r = rc(rng, [75, 80, 100, 120, 125, 150]), m = rc(rng, [150, 160, 180, 200, 240, 280, 320, 400]), V = r * m / 60, s = 15 * ri(rng, 28, 68);
            return Number.isInteger(V) && V % 50 === 0 ? { clue: `A drip gives a patient ${n(V)} mL of fluid at ${n(r)} mL per hour, starting at ${clock(s)}. At what time does it finish?`, ...say(clock(s + m)), answer: clock(s + m).replace(/\$/g, ''), worked: `$${V} \\div ${r} \\times 60 = ${m}$ minutes, which is ${hoursMinutes(m)} after ${clock(s)}` } : null;
        },
    ],
};

export const DRIVING_KINDS = { speed: SPEED, bac: BAC, medication: DOSE };
