// generators/topics/senior/std11Time.js — Year 11 Standard, Time and location (MST-11-06): time units,
// 24-hour time and elapsed time; latitude and longitude; time zones and UTC.
// Every place used with a UTC offset keeps the same offset all year, apart from the Australian states
// with daylight saving, and each question prints the offset or the rule it needs.
//   Easy   — one conversion, or a difference between two times
//   Medium — past midnight, either side of the prime meridian, daylight saving
//   Hard   — a trip with several parts, a change of day, a longitude worked back from the time

import { mcq, pickName, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, clock, eq, hoursMinutes, n, say, step, table } from '../../shared/senior.js';

const DAY = 1440, tidy = (v) => round(v, 6);
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const mod = (a, b) => ((a % b) + b) % b;
/** Minutes after midnight in 24-hour time: 435 → 07:15. */
const h24 = (t) => { const m = mod(t, DAY); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/** Minutes after the start of Monday as "9:30 pm on Tuesday". */
const dayOf = (t) => DAYS[mod(Math.floor(t / DAY), 7)];
const when = (t) => `${clock(t)} on ${dayOf(t)}`;
/** A length of time inside a sentence: "2 hours and 30 minutes". */
const span = (m) => { const h = Math.floor(m / 60), r = m % 60; return [h ? `${n(h)} hour${h === 1 ? '' : 's'}` : '', r ? `${n(r)} minute${r === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and '); };
const time = (m) => say(hoursMinutes(m));
const at = (t) => say(clock(t));
const past = (rng, lo, hi, s = 5) => 60 * lo + s * ri(rng, 0, Math.floor((hi - lo) * 60 / s));
/** The working for a − b: how many whole hours, then the minutes. */
const gap = (from, to) => {
    const m = to - from, h = Math.floor(m / 60), r = m % 60, mid = from + 60 * h;
    if (!h) return `From ${clock(from)} to ${clock(to)} is ${span(m)}`;
    return r ? `From ${clock(from)} to ${clock(mid)} is ${span(60 * h)}. From ${clock(mid)} to ${clock(to)} is ${span(r)}` : `From ${clock(from)} to ${clock(to)} is ${span(m)}`;
};

// ── Units, 24-hour time and elapsed time ────────────────────────────────────────
const TRIPS = [['train', 'leaves', 'arrives'], ['bus', 'leaves', 'arrives'], ['ferry', 'leaves', 'arrives'], ['coach', 'leaves', 'arrives']];
const ELAPSED = {
    Easy: [
        function toTwentyFour(rng) {
            const t = past(rng, 12, 24), a = rng() < 0.75 ? t : t - 720;
            return { clue: `Write ${clock(a)} in 24-hour time.`, ...say(h24(a)), worked: a >= 780 ? `The hour is $${a >= 780 ? Math.floor(a / 60) - 12 : 0} + 12 = ${Math.floor(a / 60)}$, so it is ${h24(a)}` : `The hours stay as they are${a < 60 ? ', with $00$ for midnight' : ''}: ${h24(a)}` };
        },
        function toTwelve(rng) {
            const t = past(rng, 13, 24);
            return { clue: `Write ${h24(t)} in 12-hour time.`, ...at(t), worked: `The hour is $${Math.floor(t / 60)} - 12 = ${Math.floor(t / 60) - 12}$, after midday, so it is ${clock(t)}` };
        },
        function units(rng) {
            const kind = rcFresh(rng, ['hm', 'mh', 'sm', 'hs'], 's6 time units');
            if (kind === 'hm') { const h = step(rng, 1.25, 6.75, 0.25); return Number.isInteger(h) ? null : { clue: `How many minutes are in ${n(h)} hours?`, ...amount(h * 60, ' minutes'), worked: `$${h} \\times 60 = ${h * 60}$` }; }
            if (kind === 'mh') { const m = ri(rng, 75, 580); return m % 60 ? { clue: `Write ${n(m)} minutes in hours and minutes.`, ...time(m), worked: `$${m} = ${Math.floor(m / 60)} \\times 60 + ${m % 60}$` } : null; }
            if (kind === 'sm') { const s = ri(rng, 75, 580); return s % 60 ? { clue: `Write ${n(s)} seconds in minutes and seconds.`, ...say(`$${Math.floor(s / 60)}$ min $${s % 60}$ s`), worked: `$${s} = ${Math.floor(s / 60)} \\times 60 + ${s % 60}$` } : null; }
            const h = ri(rng, 2, 9);
            return { clue: `How many seconds are in ${n(h)} hours?`, ...amount(h * 3600, ' seconds'), worked: `$${h} \\times 60 \\times 60 = ${h * 3600}$` };
        },
        function decimalHours(rng) {
            const h = ri(rng, 1, 8), d = ri(rng, 1, 9);
            return d !== 5 ? { clue: `A calculator shows a time of ${n(h + d / 10)} hours. Write this in hours and minutes.`, ...time(h * 60 + d * 6), worked: `$${d / 10} \\times 60 = ${d * 6}$ minutes, so it is $${h}$ h $${d * 6}$ min` } : null;
        },
        function between(rng) {
            const [v, go, end] = rcFresh(rng, TRIPS, 's6 time trip'), a = past(rng, 6, 15), b = a + 5 * ri(rng, 9, 85);
            return { clue: `A ${v} ${go} at ${h24(a)} and ${end} at ${h24(b)}. How long is the trip?`, ...time(b - a), worked: gap(a, b) };
        },
        function endsAt(rng) {
            const [what, lo, hi] = rcFresh(rng, [['movie', 85, 170], ['concert', 90, 180], ['football match', 95, 125], ['exam', 90, 180]], 's6 time end'), a = past(rng, 9, 20), d = 5 * ri(rng, lo / 5, hi / 5);
            return { clue: `A ${what} starts at ${clock(a)} and lasts for ${span(d)}. When does it end?`, ...at(a + d), worked: d % 60 ? `$${Math.floor(d / 60)}$ h later it is ${clock(a + 60 * Math.floor(d / 60))}. Add $${d % 60}$ min: ${clock(a + d)}` : `$${d / 60}$ h after ${clock(a)} it is ${clock(a + d)}` };
        },
    ],
    Medium: [
        function pastMidnight(rng) {
            const [who, x, y] = rcFresh(rng, [['A nurse', 'starts work', 'finishes'], ['A truck driver', 'sets out', 'stops'], ['A baker', 'starts work', 'finishes']], 's6 time night'), a = past(rng, 18, 23), b = DAY + past(rng, 2, 7);
            return { clue: `${who} ${x} at ${clock(a)} and ${y} at ${clock(b)} the next morning. How long is this?`, ...time(b - a), worked: `To midnight it is ${span(DAY - a)}. After midnight it is ${span(b - DAY)}. The total is ${hoursMinutes(b - a)}` };
        },
        function timetable(rng) {
            const a = past(rng, 6, 9), legs = [ri(rng, 12, 40), ri(rng, 12, 40), ri(rng, 12, 40)], line = ['Redfern', 'Hurstville', 'Sutherland', 'Thirroul', 'Dapto', 'Kiama'], skip = shuffled(rng, line).slice(0, 2), some = line.filter(x => !skip.includes(x)), stops = rng() < 0.5 ? some : [...some].reverse(), first = [a, a + legs[0], a + legs[0] + legs[1], a + legs[0] + legs[1] + legs[2]], later = ri(rng, 6, 12) * 5, i = ri(rng, 0, 1), j = ri(rng, i + 1, 3), k = ri(rng, 0, 1), t = first.map(x => x + k * later);
            if (j - i < 2) return null;
            return { clue: `The timetable is made up for this question. How long does train ${n(k + 1)} take from ${stops[i]} to ${stops[j]}?`, ...time(t[j] - t[i]), worked: `It goes from ${h24(t[i])} to ${h24(t[j])}. ${gap(t[i], t[j])}`, diagram: table(['Station', 'Train 1', 'Train 2'], stops.map((s, x) => [s, h24(first[x]), h24(first[x] + later)])) };
        },
        function startBefore(rng) {
            const b = past(rng, 8, 18), d = 5 * ri(rng, 15, 45), [what, end] = rcFresh(rng, [['A roast has to be ready', 'cook'], ['A traveller has to be at the airport', 'drive there'], ['A cake has to be ready', 'make']], 's6 time back');
            return d % 60 ? { clue: `${what} at ${clock(b)}. It takes ${span(d)} to ${end}${end === 'drive there' ? '' : ' it'}. What is the latest time to start?`, ...at(b - d), worked: `$${Math.floor(d / 60)}$ h before ${clock(b)} is ${clock(b - 60 * Math.floor(d / 60))}. $${d % 60}$ min before that is ${clock(b - d)}` } : null;
        },
        function everySo(rng) {
            const every = rc(rng, [12, 15, 20, 25, 40]), a = past(rng, 6, 8), k = ri(rng, 4, 14), late = ri(rng, 1, every - 3), arrive = a + k * every - late;
            return { clue: `A bus leaves a stop at ${clock(a)} and then every ${n(every)} minutes. Mia gets there at ${clock(arrive)}. How long is the wait for the next bus?`, ...amount(late, ' minutes'), worked: `The wait starts $${arrive - a}$ minutes after the first bus. $${arrive - a} \\div ${every} ${eq((arrive - a) / every, round((arrive - a) / every, 2))} ${round((arrive - a) / every, 2)}$, rounded up to $${k}$ gaps. $${k} \\times ${every} - ${arrive - a} = ${late}$` };
        },
        function totalOf(rng) {
            const who = pickName(rng), d = [ri(rng, 45, 170), ri(rng, 45, 170), ri(rng, 45, 170)], total = d[0] + d[1] + d[2], m = d.map(x => x % 60), h = d.map(x => Math.floor(x / 60));
            return m[0] + m[1] + m[2] >= 60 ? { clue: `${who} practises for ${hoursMinutes(d[0])} on Monday, ${hoursMinutes(d[1])} on Tuesday and ${hoursMinutes(d[2])} on Wednesday. Find the total time.`, ...time(total), worked: `The hours add to $${h[0] + h[1] + h[2]}$ and the minutes to $${m[0] + m[1] + m[2]}$. $${m[0] + m[1] + m[2]}$ minutes is ${hoursMinutes(m[0] + m[1] + m[2])}. The total is ${hoursMinutes(total)}` } : null;
        },
        function shiftPay(rng) {
            const a = past(rng, 7, 11, 15), d = 15 * ri(rng, 17, 34), r = ri(rng, 27, 45), v = tidy(d / 60 * r);
            return d % 60 ? { clue: `${pickName(rng)} works from ${h24(a)} to ${h24(a + d)} and is paid ${cash(r)} an hour. Find the pay.`, ...cashAnswer(v), worked: `The shift is ${hoursMinutes(d)}, or $${d / 60}$ hours. $${d / 60} \\times ${r} = ${cashTex(v)}$` } : null;
        },
        function laps(rng) {
            const k = ri(rng, 4, 12), s = ri(rng, 65, 175), total = k * s;
            return total % 60 && s % 60 ? { clue: `A runner takes ${n(Math.floor(total / 60))} min ${n(total % 60)} s for ${n(k)} equal laps. Find the time for one lap in minutes and seconds.`, ...say(`$${Math.floor(s / 60)}$ min $${s % 60}$ s`), worked: `The total is $${Math.floor(total / 60)} \\times 60 + ${total % 60} = ${total}$ seconds. $${total} \\div ${k} = ${s}$ seconds, which is $${Math.floor(s / 60)}$ min $${s % 60}$ s` } : null;
        },
    ],
    Hard: [
        function itinerary(rng) {
            const a = past(rng, 6, 10), d1 = 5 * ri(rng, 8, 24), wait = 5 * ri(rng, 4, 14), d2 = 5 * ri(rng, 10, 40), end = a + d1 + wait + d2;
            return { clue: `The table shows the parts of a trip. How long does the whole trip take, and how much of it is spent waiting?`, ...say(`${hoursMinutes(end - a)}, with ${hoursMinutes(wait)} waiting`), worked: `The trip runs from ${h24(a)} to ${h24(end)}, which is ${hoursMinutes(end - a)}. The wait runs from ${h24(a + d1)} to ${h24(a + d1 + wait)}, which is ${hoursMinutes(wait)}`, diagram: table(['Part', 'Leaves', 'Arrives'], [['Bus', h24(a), h24(a + d1)], ['Train', h24(a + d1 + wait), h24(end)]]) };
        },
        function latest(rng) {
            const every = rc(rng, [15, 20, 30]), first = 60 * ri(rng, 6, 7), ride = 5 * ri(rng, 5, 15), walk = ri(rng, 4, 14), k = ri(rng, 4, 9), leave = first + k * every, due = leave + ride + walk + ri(rng, 1, every - 1);
            return { clue: `Trains leave every ${n(every)} minutes from ${clock(first)}. The ride takes ${n(ride)} minutes and the walk after it takes ${n(walk)} minutes. Which is the latest train for a meeting at ${clock(due)}?`, ...at(leave), worked: `The trip takes $${ride} + ${walk} = ${ride + walk}$ minutes. The train has to leave by ${clock(due - ride - walk)}. The last train by then is at ${clock(leave)}` };
        },
        function doses(rng) {
            const every = rc(rng, [6, 8, 12]), k = ri(rng, 4, 9), a = ri(rng, 0, 4) * DAY + 60 * ri(rng, 6, 11), b = a + (k - 1) * every * 60;
            return { clue: `A battery sensor sends a report every ${n(every)} hours. The first is at ${when(a)}. When is report number ${n(k)}?`, ...say(when(b)), worked: `There are $${k} - 1 = ${k - 1}$ gaps, or $${k - 1} \\times ${every} = ${(k - 1) * every}$ hours.${(k - 1) * every > 24 ? ` This is $${Math.floor((k - 1) * every / 24)}$ day${(k - 1) * every < 48 ? '' : 's'}${(k - 1) * every % 24 ? ` and $${(k - 1) * every % 24}$ hours` : ''}.` : ''} The report is at ${when(b)}` };
        },
        function slowClock(rng) {
            const loses = ri(rng, 2, 9), fast = rng() < 0.5, d = ri(rng, 3, 9), a = 60 * ri(rng, 7, 11), off = loses * d;
            return { clue: `A clock ${fast ? 'gains' : 'loses'} ${n(loses)} minutes a day. It is set right at ${clock(a)} on Monday. What time does it show ${n(d)} days later, when it is really ${clock(a)}?`, ...at(a + (fast ? off : -off)), worked: `It ${fast ? 'gains' : 'loses'} $${d} \\times ${loses} = ${off}$ minutes. $${off}$ minutes ${fast ? 'after' : 'before'} ${clock(a)} is ${clock(a + (fast ? off : -off))}` };
        },
        function timeSheet(rng) {
            const days = ['Monday', 'Tuesday', 'Friday'], a = days.map(() => past(rng, 7, 10, 15)), d = days.map(() => 15 * ri(rng, 18, 34)), r = ri(rng, 28, 42), total = d[0] + d[1] + d[2], v = tidy(total / 60 * r);
            return total % 60 ? { clue: `The table shows the hours worked in a week, at ${cash(r)} an hour with no paid breaks. Find the pay.`, ...cashAnswer(v), worked: `The days are $${d.map(x => x / 60).join('$, $')}$ hours long. $${d.map(x => x / 60).join(' + ')} = ${total / 60}$. $${total / 60} \\times ${r} = ${cashTex(v)}$`, diagram: table(['Day', 'Start', 'Finish'], days.map((x, i) => [x, h24(a[i]), h24(a[i] + d[i])])) } : null;
        },
        function averageSpeed(rng) {
            const v = rc(rng, [60, 70, 75, 80, 90]), d = 20 * ri(rng, 7, 20), stop = 5 * ri(rng, 3, 9), a = past(rng, 6, 11), km = tidy(v * d / 60), b = a + d + stop;
            return Number.isInteger(km) && d % 60 ? { clue: `A driver leaves at ${clock(a)}, stops for ${n(stop)} minutes and arrives at ${clock(b)}, after ${n(km)} km. Find the average speed while driving.`, ...amount(v, ' km/h'), worked: `The trip takes ${hoursMinutes(b - a)}. Driving takes $${b - a} - ${stop} = ${d}$ minutes. $${km} \\div ${d} \\times 60 = ${v}$` } : null;
        },
        function together(rng) {
            const [p, q] = rcFresh(rng, [[12, 15], [10, 15], [12, 18], [15, 20], [18, 24], [20, 30], [16, 24]], 's6 time both'), a = 60 * ri(rng, 6, 11), g = (x, y) => (y ? g(y, x % y) : x), l = p * q / g(p, q), k = ri(rng, 2, 4);
            return { clue: `Two buses leave a stop together at ${clock(a)}. One leaves every ${n(p)} minutes and the other every ${n(q)} minutes. After ${clock(a)}, when do they leave together for the ${['', '', 'second', 'third', 'fourth'][k]} time?`, ...at(a + k * l), worked: `They leave together every $${l}$ minutes, since $${l} = ${l / p} \\times ${p}$ and $${l} = ${l / q} \\times ${q}$. $${k} \\times ${l} = ${k * l}$ minutes after ${clock(a)} is ${clock(a + k * l)}` };
        },
    ],
};

// ── Latitude and longitude ──────────────────────────────────────────────────────
const lat = (v) => `$${Math.abs(v)}$°${v < 0 ? 'S' : 'N'}`, lon = (v) => `$${Math.abs(v)}$°${v < 0 ? 'W' : 'E'}`;
const spot = ([y, x]) => `(${lat(y)}, ${lon(x)})`;
const place = (rng) => [rc(rng, [-1, 1]) * ri(rng, 5, 62), rc(rng, [-1, 1]) * ri(rng, 5, 175)];
const PLACES = [['Sydney', -34, 151], ['Perth', -32, 116], ['Tokyo', 36, 140], ['Cairo', 30, 31], ['Lima', -12, -77], ['Nairobi', -1, 37], ['Singapore', 1, 104], ['Oslo', 60, 11], ['Denver', 40, -105], ['Cape Town', -34, 18], ['Hobart', -43, 147], ['Dakar', 15, -17], ['Delhi', 29, 77]];
const globe = (...ps) => ({ type: 'globe', essential: true, places: ps.map(([name, y, x]) => ({ name, lat: y, lon: x, coords: true })) });
/** The difference between two longitudes, and how it is worked out. */
const apart = (a, b) => (a * b < 0 ? { d: Math.abs(a) + Math.abs(b), work: `They are on opposite sides of $0$°, and $${Math.abs(a)} + ${Math.abs(b)} = ${Math.abs(a) + Math.abs(b)}$` } : { d: Math.abs(a - b), work: `They are on the same side of $0$°, and $${Math.max(Math.abs(a), Math.abs(b))} - ${Math.min(Math.abs(a), Math.abs(b))} = ${Math.abs(a - b)}$` });
/** Degrees of longitude as time, at 15° an hour. */
const degTime = (d) => (d % 15 ? `$${d} \\times 4 = ${4 * d}$ minutes, or ${hoursMinutes(4 * d)}` : `$${d} \\div 15 = ${d / 15}$ hours`);
const RULE = '($15$° of longitude is $1$ hour)', RULE4 = '($1$° of longitude is $4$ minutes)';
const LOCATION = {
    Easy: [
        function words(rng) {
            const [stem, right, wrong] = rcFresh(rng, [
                ['Which line has a latitude of $0$°?', 'The Equator', ['The prime meridian', 'The International Date Line', 'The South Pole']],
                ['Which line has a longitude of $0$°?', 'The prime meridian', ['The Equator', 'The International Date Line', 'The Tropic of Capricorn']],
                ['What does the latitude of a place measure?', 'How far it is north or south of the Equator', ['How far it is east or west of the prime meridian', 'How high it is above the sea', 'How far it is from the nearest pole']],
                ['What does the longitude of a place measure?', 'How far it is east or west of the prime meridian', ['How far it is north or south of the Equator', 'How high it is above the sea', 'How far it is from the Date Line']],
                ['Which line is close to a longitude of $180$°?', 'The International Date Line', ['The prime meridian', 'The Equator', 'The Tropic of Cancer']],
                ['Through how many degrees does the Earth turn in one hour?', '$15$°', ['$24$°', '$30$°', '$60$°']],
            ], 's6 loc words');
            return { ...mcq(rng, stem, [right, ...wrong]), worked: right === '$15$°' ? 'The Earth turns $360$° in $24$ hours: $360 \\div 24 = 15$' : right };
        },
        function write(rng) {
            const p = place(rng);
            return { clue: `A ship is ${n(Math.abs(p[0]))} degrees ${p[0] < 0 ? 'south' : 'north'} of the Equator and ${n(Math.abs(p[1]))} degrees ${p[1] < 0 ? 'west' : 'east'} of the prime meridian. Write its position, with latitude first.`, ...say(spot(p)), worked: `The latitude is ${lat(p[0])} and the longitude is ${lon(p[1])}` };
        },
        function further(rng) {
            const a = rc(rng, PLACES), b = rc(rng, PLACES), north = rng() < 0.5;
            if (a[0] === b[0] || Math.abs(a[1] - b[1]) < 5 || Math.abs(apart(a[2], b[2]).d) > 125) return null;
            const w = (north ? a[1] > b[1] : a[1] < b[1]) ? a : b;
            return { clue: `Which place is further ${north ? 'north' : 'south'}, ${a[0]} or ${b[0]}?`, ...say(w[0]), worked: `Their latitudes are ${lat(a[1])} and ${lat(b[1])}, so ${w[0]} is further ${north ? 'north' : 'south'}`, diagram: globe(a, b) };
        },
        function sameSide(rng) {
            const s = rc(rng, [-1, 1]), a = s * ri(rng, 5, 80), b = s * (Math.abs(a) + ri(rng, 8, 90));
            return { clue: `Two towns have longitudes of ${lon(a)} and ${lon(b)}. Find the difference between their longitudes.`, ...say(`$${Math.abs(b - a)}$°`), worked: apart(a, b).work };
        },
        function toHours(rng) {
            const h = ri(rng, 2, 11);
            return { clue: `The longitudes of two places differ by ${n(15 * h)}°. Find the difference between their times. ${RULE}`, ...amount(h, ' hours'), worked: degTime(15 * h) };
        },
        function aheadOrBehind(rng) {
            const a = place(rng)[1], b = place(rng)[1];
            if (Math.abs(a - b) < 15 || apart(a, b).d > 170) return null;
            const e = a > b ? a : b;
            return { clue: `Place P has a longitude of ${lon(a)} and place Q has a longitude of ${lon(b)}. In which place is the time ahead?`, ...say(e === a ? 'P' : 'Q'), worked: `Places further east are ahead in time, and ${lon(e)} is further east` };
        },
        function moveNorth(rng) {
            const a = -ri(rng, 20, 45), d = ri(rng, 5, 15), x = ri(rng, 110, 155);
            return { clue: `A plane at ${spot([a, x])} flies ${n(d)}° due ${d % 2 ? 'north' : 'south'}. Write its new position.`, ...say(spot([d % 2 ? a + d : a - d, x])), worked: `The longitude stays the same. The latitude is $${Math.abs(a)} ${d % 2 ? '-' : '+'} ${d} = ${d % 2 ? Math.abs(a) - d : Math.abs(a) + d}$ south` };
        },
    ],
    Medium: [
        function opposite(rng) {
            const a = ri(rng, 10, 95), b = -ri(rng, 10, 80);
            return { clue: `Find the difference between the longitudes of ${lon(a)} and ${lon(b)}.`, ...say(`$${a - b}$°`), worked: apart(a, b).work, diagram: { type: 'number-line', essential: true, from: -90, to: 105, step: 15, labelEvery: 2, marks: [{ v: b, s: `${-b}°W` }, { v: a, s: `${a}°E` }] } };
        },
        function globeTime(rng) {
            const a = rc(rng, PLACES), b = rc(rng, PLACES), d = apart(a[2], b[2]);
            if (a[0] === b[0] || d.d < 20 || d.d > 125 || Math.abs(a[1] - b[1]) < 8) return null;
            return { clue: `Use the longitudes to find the difference between the times at ${a[0]} and ${b[0]}. ${RULE4}`, ...time(4 * d.d), worked: `${d.work}. ${degTime(d.d)}`, diagram: globe(a, b) };
        },
        function timeThere(rng) {
            const a = 15 * ri(rng, -7, 11), b = 15 * ri(rng, -7, 11), h = (b - a) / 15, t = past(rng, 9, 14, 15);
            if (Math.abs(h) < 2 || Math.abs(h) > 12 || a * b === 0 || t + 60 * h < 60 || t + 60 * h >= DAY) return null;
            return { clue: `It is ${clock(t)} at a place with a longitude of ${lon(a)}. What is the time at a longitude of ${lon(b)}? ${RULE}`, ...at(t + 60 * h), worked: `${apart(a, b).work}. ${degTime(Math.abs(b - a))}. ${lon(b)} is further ${h > 0 ? 'east' : 'west'}, where it is ${clock(t + 60 * h)}` };
        },
        function minutesToo(rng) {
            const s = rc(rng, [-1, 1]), a = s * ri(rng, 5, 70), d = ri(rng, 16, 88);
            return d % 15 ? { clue: `Two places have longitudes of ${lon(a)} and ${lon(a + s * d)}. Find the difference between their times in hours and minutes. ${RULE4}`, ...time(4 * d), worked: `${apart(a, a + s * d).work}. ${degTime(d)}` } : null;
        },
        function sunrise(rng) {
            const d = ri(rng, 3, 28), t = past(rng, 5, 7);
            return { clue: `Two towns are on the same latitude, ${n(d)}° of longitude apart. The sun rises at ${clock(t)} in the eastern town. When does it rise in the western town, by the clock in the eastern town? ${RULE4}`, ...at(t + 4 * d), worked: `The sun takes $${d} \\times 4 = ${4 * d}$ minutes to reach the western town. ${span(4 * d)} after ${clock(t)} is ${clock(t + 4 * d)}` };
        },
        function latDifference(rng) {
            const a = -ri(rng, 8, 50), b = ri(rng, 8, 55), x = rc(rng, [-1, 1]) * ri(rng, 10, 170);
            return { clue: `A plane flies due north from ${spot([a, x])} to ${spot([b, x])}. Through how many degrees of latitude does it fly?`, ...say(`$${b - a}$°`), worked: `They are on opposite sides of the Equator: $${-a} + ${b} = ${b - a}$` };
        },
        function cross(rng) {
            const x = ri(rng, 10, 60), d = x + ri(rng, 10, 60), east = rng() < 0.5, y = place(rng)[0];
            return { clue: `A ship at ${spot([y, east ? -x : x])} sails ${n(d)}° due ${east ? 'east' : 'west'}. Write its new position.`, ...say(spot([y, east ? d - x : x - d])), worked: `The latitude stays the same. The ship crosses $0$°, and $${d} - ${x} = ${d - x}$, so its longitude is ${lon(east ? d - x : x - d)}` };
        },
    ],
    Hard: [
        function otherDay(rng) {
            const a = 15 * ri(rng, 6, 11), b = -15 * ri(rng, 1, 7), h = (a - b) / 15, t = ri(rng, 1, 5) * DAY + past(rng, 1, 11, 15), east = rng() < 0.4, u = east ? t + 660 : t, v = east ? u + 60 * h : u - 60 * h;
            return dayOf(u) !== dayOf(v) && h <= 17 ? { clue: `At a longitude of ${lon(east ? b : a)} it is ${when(u)}. Find the day and time at a longitude of ${lon(east ? a : b)}. ${RULE}`, ...say(when(v)), worked: `The longitudes differ by $${a} + ${-b} = ${a - b}$°, or $${h}$ hours. ${lon(east ? a : b)} is further ${east ? 'east, so its time is later' : 'west, so its time is earlier'}. The time is ${when(v)}` } : null;
        },
        function findLongitude(rng) {
            const a = 5 * ri(rng, 2, 20), h = ri(rng, 2, 10), east = rng() < 0.5, b = east ? a + 15 * h : a - 15 * h, t = past(rng, 8, 11, 15);
            return Math.abs(b) <= 175 && b !== 0 && t + (east ? 60 : -60) * h > 0 && t + 60 * h < DAY ? { clue: `At town P, with a longitude of ${lon(a)}, it is ${clock(t)}. At town Q it is ${clock(t + (east ? 60 : -60) * h)} on the same day. Find the longitude of Q. ${RULE}`, ...say(lon(b)), worked: `The times differ by $${h}$ hours, which is $${h} \\times 15 = ${15 * h}$°. Q is ${east ? 'ahead, so it is further east' : 'behind, so it is further west'}. ${b > 0 ? `$${a} ${east ? '+' : '-'} ${15 * h} = ${b}$` : `$${15 * h} - ${a} = ${-b}$, west of $0$°`}` } : null;
        },
        function noon(rng) {
            const a = ri(rng, 110, 150), late = 4 * ri(rng, 3, 12), m = 15 * Math.round(a / 15), d = late / 4;
            return { clue: `The sun is highest at ${clock(720)} at a longitude of ${lon(m)}. At a town in the same time zone, it is highest at ${clock(720 + late)}. Find the longitude of the town. ${RULE4}`, ...say(lon(m - d)), worked: `The sun is $${late}$ minutes later there. $${late} \\div 4 = ${d}$°. The town is further west, at $${m} - ${d} = ${m - d}$°` };
        },
        function flight(rng) {
            const a = 15 * ri(rng, 6, 10), b = 15 * ri(rng, 1, 4), h = (a - b) / 15, fly = 30 * ri(rng, 9, 26), t = past(rng, 7, 13, 15), end = t + fly - 60 * h;
            return end < DAY && end > 0 ? { clue: `A plane leaves a city at ${lon(a)} at ${clock(t)} and flies for ${span(fly)} to a city at ${lon(b)}. Use the longitudes to find the local time when it lands. ${RULE}`, ...at(end), worked: `The cities differ by $${a} - ${b} = ${a - b}$°, or $${h}$ hours. At the first city it is ${clock(t + fly)} on landing${t + fly >= DAY ? ' the next day' : ''}. The second city is $${h}$ hours behind, at ${clock(end)}` } : null;
        },
        function turn(rng) {
            const t = ri(rng, 5, 23) * 10, deg = t / 4;
            return { clue: `Through what angle does the Earth turn in ${hoursMinutes(t)}? ($360$° takes $24$ hours)`, ...say(`$${deg}$°`), worked: `In one hour it turns $360 \\div 24 = 15$°. ${hoursMinutes(t)} is $${t}$ minutes. $${t} \\div 60 \\times 15 = ${deg}$` };
        },
        function twoShips(rng) {
            const a = ri(rng, 20, 70), b = -ri(rng, 20, 70), e = 5 * ri(rng, 1, 4), w = 5 * ri(rng, 1, 4), k = ri(rng, 2, 4), d = a + k * e - (b - k * w), y = -ri(rng, 10, 40);
            return d % 15 && d <= 180 ? { clue: `Two ships are at ${spot([y, a])} and ${spot([y, b])}. Each day the first sails ${n(e)}° east and the second sails ${n(w)}° west. Find the difference between their local times after ${n(k)} days. ${RULE4}`, ...time(4 * d), worked: `They move $${k} \\times (${e} + ${w}) = ${k * (e + w)}$° further apart. $${a} + ${-b} + ${k * (e + w)} = ${d}$. ${degTime(d)}` } : null;
        },
        function threeTowns(rng) {
            const [a, b, c] = shuffled(rng, [ri(rng, 100, 150), ri(rng, 10, 60), -ri(rng, 20, 75)]), t = [['P', a], ['Q', b], ['R', c]], order = [...t].sort((p, q) => p[1] - q[1]);
            if (order[2][1] - order[0][1] > 180) return null;
            return { clue: `Towns P, Q and R have longitudes of ${lon(a)}, ${lon(b)} and ${lon(c)}. Put them in order, from the earliest local time to the latest, and find the time between the first and the last. ${RULE4}`, ...say(`${order.map(p => p[0]).join(', ')}, with ${hoursMinutes(4 * (order[2][1] - order[0][1]))} between`), worked: `The local time is earliest in the west. $${order[2][1]} + ${-order[0][1]} = ${order[2][1] - order[0][1]}$. ${degTime(order[2][1] - order[0][1])}` };
        },
    ],
};

// ── Time zones and UTC ──────────────────────────────────────────────────────────
/** An offset in minutes as it is written: UTC+9:30. */
const utc = (m) => (m ? `UTC$${m < 0 ? '-' : '+'}${Math.floor(Math.abs(m) / 60)}$${m % 60 ? `:$${Math.abs(m) % 60}$` : ''}` : 'UTC$+0$');
// Cities with the same offset all year.
const CITIES = [['Tokyo', 540], ['Singapore', 480], ['Dubai', 240], ['Nairobi', 180], ['New Delhi', 330], ['Kathmandu', 345], ['Bangkok', 420], ['Lagos', 60], ['Johannesburg', 120], ['Reykjavik', 0], ['Buenos Aires', -180], ['Lima', -300], ['Phoenix', -420], ['Honolulu', -600], ['Brisbane', 600], ['Perth', 480]];
const AUS = [['Sydney', 600, 60], ['Melbourne', 600, 60], ['Hobart', 600, 60], ['Canberra', 600, 60], ['Adelaide', 570, 60], ['Brisbane', 600, 0], ['Darwin', 570, 0], ['Perth', 480, 0]];
const twoOf = (rng, list, key) => { const a = rcFresh(rng, list, key), b = rc(rng, list); return a[0] === b[0] ? null : [a, b]; };
const zoneTable = (rows) => table(['City', 'Time zone'], rows.map(([c, m]) => [c, utc(m).replace(/\$/g, '')]));
const shift = (m) => (m > 0 ? 'ahead of' : 'behind');
const ZONES = {
    Easy: [
        function fromUtc(rng) {
            const [c, m] = rcFresh(rng, CITIES.filter(x => x[1]), 's6 zone from'), t = past(rng, 0, 23, 15), v = t + m;
            return v >= 0 && v < DAY ? { clue: `${c} is ${utc(m)}. What time is it in ${c} when it is ${h24(t)} UTC?`, ...at(v), worked: `${c} is ${span(Math.abs(m))} ${shift(m)} UTC. ${hoursMinutes(Math.abs(m))} ${m > 0 ? 'after' : 'before'} ${h24(t)} it is ${h24(v)}` } : null;
        },
        function toUtc(rng) {
            const [c, m] = rcFresh(rng, CITIES.filter(x => x[1]), 's6 zone to'), t = past(rng, 0, 23, 15), v = t - m;
            return v >= 0 && v < DAY ? { clue: `It is ${clock(t)} in ${c}, which is ${utc(m)}. What is the time in UTC, in 24-hour time?`, ...say(h24(v)), worked: `UTC is ${span(Math.abs(m))} ${shift(-m)} ${c}. The time is ${h24(v)}` } : null;
        },
        function apartBy(rng) {
            const p = twoOf(rng, CITIES, 's6 zone apart');
            if (!p || p[0][1] * p[1][1] <= 0 || p[0][1] === p[1][1]) return null;
            const d = Math.abs(p[0][1] - p[1][1]);
            return { clue: `${p[0][0]} is ${utc(p[0][1])} and ${p[1][0]} is ${utc(p[1][1])}. Find the difference between their times.`, ...time(d), worked: `The offsets are ${hoursMinutes(Math.abs(p[0][1]))} and ${hoursMinutes(Math.abs(p[1][1]))} on the same side of UTC, so the difference is ${hoursMinutes(d)}` };
        },
        function winter(rng) {
            const p = twoOf(rng, AUS, 's6 zone aus'), t = past(rng, 7, 20);
            if (!p || p[0][1] === p[1][1]) return null;
            const [a, b] = p, d = b[1] - a[1];
            return { clue: `In July, ${a[0]} is ${utc(a[1])} and ${b[0]} is ${utc(b[1])}. What time is it in ${b[0]} when it is ${clock(t)} in ${a[0]}?`, ...at(t + d), worked: `${b[0]} is ${span(Math.abs(d))} ${shift(d)} ${a[0]}. The time is ${clock(t + d)}` };
        },
        function whichSaves(rng) {
            const [a] = rcFresh(rng, [['Queensland'], ['Western Australia'], ['the Northern Territory']], 's6 zone dst'), wrong = shuffled(rng, ['New South Wales', 'Victoria', 'South Australia', 'Tasmania']).slice(0, 3);
            return { ...mcq(rng, 'Which of these does not use daylight saving time?', [a[0].toUpperCase() + a.slice(1), ...wrong]), worked: `${a[0].toUpperCase() + a.slice(1)} keeps the same time all year` };
        },
        function meaning(rng) {
            const h = ri(rng, 2, 11), back = rng() < 0.5;
            return { ...mcq(rng, `A city is ${utc(back ? -60 * h : 60 * h)}. What does this mean?`, [`Its time is ${n(h)} hours ${back ? 'behind' : 'ahead of'} UTC`, `Its time is ${n(h)} hours ${back ? 'ahead of' : 'behind'} UTC`, `It is ${n(h)}° ${back ? 'west' : 'east'} of the prime meridian`, `It is ${n(h)} hours by plane from the prime meridian`]), worked: `A ${back ? 'minus' : 'plus'} sign means ${back ? 'behind' : 'ahead of'} UTC, by $${h}$ hours` };
        },
    ],
    Medium: [
        function table2(rng) {
            const rows = shuffled(rng, CITIES).slice(0, 4), [a, b] = rows, t = past(rng, 6, 20, 15), v = t + b[1] - a[1], d = b[1] - a[1];
            return d && v >= 0 && v < DAY ? { clue: `It is ${clock(t)} in ${a[0]}. What time is it in ${b[0]}?`, ...at(v), worked: `The difference between ${utc(a[1])} and ${utc(b[1])} is ${hoursMinutes(Math.abs(d))}. ${b[0]} is ${shift(d)} ${a[0]}, so it is ${clock(v)}`, diagram: zoneTable(rows) } : null;
        },
        function summer(rng) {
            const p = twoOf(rng, AUS, 's6 zone summer'), t = past(rng, 7, 20);
            if (!p || !(p[0][2] || p[1][2])) return null;
            const [a, b] = p, d = b[1] + b[2] - a[1] - a[2];
            if (!d || d === b[1] - a[1]) return null;
            const save = [a, b].filter(x => x[2]), only = save[0][0];
            return { clue: `In standard time, ${a[0]} is ${utc(a[1])} and ${b[0]} is ${utc(b[1])}. In January, only ${only} has daylight saving, with clocks $1$ hour forward. What time is it in ${b[0]} when it is ${clock(t)} in ${a[0]}?`, ...at(t + d), worked: `With daylight saving, ${only} is ${utc(save[0][1] + 60)}. ${b[0]} is ${span(Math.abs(d))} ${shift(d)} ${a[0]}. The time is ${clock(t + d)}` };
        },
        function nextDay(rng) {
            const [c, m] = rcFresh(rng, CITIES.filter(x => Math.abs(x[1]) >= 300), 's6 zone day'), t = ri(rng, 1, 5) * DAY + (m > 0 ? past(rng, 16, 23, 15) : past(rng, 1, 5, 15)), v = t + m;
            return dayOf(v) !== dayOf(t) ? { clue: `It is ${h24(t)} UTC on ${dayOf(t)}. ${c} is ${utc(m)}. Find the day and time in ${c}.`, ...say(when(v)), worked: `${c} is ${span(Math.abs(m))} ${shift(m)} UTC. This goes past midnight, to ${when(v)}` } : null;
        },
        function offset(rng) {
            const [, m] = rcFresh(rng, CITIES.filter(x => x[1]), 's6 zone offset'), t = past(rng, 1, 22, 15), v = t + m;
            return v >= 0 && v < DAY ? { clue: `When it is ${h24(t)} UTC, it is ${h24(v)} on the same day in a city. Write the city's time zone in the form UTC$+3$ or UTC$-3$.`, ...say(utc(m)), worked: `The city is ${m > 0 ? 'ahead' : 'behind'}. The difference is ${hoursMinutes(Math.abs(m))}` } : null;
        },
        function eitherSide(rng) {
            const p = twoOf(rng, CITIES, 's6 zone either');
            if (!p || p[0][1] * p[1][1] >= 0) return null;
            const [a, b] = p[0][1] > 0 ? p : [p[1], p[0]], d = a[1] - b[1];
            return { clue: `${p[0][0]} is ${utc(p[0][1])} and ${p[1][0]} is ${utc(p[1][1])}. How far ahead is ${a[0]}?`, ...time(d), worked: `${a[0]} is ${hoursMinutes(a[1])} ahead of UTC and ${b[0]} is ${hoursMinutes(-b[1])} behind it. Together this is ${hoursMinutes(d)}` };
        },
        function broadcast(rng) {
            const [c, m] = rcFresh(rng, CITIES.filter(x => x[0] !== 'Brisbane' && x[0] !== 'Perth'), 's6 zone match'), what = rcFresh(rng, ['football match', 'tennis final', 'concert', 'rocket launch'], 's6 zone show'), t = past(rng, 9, 22, 15), v = t + 600 - m;
            return { clue: `A ${what} in ${c} starts at ${clock(t)} local time on Saturday. ${c} is ${utc(m)} and Brisbane is ${utc(600)}. When does it start in Brisbane?`, ...say(when(5 * DAY + v)), worked: `Brisbane is ${span(600 - m)} ahead of ${c}. The start is ${when(5 * DAY + v)}` };
        },
        function clocksChange(rng) {
            const back = rng() < 0.5, a = past(rng, 20, 24, 15), d = 30 * ri(rng, 13, 20), real = back ? d + 60 : d - 60;
            // The hour that is skipped, or happens twice, can't be when the shift ends.
            if (a + d < DAY + 195) return null;
            return { clue: `${back ? 'When daylight saving ends, clocks go back $1$ hour at $3$:$00$ am' : 'When daylight saving starts, clocks go forward $1$ hour at $2$:$00$ am'}. That night a nurse works from ${clock(a)} to ${clock(a + d)}. How long is the shift really?`, ...time(real), worked: `By the clock it is ${hoursMinutes(d)}. The change ${back ? 'adds an hour' : 'takes an hour away'}, so the shift is ${hoursMinutes(real)}` };
        },
    ],
    Hard: [
        function landing(rng) {
            const [a, b] = twoOf(rng, CITIES, 's6 zone fly') || [];
            if (!a || Math.abs(a[1] - b[1]) < 120) return null;
            const t = ri(rng, 0, 4) * DAY + past(rng, 7, 23), fly = 5 * ri(rng, 60, 170), d = b[1] - a[1], v = t + fly + d;
            return { clue: `A plane leaves ${a[0]} (${utc(a[1])}) at ${when(t)} and flies for ${span(fly)} to ${b[0]} (${utc(b[1])}). Find the local day and time when it lands.`, ...say(when(v)), worked: `In ${a[0]} it is ${when(t + fly)} on landing. ${b[0]} is ${hoursMinutes(Math.abs(d))} ${shift(d)} ${a[0]}. The local time is ${when(v)}` };
        },
        function howLong(rng) {
            const [a, b] = twoOf(rng, CITIES, 's6 zone long') || [];
            if (!a || a[1] === b[1]) return null;
            const t = past(rng, 6, 12), fly = 5 * ri(rng, 60, 130), d = b[1] - a[1], v = t + fly + d;
            return v > t && v < DAY ? { clue: `A plane leaves ${a[0]} (${utc(a[1])}) at ${clock(t)} and lands in ${b[0]} (${utc(b[1])}) at ${clock(v)} on the same day, both in local time. How long is the flight?`, ...time(fly), worked: `${b[0]} is ${hoursMinutes(Math.abs(d))} ${shift(d)} ${a[0]}. In ${a[0]} it is ${clock(t + fly)} on landing${t + fly >= DAY ? ' the next day' : ''}. The flight takes ${hoursMinutes(fly)}` } : null;
        },
        function callWindow(rng) {
            const [a, b] = twoOf(rng, CITIES, 's6 zone call') || [];
            if (!a) return null;
            const d = b[1] - a[1], lo = Math.max(540, 540 - d), hi = Math.min(1020, 1020 - d);
            return d && hi - lo >= 60 ? { clue: `Offices in ${a[0]} (${utc(a[1])}) and ${b[0]} (${utc(b[1])}) are open from ${clock(540)} to ${clock(1020)}, local time. Between which times in ${a[0]} are both offices open?`, ...say(`${clock(lo)} to ${clock(hi)}`), worked: `${b[0]} is ${hoursMinutes(Math.abs(d))} ${shift(d)} ${a[0]}. Its office hours are ${clock(540 - d)} to ${clock(1020 - d)}, ${a[0]} time. Both are open from ${clock(lo)} to ${clock(hi)}` } : null;
        },
        function savingBoth(rng) {
            const [a, b] = twoOf(rng, AUS, 's6 zone dst fly') || [];
            if (!a || a[2] === b[2]) return null;
            const t = past(rng, 7, 15), fly = 5 * ri(rng, 20, 62), d = b[1] + b[2] - a[1] - a[2], v = t + fly + d, w = a[2] ? a : b;
            return { clue: `In standard time, ${a[0]} is ${utc(a[1])} and ${b[0]} is ${utc(b[1])}. In January, only ${w[0]} has daylight saving. A plane leaves ${a[0]} at ${clock(t)} and flies for ${span(fly)}. What is the local time when it lands in ${b[0]}?`, ...at(v), worked: `With daylight saving, ${w[0]} is ${utc(w[1] + 60)}${d ? ` and ${b[0]} is ${hoursMinutes(Math.abs(d))} ${shift(d)} ${a[0]}` : ', the same as the other city'}. In ${a[0]} it is ${clock(t + fly)} on landing. The local time is ${clock(v)}` };
        },
        function connection(rng) {
            const [a, b] = twoOf(rng, CITIES, 's6 zone connect') || [];
            if (!a || Math.abs(a[1] - b[1]) < 60) return null;
            const t = past(rng, 6, 11), fly = 5 * ri(rng, 40, 110), d = b[1] - a[1], v = t + fly + d, wait = 5 * ri(rng, 9, 40);
            return v > 300 && v + wait < DAY ? { clue: `A plane leaves ${a[0]} (${utc(a[1])}) at ${clock(t)} and flies for ${span(fly)} to ${b[0]} (${utc(b[1])}). The next flight leaves ${b[0]} at ${clock(v + wait)} local time that day. How long is there between the flights?`, ...time(wait), worked: `In ${a[0]} it is ${clock(t + fly)} on landing. In ${b[0]} it is ${hoursMinutes(Math.abs(d))} ${d > 0 ? 'later' : 'earlier'}, or ${clock(v)}. From then to ${clock(v + wait)} is ${hoursMinutes(wait)}` } : null;
        },
        function leaveBy(rng) {
            const [a, b] = twoOf(rng, CITIES, 's6 zone leave') || [];
            if (!a || a[1] === b[1]) return null;
            const due = ri(rng, 2, 4) * DAY + past(rng, 8, 18, 15), fly = 15 * ri(rng, 20, 56), d = b[1] - a[1], v = due - d - fly;
            return { clue: `A plane has to land in ${b[0]} (${utc(b[1])}) at ${when(due)}. The flight from ${a[0]} (${utc(a[1])}) takes ${span(fly)}. When does it leave ${a[0]}, in local time?`, ...say(when(v)), worked: `${b[0]} is ${hoursMinutes(Math.abs(d))} ${shift(d)} ${a[0]}. It lands at ${when(due - d)}, ${a[0]} time. $${Math.floor(fly / 60)}$ h${fly % 60 ? ` $${fly % 60}$ min` : ''} before that is ${when(v)}` };
        },
        function threeWay(rng) {
            const rows = shuffled(rng, CITIES).slice(0, 3), [a, b, c] = rows, t = 2 * DAY + past(rng, 8, 20, 30), u = t + b[1] - a[1], v = t + c[1] - a[1];
            return b[1] !== a[1] && c[1] !== a[1] && c[1] !== b[1] && (dayOf(u) !== dayOf(t) || dayOf(v) !== dayOf(t)) ? { clue: `A video call starts in ${a[0]} at ${when(t)}. Find the day and time that it starts in the other two cities.`, ...say(`${b[0]} ${clock(u)} ${dayOf(u).slice(0, 3)}, ${c[0]} ${clock(v)} ${dayOf(v).slice(0, 3)}`), worked: `${b[0]} is ${hoursMinutes(Math.abs(b[1] - a[1]))} ${shift(b[1] - a[1])} ${a[0]}: ${when(u)}. ${c[0]} is ${hoursMinutes(Math.abs(c[1] - a[1]))} ${shift(c[1] - a[1])} ${a[0]}: ${when(v)}`, diagram: zoneTable(rows) } : null;
        },
    ],
};

export const TIME_KINDS = { elapsed: ELAPSED, location: LOCATION, zones: ZONES };
