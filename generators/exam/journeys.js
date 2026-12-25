// generators/exam/journeys.js — distance–time graphs (Ratios & Rates 'distance-time-graph', Stage 4,
// MA4-RAT-C-01: "… and analyses distance–time graphs"). The journey is on the graph, so it is essential.
//   Easy   — read a distance or a time, find the stop, say which section shows it
//   Medium — one calculation: the speed in a section, the fastest section, the distance there and back
//   Hard   — two steps or more: average speed with a stop, two travellers, a trip home that isn't drawn,
//            metres per minute to km/h, petrol, and the share of the time spent moving
// Every corner of a journey sits on a gridline of both axes, so nothing has to be estimated.

import { ri, rc, gcd, shuffled, mcq, pickName, money } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { groupThin as grp } from '../shared/number.js';
import { dollars, fraction, number, percent, word } from '../shared/answers.js';

const attempt = firstOf(300);
const sum = (list) => list.reduce((t, v) => t + v, 0);
const LETTERS = ['A', 'B', 'C', 'D', 'E'];

// `step` is the distance between gridlines and `pace` the usual gridlines climbed in an hour.
const MODES = {
    cycles: { did: 'cycled', on: 'bike ride', step: 5, pace: [1, 4], top: 9, to: ['a beach', 'a lake', 'a friend\'s house', 'a lookout'] },
    walks: { did: 'walked', on: 'walk', step: 1, pace: [2, 5], top: 10, to: ['a lookout', 'a waterfall', 'a friend\'s house', 'a beach'] },
    drives: { did: 'drove', on: 'drive', step: 20, pace: [2, 5], top: 10, to: ['a farm', 'a beach', 'a museum', 'a campsite'] },
};

const clockTime = (t) => {
    const mins = Math.round(t * 60), h = Math.floor(mins / 60), m = mins % 60;
    return `${h > 12 ? h - 12 : h}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
};
const hours = (h) => `$${h}$ hour${h === 1 ? '' : 's'}`;
const tenths = (v) => Math.abs(v * 10 - Math.round(v * 10)) < 1e-9;
const tidy = (v) => Math.round(v * 100) / 100;

// A journey by the hour. `shape` lists its sections: 'out', 'stop' or 'back' (the last 'back' ends at home).
// Returns null when the numbers don't read well.
function journey(rng, shape, { modes = Object.keys(MODES), half = true } = {}) {
    const key = rc(rng, modes), M = MODES[key], legs = [];
    let t = 0, d = 0;
    shape.forEach((kind, i) => {
        const h = kind === 'stop' ? ri(rng, 1, 2) : ri(rng, 1, 3);
        let n = kind === 'stop' ? 0 : h * ri(rng, ...M.pace);
        if (kind === 'back') n = i === shape.length - 1 ? -d : -Math.min(n, d - 1);
        legs.push({ kind, h, km: n * M.step, speed: Math.abs(n * M.step) / h, from: t, to: t + h, d0: d * M.step, d1: (d + n) * M.step });
        t += h; d += n;
    });
    const moving = legs.filter(l => l.kind !== 'stop'), speeds = moving.map(l => l.speed), far = Math.max(...legs.map(l => l.d1));
    if (t > 8 || far > M.top * M.step || new Set(speeds).size < speeds.length) return null;
    if (moving.some(l => !l.km || l.speed < M.step * M.pace[0] * 0.7 || l.speed > M.step * M.pace[1] || !Number.isInteger(l.speed * (half ? 2 : 1)))) return null;
    const start = ri(rng, 7, Math.min(10, 18 - t));
    return { key, M, name: pickName(rng), place: rc(rng, M.to), legs, moving, total: t, far, start, at: (x) => clockTime(start + x), travelled: sum(moving.map(l => Math.abs(l.km))) };
}

const drawing = (J, { parts = false } = {}) => ({
    type: 'distance-time', essential: true, start: J.start, xMax: J.total, xStep: 1, yStep: J.M.step,
    yMax: J.far + J.M.step, yTitle: 'Distance from home (km)',
    pts: [[0, 0], ...J.legs.map(l => [l.to, l.d1])], ...(parts ? { parts: LETTERS.slice(0, J.legs.length) } : {}),
});
const shows = (J) => `The graph shows ${J.name}'s ${J.M.on}`;
const HOME = [['out', 'stop', 'back'], ['out', 'out', 'stop', 'back'], ['out', 'stop', 'out', 'back'], ['out', 'stop', 'back', 'back']];
const AWAY = [['out', 'stop', 'out'], ['out', 'out', 'stop', 'out'], ['out', 'stop', 'out', 'out']];

const SKILL = {
    Easy: [
        function readDistance(rng) {
            const J = journey(rng, rc(rng, HOME));
            if (!J) return null;
            const l = rc(rng, J.legs.slice(0, -1));
            return {
                clue: rc(rng, [
                    `${shows(J)}. How far from home is ${J.name} at ${J.at(l.to)}?`,
                    `Use the graph to find ${J.name}'s distance from home at ${J.at(l.to)}.`,
                    `${J.name} left home at ${J.at(0)}. Read the graph to find how far from home ${J.name} is at ${J.at(l.to)}.`,
                ]),
                ...number(l.d1, ' km'),
                worked: `Go up from ${J.at(l.to)} to the line, then across to the distance axis: $${l.d1}$ km.`, diagram: drawing(J),
            };
        },
        function readArrival(rng) {
            const J = journey(rng, rc(rng, HOME));
            if (!J) return null;
            const first = J.legs.find(l => l.d1 === J.far);
            const [ask, t, why] = rc(rng, [
                [`At what time did ${J.name} get home?`, J.total, 'The line comes back to 0 km'],
                [`When did ${J.name} first reach the furthest point from home?`, first.to, `The line first reaches its highest point, $${J.far}$ km,`],
            ]);
            return { clue: rc(rng, [`${shows(J)}. ${ask}`, `The graph shows ${J.name}'s distance from home. ${ask}`]), ...word(J.at(t)), worked: `${why} at ${J.at(t)}.`, diagram: drawing(J) };
        },
        function stopLength(rng) {
            const J = journey(rng, rc(rng, HOME));
            if (!J) return null;
            const s = J.legs.find(l => l.kind === 'stop');
            return {
                clue: rc(rng, [
                    `${J.name} stopped for a rest on this ${J.M.on}. For how many hours did ${J.name} stop?`,
                    `${shows(J)}. How long was the stop?`,
                    `${J.name} ${J.M.did} to ${J.place}, stopped and came home. How many hours long was the stop?`,
                ]),
                ...number(s.h, s.h === 1 ? ' hour' : ' hours'),
                worked: `The line is flat from ${J.at(s.from)} to ${J.at(s.to)}, so the stop lasted ${hours(s.h)}.`, diagram: drawing(J),
            };
        },
        function stopSection(rng) {
            const J = journey(rng, rc(rng, [...HOME, ...AWAY]));
            if (!J) return null;
            const back = J.legs.filter(l => l.kind === 'back');
            const [ask, i, why] = rc(rng, [
                [`Which section shows ${J.name} stopped?`, J.legs.findIndex(l => l.kind === 'stop'), 'is flat, so the distance from home does not change'],
                ...(back.length === 1 ? [[`Which section shows ${J.name} travelling back towards home?`, J.legs.indexOf(back[0]), 'goes down, so the distance from home is getting smaller']] : []),
            ]);
            return { clue: rc(rng, [`${shows(J)}. ${ask}`, `Each section of the graph has a letter. ${ask}`]), ...word(LETTERS[i]), worked: `Section ${LETTERS[i]} ${why}.`, diagram: drawing(J, { parts: true }) };
        },
        function furthest(rng) {
            const J = journey(rng, rc(rng, HOME));
            if (!J) return null;
            return {
                clue: rc(rng, [`${shows(J)}. What is the greatest distance ${J.name} was from home?`, `${J.name} ${J.M.did} to ${J.place} and back again. How far from home is the furthest point of the trip?`]),
                ...number(J.far, ' km'), worked: `The highest point of the graph is at $${J.far}$ km.`, diagram: drawing(J),
            };
        },
        function firstPart(rng) {
            const J = journey(rng, rc(rng, AWAY)), l = J?.legs[0];
            if (!J) return null;
            return {
                clue: rc(rng, [`${shows(J)}. How far did ${J.name} travel in the first ${l.h === 1 ? 'hour' : hours(l.h)}?`, `${J.name} set out at ${J.at(0)}. How many kilometres did ${J.name} travel before ${J.at(l.to)}?`]),
                ...number(l.d1, ' km'), worked: `The line climbs from $0$ km to $${l.d1}$ km by ${J.at(l.to)}.`, diagram: drawing(J),
            };
        },
    ],
    Medium: [
        function sectionSpeed(rng) {
            const J = journey(rng, rc(rng, [...HOME, ...AWAY])), l = J && rc(rng, J.moving);
            if (!J || l.h === 1) return null;
            const s = LETTERS[J.legs.indexOf(l)], km = Math.abs(l.km);
            return {
                clue: rc(rng, [
                    `${shows(J)}. Find ${J.name}'s speed in section ${s}.`,
                    `How fast was ${J.name} travelling in section ${s} of this ${J.M.on}? Answer in km/h.`,
                    `${J.name} travelled at a constant speed in section ${s}. Calculate that speed in km/h.`,
                ]),
                ...number(l.speed, ' km/h'),
                worked: `Section ${s} covers $${km}$ km in ${hours(l.h)}: $${km} \\div ${l.h} = ${l.speed}$ km/h.`, diagram: drawing(J, { parts: true }),
            };
        },
        function speedBetween(rng) {
            const J = journey(rng, rc(rng, [...HOME, ...AWAY])), l = J && rc(rng, J.moving);
            if (!J || l.h === 1) return null;
            const km = Math.abs(l.km);
            return {
                clue: rc(rng, [
                    `${shows(J)}. Calculate ${J.name}'s speed between ${J.at(l.from)} and ${J.at(l.to)}.`,
                    `Find the speed, in km/h, at which ${J.name} ${J.M.did} from ${J.at(l.from)} to ${J.at(l.to)}.`,
                ]),
                ...number(l.speed, ' km/h'),
                worked: `The distance changes from $${l.d0}$ km to $${l.d1}$ km in ${hours(l.h)}: $${km} \\div ${l.h} = ${l.speed}$ km/h.`, diagram: drawing(J),
            };
        },
        function fastest(rng) {
            const J = journey(rng, rc(rng, [...HOME.slice(1), ...AWAY]));
            if (!J) return null;
            const slow = rng() < 0.35, order = [...J.moving].sort((a, b) => (slow ? a.speed - b.speed : b.speed - a.speed)), l = order[0], s = LETTERS[J.legs.indexOf(l)];
            return {
                clue: slow
                    ? rc(rng, [`${shows(J)}. In which section was ${J.name} moving most slowly, and at what speed?`, `${J.name} kept moving in every section except the stop. Name the slowest moving section and give its speed.`])
                    : rc(rng, [`${shows(J)}. In which section was ${J.name} travelling fastest, and at what speed?`, `Name the section where ${J.name} travelled fastest and calculate the speed in km/h.`]),
                answer: `${s}, ${l.speed} km/h`, answerDisplay: `Section ${s}, $${l.speed}$ km/h`,
                worked: `Speeds: ${J.moving.map(m => `${LETTERS[J.legs.indexOf(m)]} $${Math.abs(m.km)} \\div ${m.h} = ${m.speed}$`).join(', ')}. The ${slow ? 'least' : 'greatest'} is section ${s}.`,
                diagram: drawing(J, { parts: true }),
            };
        },
        function thereAndBack(rng) {
            const J = journey(rng, rc(rng, HOME));
            if (!J) return null;
            return {
                clue: rc(rng, [
                    `${shows(J)}. How far did ${J.name} travel altogether?`,
                    `${J.name} ${J.M.did} to ${J.place} and back home. Find the total distance of the trip.`,
                    `Find the total distance ${J.name} ${J.M.did}, there and back.`,
                ]),
                ...number(J.travelled, ' km'), worked: `$${J.far}$ km there and $${J.far}$ km back: $2 \\times ${J.far} = ${J.travelled}$ km.`, diagram: drawing(J),
            };
        },
        function fractionStopped(rng) {
            const J = journey(rng, rc(rng, [...HOME, ...AWAY]));
            if (!J) return null;
            const s = J.legs.find(l => l.kind === 'stop').h, g = gcd(s, J.total);
            return {
                clue: rc(rng, [
                    `${shows(J)}. What fraction of the total time did ${J.name} spend stopped?`,
                    `For what fraction of this ${J.total}-hour trip was ${J.name} not moving?`,
                ]),
                ...fraction(s, J.total),
                worked: `${J.name} stopped for ${hours(s)} of the ${hours(J.total)}: $\\frac{${s}}{${J.total}}${g > 1 ? ` = \\frac{${s / g}}{${J.total / g}}` : ''}$`, diagram: drawing(J),
            };
        },
        function trueStatement(rng) {
            const J = journey(rng, rc(rng, HOME));
            if (!J) return null;
            const s = J.legs.find(l => l.kind === 'stop'), out = J.legs[0], home = J.legs.at(-1);
            const near = (v, gap) => v + rc(rng, [-gap, gap]);
            // [true, false, how the graph shows it]
            const facts = [
                [`${J.name} stopped for ${hours(s.h)}.`, `${J.name} stopped for ${hours(s.h === 1 ? 2 : rc(rng, [1, 3]))}.`, `The line is flat from ${J.at(s.from)} to ${J.at(s.to)}.`],
                [`${J.name} got home at ${J.at(J.total)}.`, `${J.name} got home at ${J.at(near(J.total, 1))}.`, `The line comes back to $0$ km at ${J.at(J.total)}.`],
                [`The furthest point is $${J.far}$ km from home.`, `The furthest point is $${near(J.far, J.M.step)}$ km from home.`, `The highest point of the line is at $${J.far}$ km.`],
                [`${J.name} travelled at $${out.speed}$ km/h at first.`, `${J.name} travelled at $${out.h === 1 ? out.speed + J.M.step : out.km}$ km/h at first.`, `The first section covers $${out.km}$ km in ${hours(out.h)}: $${out.km} \\div ${out.h} = ${out.speed}$ km/h.`],
                [`${J.name} travelled $${J.travelled}$ km in total.`, `${J.name} travelled $${J.far}$ km in total.`, `It is $${J.far}$ km there and $${J.far}$ km back.`],
                ...[['first', 'last'], ['last', 'first']].slice(home.speed > out.speed ? 1 : 0).slice(0, 1).map(([x, y]) => [`The ${x} section is faster than the ${y}.`, `The ${y} section is faster than the ${x}.`, `First: $${out.speed}$ km/h. Last: $${home.speed}$ km/h.`]),
            ];
            const i = ri(rng, 0, facts.length - 1), wrong = shuffled(rng, facts.filter((_, k) => k !== i)).slice(0, 3);
            return {
                ...mcq(rng, rc(rng, [`${shows(J)}. Which statement is true?`, `Which statement about ${J.name}'s ${J.M.on} is correct?`]), [facts[i][0], ...wrong.map(f => f[1])]),
                worked: facts[i][2], diagram: drawing(J),
            };
        },
        function metresPerMinute(rng) {
            const W = walkToSchool(rng), l = W && rc(rng, W.legs.filter(x => x.m));
            if (!W) return null;
            const s = LETTERS[W.legs.indexOf(l)];
            return {
                clue: rc(rng, [
                    `The graph shows ${W.name}'s trip to school. Find ${W.name}'s speed in section ${s}, in metres per minute.`,
                    `${W.name} travelled at a constant speed in section ${s} on the way to school. Calculate the speed in m/min.`,
                    `How many metres did ${W.name} travel each minute in section ${s} of this trip?`,
                ]),
                ...number(l.m / l.min, ' m/min'),
                worked: `Section ${s} covers $${grp(l.m)}$ m in $${l.min}$ minutes: $${grp(l.m)} \\div ${l.min} = ${l.m / l.min}$ m/min.`, diagram: W.diagram,
            };
        },
    ],
    Hard: [
        function averageWithStop(rng) {
            const J = journey(rng, rc(rng, [...HOME, ...AWAY]));
            if (!J) return null;
            const v = J.travelled / J.total, home = J.legs.at(-1).d1 === 0;
            if (!tenths(v) || v === J.legs[0].speed) return null;
            return {
                clue: rc(rng, [
                    `${shows(J)}. Find ${J.name}'s average speed for the whole trip, including the stop.`,
                    `Calculate the average speed of the whole ${J.M.on}${home ? ', from leaving home to getting back' : ' from start to finish'}. Include the time stopped.`,
                    `After this ${J.M.on}, ${J.name} says, "My average speed was $${J.legs[0].speed}$ km/h." Use the whole trip, including the stop, to find the correct average speed.`,
                ]),
                ...number(tidy(v), ' km/h'),
                worked: `Total distance ${home ? `$2 \\times ${J.far} = ${J.travelled}$` : `$${J.travelled}$`} km in ${hours(J.total)}: $${J.travelled} \\div ${J.total} = ${tidy(v)}$ km/h.`, diagram: drawing(J),
            };
        },
        function howMuchFaster(rng) {
            const J = journey(rng, rc(rng, [...HOME, ...AWAY]));
            if (!J) return null;
            const [a, b] = [...J.moving].sort((x, y) => y.speed - x.speed), [s, r] = [a, b].map(l => LETTERS[J.legs.indexOf(l)]);
            if (a.h === 1 && b.h === 1) return null;
            return {
                clue: rc(rng, [
                    `${shows(J)}. How much faster was ${J.name} in section ${s} than in section ${r}?`,
                    `Find the difference between ${J.name}'s speeds in sections ${[s, r].sort().join(' and ')}.`,
                    `By how many km/h did ${J.name}'s speed in section ${s} exceed the speed in section ${r}?`,
                ]),
                ...number(tidy(a.speed - b.speed), ' km/h'),
                worked: `Section ${s}: $${Math.abs(a.km)} \\div ${a.h} = ${a.speed}$ km/h. Section ${r}: $${Math.abs(b.km)} \\div ${b.h} = ${b.speed}$ km/h. Difference: $${a.speed} - ${b.speed} = ${tidy(a.speed - b.speed)}$ km/h.`,
                diagram: drawing(J, { parts: true }),
            };
        },
        function tripHome(rng) {
            const J = journey(rng, rc(rng, AWAY.slice(0, 1)));
            if (!J) return null;
            const wait = ri(rng, 1, 2), [lo, hi] = J.M.pace, v = J.M.step * ri(rng, lo * 2, hi * 2) / 2, h = J.far / v;
            if (!Number.isInteger(v) || !Number.isInteger(h * 4) || J.start + J.total + wait + h > 21 || h > 4) return null;
            const end = J.at(J.total + wait + h);
            return {
                clue: rc(rng, [
                    `${J.name} ${J.M.did} to ${J.place}, as the graph shows, and stayed there for ${hours(wait)}. The trip straight home was at $${v}$ km/h. At what time did ${J.name} get home?`,
                    `The graph shows ${J.name}'s trip to ${J.place}. After ${hours(wait)} there, ${J.name} came straight home at a constant $${v}$ km/h. Find the time ${J.name} arrived home.`,
                ]),
                ...word(end),
                worked: `Left at ${J.at(J.total + wait)}. The trip home is $${J.far}$ km, so it takes $${J.far} \\div ${v} = ${h}$ ${h === 1 ? 'hour' : 'hours'}. Home at ${end}.`, diagram: drawing(J),
            };
        },
        function withoutTheStop(rng) {
            const J = journey(rng, rc(rng, AWAY.slice(0, 1)));
            if (!J) return null;
            const v = J.legs[0].speed, need = J.far / v, early = J.total - need;
            if (!Number.isInteger(need * 2) || early <= 0) return null;
            return {
                clue: rc(rng, [
                    `${shows(J)} to ${J.place}. If ${J.name} had kept to the speed of the first section and not stopped, how many hours earlier would ${J.name} have arrived?`,
                    `${J.name} ${J.M.did} to ${J.place} with one stop. How many hours would ${J.name} have saved by travelling the whole way, without stopping, at the speed of the first section?`,
                ]),
                ...number(tidy(early), early === 1 ? ' hour' : ' hours'),
                worked: `First section: $${J.legs[0].km} \\div ${J.legs[0].h} = ${v}$ km/h. The whole way would take $${J.far} \\div ${v} = ${need}$ ${need === 1 ? 'hour' : 'hours'}, so $${J.total} - ${need} = ${tidy(early)}$ ${early === 1 ? 'hour' : 'hours'} earlier.`,
                diagram: drawing(J),
            };
        },
        function twoTravellers(rng) {
            const T = pairOf(rng);
            if (!T) return null;
            const { a, b, M, speeds: [va, vb], late, meet, at } = T;
            const kind = ri(rng, 0, 2), later = meet + ri(rng, 1, 3), gap = Math.abs(vb * (later - late) - va * later);
            const base = { diagram: T.diagram };
            const working = `${a}: $${va * T.end} \\div ${T.end} = ${va}$ km/h. ${b}: $${vb * (T.end - late)} \\div ${T.end - late} = ${vb}$ km/h.`;
            if (kind === 0) {
                return {
                    clue: rc(rng, [
                        `${a} and ${b} ${M.did} along the same road from the same town. How much faster was ${b} than ${a}?`,
                        `The graph shows ${a} and ${b} travelling along the same road. Find the difference between their speeds.`,
                    ]), ...number(vb - va, ' km/h'), worked: `${working} Difference: $${vb} - ${va} = ${vb - va}$ km/h.`, ...base,
                };
            }
            if (kind === 1 && later > T.end) {
                return {
                    clue: `${a} and ${b} ${M.did} along the same road, as the graph shows, and both kept going at the same speeds. How far apart were they at ${at(later)}?`,
                    ...number(gap, ' km'), worked: `${working} After ${b} catches up at ${at(meet)}, the gap grows by $${vb - va}$ km each hour: $${vb - va} \\times ${later - meet} = ${gap}$ km.`, ...base,
                };
            }
            if (kind === 2) {
                return {
                    clue: rc(rng, [
                        `${b} left after ${a} and took the same road. How far had ${a} gone when ${b} set out, and at what time did ${b} catch up?`,
                        `${a} left first and ${b} followed along the same road. How far ahead was ${a} when ${b} left, and when did ${b} catch up?`,
                    ]),
                    answer: `${va * late} km, ${at(meet)}`, answerDisplay: `$${va * late}$ km, ${at(meet)}`,
                    worked: `${b} left at ${at(late)}, when ${a} had gone $${va * late}$ km. The lines cross at ${at(meet)}.`, ...base,
                };
            }
            return null;
        },
        function kmPerHour(rng) {
            const W = walkToSchool(rng), l = W && rc(rng, W.legs.filter(x => x.m));
            if (!W) return null;
            const s = LETTERS[W.legs.indexOf(l)], v = l.m / l.min;
            return {
                clue: rc(rng, [
                    `The graph shows ${W.name}'s trip to school. Find ${W.name}'s speed in section ${s}, in km/h.`,
                    `${W.name} travelled at a constant speed in section ${s} on the way to school. Read the graph, then give the speed in km/h.`,
                ]),
                ...number(tidy(v * 0.06), ' km/h'),
                worked: `$${grp(l.m)} \\div ${l.min} = ${v}$ m/min. In $60$ minutes that is $${v} \\times 60 = ${grp(v * 60)}$ m, which is $${tidy(v * 0.06)}$ km/h.`, diagram: W.diagram,
            };
        },
        function petrol(rng) {
            const J = journey(rng, rc(rng, HOME), { modes: ['drives'] });
            if (!J) return null;
            const use = ri(rng, 5, 12), price = rc(rng, [1.8, 1.9, 2, 2.1, 2.2, 1.85, 1.95]), litres = J.travelled * use / 100, cost = litres * price;
            if (!tenths(litres) || Math.abs(cost * 100 - Math.round(cost * 100)) > 1e-9) return null;
            return {
                clue: rc(rng, [
                    `${shows(J)} to ${J.place} and back. The car uses $${use}$ L of petrol per $100$ km and petrol costs $\\$${money(price)}$ per litre. Find the cost of petrol for the whole trip.`,
                    `${J.name} drove to ${J.place} and back in a car that uses $${use}$ L of petrol for every $100$ km. How much did the petrol cost at $\\$${money(price)}$ per litre?`,
                ]),
                ...dollars(tidy(cost)),
                worked: `Distance: $2 \\times ${J.far} = ${J.travelled}$ km. Petrol: $${J.travelled} \\div 100 \\times ${use} = ${tidy(litres)}$ L. Cost: $${tidy(litres)} \\times ${money(price)} = \\$${money(cost)}$`, diagram: drawing(J),
            };
        },
        function percentMoving(rng) {
            const J = journey(rng, rc(rng, [...HOME, ...AWAY]));
            if (!J) return null;
            const s = J.legs.find(l => l.kind === 'stop').h, pc = (J.total - s) / J.total * 100;
            if (!Number.isInteger(tidy(pc))) return null;
            return {
                clue: rc(rng, [
                    `${shows(J)}. For what percentage of the total time was ${J.name} moving?`,
                    `What percentage of ${J.name}'s ${J.M.on} was spent moving, rather than stopped?`,
                ]),
                ...percent(tidy(pc)),
                worked: `Moving for $${J.total} - ${s} = ${J.total - s}$ of the $${J.total}$ hours: $\\frac{${J.total - s}}{${J.total}} \\times 100 = ${tidy(pc)}\\%$`, diagram: drawing(J),
            };
        },
    ],
};

// A trip to school in metres and minutes: a gridline is 5 minutes across and 200 m up.
function walkToSchool(rng) {
    const legs = [], shape = rc(rng, [[1, 0, 1], [1, 1], [1, 0, 1, 1], [1, 1, 0, 1]]);
    let t = 0, d = 0;
    for (const go of shape) {
        const w = go ? ri(rng, 1, 3) : 1, up = go ? w * ri(rng, 1, 4) : 0;
        legs.push({ min: 5 * w, m: 200 * up });
        t += 5 * w; d += 200 * up;
    }
    const speeds = legs.filter(l => l.m).map(l => l.m / l.min);
    if (t > 40 || d > 1800 || new Set(speeds).size < speeds.length) return null;
    const pts = legs.reduce((all, l) => [...all, [all.at(-1)[0] + l.min, all.at(-1)[1] + l.m]], [[0, 0]]);
    return { name: pickName(rng), legs, diagram: { type: 'distance-time', essential: true, xMax: t, xStep: 5, yMax: d + 200, yStep: 200, xTitle: 'Time (min)', yTitle: 'Distance from home (m)', pts, parts: LETTERS.slice(0, legs.length) } };
}

// Two people on one road: the second leaves later, goes faster and catches up on a gridline.
function pairOf(rng) {
    const M = rc(rng, [MODES.cycles, MODES.drives]), [lo, hi] = M.pace, pa = ri(rng, lo, hi - 1), pb = ri(rng, pa + 1, hi), late = ri(rng, 1, 3);
    const meet = pb * late / (pb - pa), end = meet + 1;
    if (!Number.isInteger(meet) || end > 7 || pb * (end - late) > 12) return null;
    const a = pickName(rng), b = pickName(rng), start = ri(rng, 7, 10), step = M.step;
    if (a === b) return null;
    return {
        a, b, M, late, meet, end, speeds: [pa * step, pb * step], at: (t) => clockTime(start + t),
        diagram: { type: 'distance-time', essential: true, start, xMax: end, xStep: 1, yStep: step, yMax: pb * (end - late) * step, yTitle: 'Distance (km)',
            pts: [[0, 0], [end, pa * step * end]], name: a, other: { name: b, pts: [[late, 0], [end, pb * step * (end - late)]] } },
    };
}

export const EXAM_OPS = {
    'Ratios & Rates': {
        'distance-time-graph': { fn: (rng, diff) => attempt(() => { const q = rc(rng, SKILL[diff])(rng); return q && { ...q, exact: true }; }), exclusive: true },
    },
};
