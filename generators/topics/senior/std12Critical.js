// generators/topics/senior/std12Critical.js — Year 12 Standard 2, Critical path analysis (MST-12-S2-07).
// A project has at most 10 activities, drawn on the edges of a network. core/networks.js scans it forwards
// and backwards; a project is used only when it has one critical path.
//   Easy   — read a precedence table or a scanned network
//   Medium — projects of 5 to 7 activities
//   Hard   — 7 to 10 activities, dummies, delays, a time to find

import { mcq, rc, rcFresh, ri, shuffled } from '../../genUtils.js';
import { amount, merged, n, say, sheet } from '../../shared/senior.js';
import { criticalPath, precedenceTable } from '../../../core/networks.js';

const sum = (list) => list.reduce((a, b) => a + b, 0);
const list = (names) => (names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
// Each edge is the event it starts from and the event it ends at; "-" marks a dummy.
const LAYOUTS = {
    5: [{ at: { 1: [0, 1], 2: [1.7, 2.1], 3: [1.7, -0.1], 4: [3.6, 2.1], 5: [5, 1] }, edges: '12 13 24 35 45' }, { at: { 1: [0, 1], 2: [1.8, 2.1], 3: [1.8, -0.1], 4: [3.6, 1], 5: [5.2, 1] }, edges: '12 13 24 34 45' }],
    6: [{ at: { 1: [0, 1], 2: [1.7, 2.1], 3: [1.7, -0.1], 4: [3.4, 1], 5: [5, 1] }, edges: '12 13 24 34 35 45' }, { at: { 1: [0, 1], 2: [1.3, 1], 3: [2.8, 2.1], 4: [2.8, -0.1], 5: [4.6, 1] }, edges: '12 23 24 34 35 45' }],
    7: [{ at: { 1: [0, 1], 2: [1.6, 2.1], 3: [1.6, -0.1], 4: [3.5, 2.1], 5: [3.5, -0.1], 6: [5.1, 1] }, edges: '12 13 24 23 35 46 56' }, { at: { 1: [0, 1], 2: [1.6, 2.1], 3: [1.6, -0.1], 4: [3.4, 1], 5: [5, 2.1], 6: [6.4, 1] }, edges: '12 13 24 34 25 46 56' }],
    8: [{ at: { 1: [0, 1], 2: [1.6, 2.1], 3: [1.6, -0.1], 4: [3.4, 2.1], 5: [3.4, -0.1], 6: [5.1, 1] }, edges: '12 13 24 25 35 45 46 56' }],
    9: [{ at: { 1: [0, 1], 2: [1.5, 2.2], 3: [1.5, -0.2], 4: [3, 1], 5: [4.5, 2.2], 6: [4.5, -0.2], 7: [6, 1] }, edges: '12 13 24 34 25 36 46 57 67' }],
    10: [{ at: { 1: [0, 1], 2: [1.5, 2.3], 3: [1.5, -0.3], 4: [3.1, 2.3], 5: [3.1, 1], 6: [3.1, -0.3], 7: [4.8, 1.7], 8: [6.3, 0.6] }, edges: '12 13 24 25 35 36 47 57 68 78' }],
    dummy: [
        { at: { 1: [0, 1], 2: [1.7, 2.1], 3: [1.7, -0.1], 4: [3.6, 1], 5: [5.1, 1] }, edges: '12 13 23- 24 34 45' },
        { at: { 1: [0, 1], 2: [1.7, 2.1], 3: [1.7, -0.1], 4: [3.5, 2.1], 5: [3.5, -0.1], 6: [5.1, 1] }, edges: '12 13 23- 24 35 46 56' },
    ],
};
const PROJECTS = [
    { is: 'renovating a kitchen', unit: 'days', range: [1, 9] }, { is: 'building a garden shed', unit: 'days', range: [1, 8] }, { is: 'planning a school musical', unit: 'weeks', range: [1, 7] },
    { is: 'making a short film', unit: 'days', range: [2, 12] }, { is: 'setting up a market stall', unit: 'hours', range: [1, 6] }, { is: 'cooking a dinner for a crowd', unit: 'minutes', range: [5, 40, 5] },
    { is: 'opening a new shop', unit: 'weeks', range: [1, 9] }, { is: 'servicing a truck', unit: 'minutes', range: [10, 60, 5] },
];
/** A project, its scan and its story. Null when it has more than one critical path. */
function project(rng, key, size) {
    const P = rcFresh(rng, PROJECTS, `s12 project ${key}`), L = rc(rng, LAYOUTS[size]), up = rng() < 0.5, [lo, hi, s = 1] = P.range;
    const at = Object.fromEntries(Object.entries(L.at).map(([k, [x, y]]) => [k, [x, up ? y : 2 - y]])), names = [...'ABCDEFGHIJ'];
    const edges = L.edges.split(' ').map(([a, b, d]) => (d ? [+a, +b, 0, { dummy: true }] : [+a, +b, lo + s * ri(rng, 0, Math.round((hi - lo) / s)), { name: names.shift() }]));
    const net = { at, edges }, scan = criticalPath(net);
    return scan.paths.length === 1 && scan.activities.some(a => !a.critical) ? { P, net, scan, path: scan.paths[0], by: Object.fromEntries(scan.activities.map(a => [a.name, a])), u: ` ${P.unit}` } : null;
}
const draw = (Q, more = {}) => ({ type: 'activity-network', essential: true, net: Q.net, ...more });
const tableOf = (Q) => precedenceTable(Q.net, { unit: Q.P.unit });
const timed = (Q, k) => (k === 1 ? `$1$ ${Q.P.unit.slice(0, -1)}` : `${n(k)} ${Q.P.unit}`);
const spent = (Q, k) => (k === 1 ? { answer: '1', answerDisplay: timed(Q, 1) } : amount(k, Q.u));
const inUnits = (P, k) => timed({ P }, k);
const lasting = (P, k) => spent({ P, u: ` ${P.unit}` }, k);
const start = (Q) => `The network shows a project for ${Q.P.is}, with times in ${Q.P.unit}.`;
const pathSum = (Q, path = Q.path) => `$${path.map(x => Q.by[x].time).join(' + ')} = ${sum(path.map(x => Q.by[x].time))}$`;
/** Every way through the project, as lists of activity names. */
function routes(Q) {
    const end = Math.max(...Q.net.edges.map(e => e[1]));
    const go = (v) => (v === end ? [[]] : Q.net.edges.filter(e => e[0] === v).flatMap(([, b, , o]) => go(b).map(r => (o.dummy ? r : [o.name, ...r]))));
    return go(1);
}
/** The routes that lead to an activity, as sums: "$3 + 4 = 7$". */
function into(Q, name) {
    const at = Q.net.edges.find(e => e[3]?.name === name)[0];
    const go = (v) => (v === 1 ? [[]] : Q.net.edges.filter(e => e[1] === v).flatMap(([a, , , o]) => go(a).map(r => (o.dummy ? r : [...r, o.name]))));
    return go(at).filter(r => r.length);
}
const lengths = (Q, all) => all.map(r => (r.length > 1 ? `${r.join('')} is $${r.map(x => Q.by[x].time).join(' + ')} = ${sum(r.map(x => Q.by[x].time))}$` : `${r[0]} is $${Q.by[r[0]].time}$`));
const others = (rng, Q, ...skip) => shuffled(rng, Object.keys(Q.by).filter(x => !skip.includes(x)));

// ── Precedence tables and project networks ──────────────────────────────────────
const TABLES = {
    Easy: [
        function before(rng) {
            const Q = project(rng, 'before', 6), a = Q && rc(rng, Q.scan.activities.filter(x => x.after.length));
            return a ? { clue: `The table is for ${Q.P.is}. Which activities must be finished just before ${a.name} can start?`, ...say(list(a.after)), worked: `The last column of row ${a.name} shows ${list(a.after)}`, diagram: tableOf(Q) } : null;
        },
        function atOnce(rng) {
            const Q = project(rng, 'first', 7), f = Q?.scan.activities.filter(x => !x.after.length).map(x => x.name).sort();
            return f?.length ? { clue: `The table is for ${Q.P.is}. Which activities can start straight away?`, ...say(list(f)), worked: `${list(f)} ${f.length > 1 ? 'have' : 'has'} a dash in the last column, so nothing comes before ${f.length > 1 ? 'them' : 'it'}`, diagram: tableOf(Q) } : null;
        },
        function duration(rng) {
            const Q = project(rng, 'time', 6), a = Q && rc(rng, Q.scan.activities);
            return a ? { clue: `${start(Q)} How long does activity ${a.name} take?`, ...spent(Q, a.time), worked: `The edge is marked ${a.name}, $${a.time}$`, diagram: draw(Q) } : null;
        },
        function totalWork(rng) {
            const Q = project(rng, 'total', 5);
            return Q && { clue: `The table is for ${Q.P.is}. How long would it take one person to do every activity, one after another?`, ...spent(Q, sum(Q.scan.activities.map(a => a.time))), worked: `$${Object.keys(Q.by).sort().map(k => Q.by[k].time).join(' + ')} = ${sum(Q.scan.activities.map(a => a.time))}$`, diagram: tableOf(Q) };
        },
        function sameTime(rng) {
            const Q = project(rng, 'follow', 6), a = Q && rc(rng, Q.scan.activities.filter(x => Q.scan.activities.some(y => y.after.includes(x.name)))), next = a && Q.scan.activities.filter(y => y.after.includes(a.name)).map(y => y.name).sort();
            return a ? { clue: `${start(Q)} Which activities can't start until ${a.name} is finished, and come straight after it?`, ...say(list(next)), worked: `${list(next)} ${next.length > 1 ? 'start' : 'starts'} at the event where ${a.name} ends`, diagram: draw(Q) } : null;
        },
        function dummyMeaning(rng) {
            const Q = project(rng, 'dummy?', 'dummy');
            return Q && { ...mcq(rng, 'What does the dashed edge in this network show?', ['A dummy activity, which takes no time', 'An activity that can be left out', 'The longest activity', 'The critical path']), worked: 'A dummy activity takes no time. It only shows that one activity depends on another', diagram: draw(Q) };
        },
    ],
    Medium: [
        function networkToTable(rng) {
            const Q = project(rng, 'to table', 7), ok = Q?.scan.activities.filter(x => x.after.length);
            if (!Q) return null;
            const a = rc(rng, ok);
            return { clue: `${start(Q)} In a precedence table for this project, which activities go in the "After" column for ${a.name}?`, ...say(list(a.after)), worked: `${list(a.after)} ${a.after.length > 1 ? 'end' : 'ends'} at the event where ${a.name} starts`, diagram: draw(Q) };
        },
        function drawIt(rng) {
            const Q = project(rng, 'draw', rc(rng, [5, 6]));
            const ends = Q && Q.scan.activities.filter(a => !Q.scan.activities.some(b => b.after.includes(a.name))).map(a => a.name).sort();
            return Q && { clue: `Draw the network for this project, with the activities on the edges. Which activities end at the last event?`, ...say(list(ends)), worked: `No activity comes after ${list(ends)}, so ${ends.length > 1 ? 'they end' : 'it ends'} at the last event`, diagram: tableOf(Q), answerDiagram: draw(Q) };
        },
        function wrongNetwork(rng) {
            const Q = project(rng, 'match', rc(rng, [6, 7])), a = Q && rc(rng, Q.scan.activities.filter(x => x.after.length === 2)), three = a && others(rng, Q, a.name, ...a.after).slice(0, 2);
            return three?.length === 2 ? { ...mcq(rng, `${start(Q)} Which statement about ${a.name} is correct?`, [`It can start when both ${list(a.after)} are finished`, `It can start when either ${a.after.join(' or ')} is finished`, `It must be finished before ${a.after[0]} starts`, `It comes straight after ${list(three.sort())}`]), worked: `${list(a.after)} both end at the event where ${a.name} starts, so both have to be finished`, diagram: draw(Q) } : null;
        },
        function allRoutes(rng) {
            const Q = project(rng, 'routes', rc(rng, [5, 6])), r = Q && routes(Q);
            return Q && r.length <= 4 ? { clue: `${start(Q)} List every path from the first event to the last.`, ...say(r.map(x => x.join('')).join(', ')), worked: `Follow the arrows from the first event. Each choice of edge gives a new path: ${list(r.map(x => x.join('')))}`, diagram: draw(Q) } : null;
        },
        function whyDummy(rng) {
            const Q = project(rng, 'why dummy', 'dummy');
            if (!Q) return null;
            const d = Q.net.edges.find(e => e[3].dummy), a = Q.net.edges.find(e => e[1] === d[0])[3].name, b = Q.net.edges.find(e => e[1] === d[1] && !e[3].dummy)[3].name, next = Q.net.edges.find(e => e[0] === d[1])[3].name;
            return { clue: `${start(Q)} Which activities must be finished before ${next} can start?`, ...say(list([a, b].sort())), worked: `${b} ends at the event where ${next} starts. The dashed dummy also brings ${a} to that event`, diagram: draw(Q) };
        },
    ],
    Hard: [
        function drawWithDummy(rng) {
            const Q = project(rng, 'needs dummy', 'dummy');
            if (!Q) return null;
            const d = Q.net.edges.find(e => e[3].dummy), a = Q.net.edges.find(e => e[1] === d[0])[3].name, only = Q.net.edges.find(e => e[0] === d[0] && !e[3].dummy)[3].name, both = Q.net.edges.find(e => e[0] === d[1])[3].name;
            return { clue: 'Draw the network for this project, with the activities on the edges. It needs one dummy activity. Which two activities need the dummy so that they do not have the same start?', ...say(`${list([only, both].sort())}`), worked: `${only} comes after ${a} alone, but ${both} comes after ${list(Q.by[both].after)}\nSo they start at different events\nA dummy joins the end of ${a} to the start of ${both}`, diagram: tableOf(Q), answerDiagram: draw(Q) };
        },
        function drawLarge(rng) {
            const Q = project(rng, 'draw big', rc(rng, [7, 8]));
            return Q && { clue: 'Draw the network for this project, with the activities on the edges. How many events does it have, counting the start and the finish?', ...amount(Object.keys(Q.net.at).length), worked: `Activities with nothing before them leave the first event\nActivities that share the same "After" start at the same event\nThis gives $${Object.keys(Q.net.at).length}$ events`, diagram: tableOf(Q), answerDiagram: draw(Q) };
        },
        function fromWords(rng) {
            const Q = project(rng, 'words', rc(rng, [6, 7])), ends = Q && Q.scan.activities.filter(a => !Q.scan.activities.some(b => b.after.includes(a.name))).map(a => a.name).sort();
            if (!Q) return null;
            const names = Object.keys(Q.by).sort(), first = names.filter(x => !Q.by[x].after.length), rest = names.filter(x => Q.by[x].after.length);
            return { clue: `In a project for ${Q.P.is}, ${list(first)} can start straight away. ${rest.map(x => `${x} comes after ${list(Q.by[x].after)}.`).join(' ')} Draw the network with the activities on the edges. Which activities end at the last event?`, ...say(list(ends)), worked: `${list(first)} ${first.length > 1 ? 'leave' : 'leaves'} the first event\nActivities that come after the same ones start at the same event\nNothing comes after ${list(ends)}`, answerDiagram: draw(Q) };
        },
        function wrongRow(rng) {
            const Q = project(rng, 'wrong', rc(rng, [7, 8])), ok = Q?.scan.activities.filter(a => a.after.length);
            if (!Q) return null;
            const a = rc(rng, ok), bad = others(rng, Q, a.name, ...a.after).find(x => x < a.name);
            if (!bad) return null;
            return { clue: `${start(Q)} A student writes that ${a.name} comes straight after ${bad} only. Correct the entry.`, ...say(list(a.after)), worked: `Find the event where ${a.name} starts\nThe activities that end there are ${list(a.after)}\n${bad} does not end there`, diagram: draw(Q) };
        },
        function shortestStart(rng) {
            const Q = project(rng, 'all before', 9), a = Q && Q.scan.activities.at(-1), all = a && [...new Set(into(Q, a.name).flat())].sort();
            return a && all.length >= 4 && all.length < 8 ? { clue: `${start(Q)} List every activity that has to be finished before ${a.name} can start.`, ...say(list(all)), worked: `Just before ${a.name}: ${list(a.after)}\nNow go back along the arrows from each of these to the first event\nTogether they are ${list(all)}`, diagram: draw(Q) } : null;
        },
    ],
};

// Further kinds: each level has six or more, as the plan asks
const TABLES_MORE = {
    Medium: [
        function startStraight(rng) {
            const Q = project(rng, 'start straight', rc(rng, [6, 7])), first = Q && Q.scan.activities.filter(a => !a.after.length).map(a => a.name).sort();
            return first && first.length <= 3 ? { clue: `The table is for ${Q.P.is}. How many activities can start straight away, at the first event?`, ...amount(first.length), worked: `An activity with nothing in its "After" column can start at once\nThat is ${list(first)}, so there are $${first.length}$`, diagram: tableOf(Q) } : null;
        },
    ],
    Hard: [
        function mostAfter(rng) {
            const Q = project(rng, 'most after', rc(rng, [7, 8]));
            if (!Q) return null;
            const count = Object.fromEntries(Object.keys(Q.by).map(k => [k, Q.scan.activities.filter(a => a.after.includes(k)).length])), top = Math.max(...Object.values(count)), best = Object.keys(count).filter(k => count[k] === top);
            return top >= 2 && best.length === 1 ? { clue: `The table is for ${Q.P.is}. Which activity is named in the "After" column of the most other activities?`, ...say(best[0]), worked: `Count how often each activity is named in the "After" column\n${best[0]} is named $${top}$ times, more than any other activity`, diagram: tableOf(Q) } : null;
        },
    ],
};

// ── Earliest and latest starting times ──────────────────────────────────────────
const RULES = [
    ['How is the earliest starting time (EST) of an activity found when two activities come before it?', 'Take the larger of the two finishing times', ['Take the smaller of the two finishing times', 'Add the two finishing times', 'Take the average of the two finishing times'], 'Both activities have to be finished first, so the later one decides'],
    ['What is the latest starting time (LST) of an activity?', 'The latest it can start without delaying the project', ['The time when the project ends', 'The earliest it can start', 'The time it takes'], 'Starting later than the LST makes the whole project finish later'],
    ['In which direction is a network scanned to find the latest starting times?', 'Backwards, from the last event', ['Forwards, from the first event', 'Along the shortest path only', 'In alphabetical order'], 'The latest times are worked out from the finish of the project'],
    ['What does the earliest starting time (EST) of an activity depend on?', 'The activities that come before it', ['The activities that come after it', 'Its own duration', 'The number of people working'], 'Everything before it has to be finished first'],
];
const scanTable = (Q, cell) => ({ type: 'table', essential: true, head: ['Activity', `Time (${Q.P.unit})`, 'EST', 'LST'], rows: Object.keys(Q.by).sort().map(k => [k, String(Q.by[k].time), ...['est', 'lst'].map(w => cell(k, w) ?? String(Q.by[k][w]))]) });
const STARTS = {
    Easy: [
        function rule(rng) {
            const [q, a, w, why] = rcFresh(rng, RULES, 's12 scan rules');
            return { ...mcq(rng, q, [a, ...w]), worked: why };
        },
        function readEarliest(rng) {
            const Q = project(rng, 'read est', 6), k = Q && rc(rng, Q.scan.activities.filter(a => a.est > 0));
            return k ? { clue: `${start(Q)} Each box shows the earliest time, then the latest time. What is the earliest starting time of ${k.name}?`, ...spent(Q, k.est), worked: `${k.name} starts at the event whose box begins with $${k.est}$`, diagram: draw(Q, { times: true }) } : null;
        },
        function simpleEst(rng) {
            const Q = project(rng, 'est', 5), k = Q && rc(rng, Q.scan.activities.filter(a => a.after.length === 1 && a.est > 0));
            return k ? { clue: `${start(Q)} Find the earliest starting time of ${k.name}.`, ...spent(Q, k.est), worked: `${k.name} can start when ${into(Q, k.name)[0].join(' and then ')} ${into(Q, k.name)[0].length > 1 ? 'are' : 'is'} finished: ${lengths(Q, into(Q, k.name))[0].replace(/^\w+ is /, '')}`, diagram: draw(Q) } : null;
        },
        function finishFromStart(rng) {
            const P = rcFresh(rng, PROJECTS, 's12 eft'), a = ri(rng, 2, 30), t = ri(rng, 2, 15), back = rng() < 0.5;
            return back ? { clue: `An activity takes ${inUnits(P, t)}. It must be finished by ${P.unit.slice(0, -1)} ${n(a + t)} of the project. What is its latest starting time?`, ...lasting(P, a), worked: `$${a + t} - ${t} = ${a}$` } : { clue: `An activity takes ${inUnits(P, t)} and has an earliest starting time of ${inUnits(P, a)}. What is the earliest that it can finish?`, ...lasting(P, a + t), worked: `$${a} + ${t} = ${a + t}$` };
        },
        function largerOne(rng) {
            const P = rcFresh(rng, PROJECTS, 's12 larger'), a = ri(rng, 5, 30), b = ri(rng, 5, 30);
            return a !== b ? { clue: `Activity F comes after D and E. D finishes at ${inUnits(P, a)} and E at ${inUnits(P, b)}. What is the earliest starting time of F?`, ...lasting(P, Math.max(a, b)), worked: `Both have to be finished, so take the larger time: $${Math.max(a, b)}$` } : null;
        },
    ],
    Medium: [
        function earliest(rng) {
            const Q = project(rng, 'est 2', 7), k = Q && rc(rng, Q.scan.activities.filter(a => into(Q, a.name).length === 2));
            return k ? { clue: `${start(Q)} Find the earliest starting time of ${k.name}.`, ...spent(Q, k.est), worked: `The paths to ${k.name}: ${lengths(Q, into(Q, k.name)).join(' and ')}. Take the longer one: $${k.est}$`, diagram: draw(Q, { times: 'blank' }), answerDiagram: draw(Q, { times: 'early' }) } : null;
        },
        function latest(rng) {
            const Q = project(rng, 'lst', rc(rng, [5, 6])), last = Q && Math.max(...Q.net.edges.map(e => e[1])), k = Q && rc(rng, Q.net.edges.filter(e => e[1] === last).map(e => Q.by[e[3].name]));
            return k ? { clue: `${start(Q)} The project takes ${timed(Q, Q.scan.time)}. Find the latest starting time of ${k.name}.`, ...spent(Q, k.lst), worked: `${k.name} has to be finished at $${Q.scan.time}$. $${Q.scan.time} - ${k.time} = ${k.lst}$`, diagram: draw(Q) } : null;
        },
        function scanForward(rng) {
            const Q = project(rng, 'forward', rc(rng, [5, 6]));
            return Q && { clue: `${start(Q)} Scan forwards to fill in the left side of each box. What is the earliest time at the last event?`, ...spent(Q, Q.scan.time), worked: `At each event, take the longest path to it. The longest path of all is ${Q.path.join('')}: ${pathSum(Q)}`, diagram: draw(Q, { times: 'blank' }), answerDiagram: draw(Q, { times: 'early' }) };
        },
        function tableGap(rng) {
            const Q = project(rng, 'est gap', 6), k = Q && rc(rng, Q.scan.activities.filter(a => a.after.length === 2));
            return k ? { clue: `The table is for ${Q.P.is}. ${k.name} comes straight after ${list(k.after)}. Find its EST.`, ...spent(Q, k.est), worked: `${k.after.map(x => `${x} can finish at $${Q.by[x].est} + ${Q.by[x].time} = ${Q.by[x].eft}$`).join('. ')}. The larger is $${k.est}$`, diagram: scanTable(Q, (a, w) => (a === k.name ? (w === 'est' ? { q: true } : '–') : null)) } : null;
        },
        function latestTwo(rng) {
            const Q = project(rng, 'lst 2', 7), end = (a) => Q.scan.activities.filter(b => b.after.includes(a.name)), k = Q && rc(rng, Q.scan.activities.filter(a => end(a).length === 2));
            return k ? { clue: `${end(k).map(x => `${x.name} has a latest starting time of ${timed(Q, x.lst)}`).join(' and ')}. Both come straight after ${k.name}, which takes ${timed(Q, k.time)}. Find the latest starting time of ${k.name}.`, ...spent(Q, k.lst), worked: `${k.name} has to be finished by the smaller of these, $${k.lft}$. $${k.lft} - ${k.time} = ${k.lst}$` } : null;
        },
    ],
    Hard: [
        function bothTimes(rng) {
            const Q = project(rng, 'both', rc(rng, [7, 8])), k = Q && rc(rng, Q.scan.activities.filter(a => !a.critical && a.est > 0));
            return k ? { clue: `${start(Q)} Find the earliest and the latest starting times of ${k.name}.`, ...say(`EST $${k.est}$, LST $${k.lst}$`), worked: `Longest path to ${k.name}: $${k.est}$\nThe project takes $${Q.scan.time}$, on ${Q.path.join('')}, and ${k.name} has to be finished by $${k.lft}$\nLST: $${k.lft} - ${k.time} = ${k.lst}$`, diagram: draw(Q, { times: 'blank' }), answerDiagram: draw(Q, { times: true }) } : null;
        },
        function fullScan(rng) {
            const Q = project(rng, 'scan', rc(rng, [7, 8])), end = Q && Math.max(...Q.net.edges.map(e => e[1])), k = Q && Q.scan.activities.find(a => a.critical && Q.net.edges.find(e => e[3].name === a.name)[1] === end);
            return k ? { clue: `${start(Q)} Scan forwards, then backwards, to fill in every box. What is the latest starting time of ${k.name}?`, ...spent(Q, k.lst), worked: `Forwards, the longest path is ${Q.path.join('')}: ${pathSum(Q)}\nBackwards from $${Q.scan.time}$, ${k.name} has to be finished at $${k.lft}$\n$${k.lft} - ${k.time} = ${k.lst}$`, diagram: draw(Q, { times: 'blank' }), answerDiagram: draw(Q, { times: true }) } : null;
        },
        function missingTime(rng) {
            const Q = project(rng, 'missing', 7), k = Q && rc(rng, Q.scan.activities.filter(a => a.critical && a.after.length)), P = k && into(Q, k.name).find(r => sum(r.map(x => Q.by[x].time)) === k.est && r.length > 1);
            if (!P) return null;
            const x = P.at(-1), rest = P.slice(0, -1), e = Q.by[k.name].est, T = sum(rest.map(y => Q.by[y].time));
            return { clue: `In a project for ${Q.P.is}, ${k.name} comes after ${P.join(', then ')}. This is the longest path to ${k.name}. Its EST is ${timed(Q, e)}, and ${rest.map(y => `${y} takes $${Q.by[y].time}$`).join(' and ')}. How long does ${x} take?`, ...spent(Q, Q.by[x].time), worked: `The times on the longest path add to the EST\n${rest.length > 1 ? `$${rest.map(y => Q.by[y].time).join(' + ')} = ${T}$` : `${rest[0]} takes $${T}$`}\n$${e} - ${T} = ${Q.by[x].time}$` };
        },
        function spreadsheetEst(rng) {
            const Q = project(rng, 'sheet', 6), k = Q && rc(rng, Q.scan.activities.filter(a => a.after.length === 2));
            if (!k) return null;
            const names = Object.keys(Q.by).sort(), row = (x) => names.indexOf(x) + 2, [a, b] = k.after;
            return { clue: `In this spreadsheet, column C is the earliest start and column D is the earliest finish. ${k.name} comes after ${list(k.after)}, so C${row(k.name)} holds the formula =MAX(D${row(a)},D${row(b)}). What value does it show?`, ...amount(k.est), worked: `D${row(a)} is $${Q.by[a].est} + ${Q.by[a].time} = ${Q.by[a].eft}$\nD${row(b)} is $${Q.by[b].est} + ${Q.by[b].time} = ${Q.by[b].eft}$\nMAX gives the larger, $${k.est}$`, diagram: sheet(null, [['Activity', 'Time', 'EST', 'Finish'], ...names.map(x => [x, Q.by[x].time, x === k.name ? '?' : Q.by[x].est, x === k.name ? '' : x === a || x === b ? '' : Q.by[x].eft])]) };
        },
        function lateStart(rng) {
            const Q = project(rng, 'late', rc(rng, [7, 8])), k = Q && rc(rng, Q.scan.activities.filter(a => a.float > 0)), d = k && ri(rng, 1, 4) * (Q.P.range[2] ?? 1);
            return k ? { clue: `${start(Q)} ${k.name} starts ${timed(Q, d)} after its latest starting time. When does the whole project finish?`, ...spent(Q, Q.scan.time + d), worked: `The project should take $${Q.scan.time}$, on ${Q.path.join('')}\nStarting after the LST delays the whole project by the same amount\n$${Q.scan.time} + ${d} = ${Q.scan.time + d}$`, diagram: draw(Q) } : null;
        },
    ],
};

// Further kinds: each level has six or more, as the plan asks
const STARTS_MORE = {
    Easy: [
        function firstTime(rng) {
            return { ...mcq(rng, 'An activity has nothing before it in the project. At what time can it start?', ['At time zero, at the start of the project', 'When the project finishes', 'At its latest starting time', 'When the longest activity ends']), worked: 'It is one of the first activities, so it starts at the first event' };
        },
    ],
    Medium: [
        function finishTime(rng) {
            const Q = project(rng, 'eft', rc(rng, [5, 6])), k = Q && rc(rng, Q.scan.activities.filter(a => a.est > 0));
            return k ? { clue: `${start(Q)} Find the earliest finishing time of ${k.name}.`, ...spent(Q, k.eft), worked: `${k.name} can start at $${k.est}$ and takes $${k.time}$: $${k.est} + ${k.time} = ${k.eft}$`, diagram: draw(Q, { times: 'blank' }), answerDiagram: draw(Q, { times: 'early' }) } : null;
        },
    ],
    Hard: [
        function wrongEst(rng) {
            const Q = project(rng, 'wrong est', 6), k = Q && rc(rng, Q.scan.activities.filter(a => a.after.length === 2 && Q.by[a.after[0]].eft !== Q.by[a.after[1]].eft));
            if (!k) return null;
            const [a, b] = k.after, big = Math.max(Q.by[a].eft, Q.by[b].eft), small = Math.min(Q.by[a].eft, Q.by[b].eft);
            return { clue: `${start(Q)} ${k.name} comes straight after ${list(k.after)}. A student takes the smaller of the two finishing times as the EST of ${k.name}. What is the correct EST, and how far too early is the student's answer?`, ...say(`$${big}$, and the student is $${big - small}$ too early`), worked: `${a} finishes at $${Q.by[a].eft}$ and ${b} finishes at $${Q.by[b].eft}$\nThe EST is the larger, $${big}$\n$${big} - ${small} = ${big - small}$`, diagram: draw(Q) };
        },
    ],
};

// ── Float, the critical path and the completion time ────────────────────────────
const retime = (Q, name, t) => criticalPath({ ...Q.net, edges: Q.net.edges.map(e => (e[3].name === name ? [e[0], e[1], t, e[3]] : e)) });
const gantt = (Q, more = {}) => ({ type: 'gantt', essential: true, net: Q.net, unit: Q.P.unit, ...more });
const CRITICAL = {
    Easy: [
        function floatOf(rng) {
            const P = rcFresh(rng, PROJECTS, 's12 float'), a = ri(rng, 2, 30), f = ri(rng, 0, 12);
            return { clue: `An activity has an earliest starting time of ${inUnits(P, a)} and a latest starting time of ${inUnits(P, a + f)}. Find its float time.`, ...lasting(P, f), worked: `$${a + f} - ${a} = ${f}$` };
        },
        function isCritical(rng) {
            const Q = project(rng, 'crit?', 6), yes = rng() < 0.5, k = Q && rc(rng, Q.scan.activities.filter(a => a.critical === yes));
            return k ? { clue: `The table shows a project for ${Q.P.is}. Is ${k.name} a critical activity?`, ...say(yes ? 'Yes' : 'No'), worked: `Its float is $${k.lst} - ${k.est} = ${k.float}$. A critical activity has no float`, diagram: scanTable(Q, () => null) } : null;
        },
        function readPath(rng) {
            const Q = project(rng, 'read path', rc(rng, [6, 7]));
            return Q && { clue: `The table shows a project for ${Q.P.is}. Name the critical activities.`, ...say(list([...Q.path].sort())), worked: 'They are the ones whose EST and LST are equal, so they have no float', diagram: scanTable(Q, () => null) };
        },
        function readGantt(rng) {
            const Q = project(rng, 'gantt', rc(rng, [6, 7])), k = Q && rc(rng, Q.scan.activities.filter(a => a.est > 0));
            return k ? { clue: `The Gantt chart shows a project for ${Q.P.is}. When does ${k.name} start, and how long does it take?`, ...say(`At ${timed(Q, k.est)}, for ${timed(Q, k.time)}`), worked: `The bar for ${k.name} goes from $${k.est}$ to $${k.eft}$, and $${k.eft} - ${k.est} = ${k.time}$`, diagram: gantt(Q, { plain: true }) } : null;
        },
        function completion(rng) {
            const Q = project(rng, 'done', 5), all = Q && routes(Q);
            return Q && { clue: `${start(Q)} Find the shortest time to complete the project.`, ...spent(Q, Q.scan.time), worked: `The paths: ${lengths(Q, all).join(' and ')}. The project takes as long as its longest path, $${Q.scan.time}$`, diagram: draw(Q), answerDiagram: draw(Q, { critical: true }) };
        },
        function delayFloat(rng) {
            const P = rcFresh(rng, PROJECTS, 's12 delay'), f = ri(rng, 1, 8), d = ri(rng, 1, 8), v = Math.max(0, d - f);
            return { clue: `An activity has a float of ${inUnits(P, f)}. It is delayed by ${inUnits(P, d)}. By how much is the whole project delayed?`, ...(v ? lasting(P, v) : say('It is not delayed')), worked: v ? `The float takes up $${f}$ of the delay. $${d} - ${f} = ${v}$` : `The delay of $${d}$ is not more than the float of $${f}$` };
        },
    ],
    Medium: [
        function criticalOf(rng) {
            const Q = project(rng, 'path', rc(rng, [6, 7])), all = Q && routes(Q);
            return Q && all.length <= 4 ? { clue: `${start(Q)} Find the critical path and the shortest time for the project.`, ...say(`${Q.path.join('')}, ${timed(Q, Q.scan.time)}`), worked: `The paths: ${lengths(Q, all).join(', ')}. The longest is critical`, diagram: draw(Q), answerDiagram: draw(Q, { critical: true }) } : null;
        },
        function floatFromScan(rng) {
            const Q = project(rng, 'float', rc(rng, [6, 7])), k = Q && rc(rng, Q.scan.activities.filter(a => !a.critical));
            return k ? { clue: `${start(Q)} Each box shows the earliest time, then the latest time. Find the float time of ${k.name}.`, ...spent(Q, k.float), worked: `${k.name} can start at $${k.est}$ and has to finish by $${k.lft}$. $${k.lft} - ${k.est} - ${k.time} = ${k.float}$`, diagram: draw(Q, { times: true }) } : null;
        },
        function ganttCritical(rng) {
            const Q = project(rng, 'gantt float', rc(rng, [6, 7])), k = Q && rc(rng, Q.scan.activities.filter(a => !a.critical));
            return k ? { clue: `The Gantt chart shows a project for ${Q.P.is}. How long can ${k.name} be delayed without delaying the project?`, ...spent(Q, k.float), worked: `The float of ${k.name} goes from $${k.eft}$ to $${k.lft}$: $${k.lft} - ${k.eft} = ${k.float}$`, diagram: gantt(Q) } : null;
        },
        function busyAt(rng) {
            const Q = project(rng, 'busy', 7);
            if (!Q) return null;
            const t = ri(rng, 1, Q.scan.time - 1), on = Q.scan.activities.filter(a => a.est < t && t < a.eft).map(a => a.name).sort();
            return on.length > 1 && !Q.scan.activities.some(a => a.est === t || a.eft === t) ? { clue: `The Gantt chart shows a project for ${Q.P.is}, with every activity starting as early as it can. Which activities are going on at time ${n(t)}?`, ...say(list(on)), worked: `Go up from $${t}$ on the time axis. The line passes through the bars for ${list(on)}`, diagram: gantt(Q, { plain: true }) } : null;
        },
        function delayOne(rng) {
            const Q = project(rng, 'delay', 6), k = Q && rc(rng, Q.scan.activities), s = Q?.P.range[2] ?? 1, d = s * ri(rng, 1, 5);
            if (!Q) return null;
            const v = Math.max(0, d - k.float);
            return { clue: `${start(Q)} The project should take ${timed(Q, Q.scan.time)}. ${k.name} takes ${timed(Q, d)} longer than planned. How long does the project take now?`, ...spent(Q, Q.scan.time + v), worked: k.critical ? `${k.name} is on the critical path, ${Q.path.join('')}, so $${Q.scan.time} + ${d} = ${Q.scan.time + d}$` : `${k.name} has a float of $${k.float}$. ${v ? `The project is late by $${d} - ${k.float} = ${v}$, so it takes $${Q.scan.time} + ${v} = ${Q.scan.time + v}$` : `The delay fits in the float, so it still takes $${Q.scan.time}$`}`, diagram: draw(Q) };
        },
    ],
    Hard: [
        function criticalLarge(rng) {
            const Q = project(rng, 'big path', rc(rng, [8, 9, 10]));
            return Q && { clue: `${start(Q)} Find the critical path and the shortest time for the project.`, ...say(`${Q.path.join('')}, ${timed(Q, Q.scan.time)}`), worked: `Scan forwards: the earliest time at the last event is $${Q.scan.time}$\nScan backwards: ${list([...Q.path].sort())} have no float\n${pathSum(Q)}`, diagram: draw(Q, { times: 'blank' }), answerDiagram: draw(Q, { times: true, critical: true }) };
        },
        function crash(rng) {
            const Q = project(rng, 'crash', rc(rng, [7, 8])), k = Q && rc(rng, Q.scan.activities.filter(a => a.critical && a.time > 2 * (Q.P.range[2] ?? 1))), s = Q?.P.range[2] ?? 1, c = k && s * ri(rng, 1, k.time / s - 1), after = k && retime(Q, k.name, k.time - c), save = k && Q.scan.time - after.time;
            return k && after.paths.length === 1 ? { clue: `${start(Q)} The project takes ${timed(Q, Q.scan.time)}, on the path ${Q.path.join('')}. Extra workers cut the time of ${k.name} by ${timed(Q, c)}. How long does the project take now?`, ...spent(Q, after.time), worked: `${Q.path.join('')} now takes $${Q.scan.time} - ${c} = ${Q.scan.time - c}$\nCheck the other paths, because a new one may be the longest\nThe longest path is now ${after.paths[0].join('')}, which takes $${after.time}$${save < c ? '' : ''}`, diagram: draw(Q) } : null;
        },
        function wasted(rng) {
            const Q = project(rng, 'speed up', rc(rng, [7, 8])), no = Q && shuffled(rng, Q.scan.activities.filter(a => !a.critical)).slice(0, 3), yes = Q && rc(rng, Q.path);
            return no?.length === 3 ? { ...mcq(rng, `${start(Q)} One activity can be finished sooner. Which one makes the whole project shorter?`, [yes, ...no.map(a => a.name)]), worked: `The project takes as long as its critical path\nThat is ${Q.path.join('')}: ${pathSum(Q)}\nOnly ${yes} is on it`, diagram: draw(Q) } : null;
        },
        function unknownTime(rng) {
            const Q = project(rng, 'unknown', 7), k = Q && rc(rng, Q.scan.activities.filter(a => a.critical));
            if (!Q) return null;
            const rest = Q.path.filter(x => x !== k.name);
            return { clue: `A project for ${Q.P.is} has the critical path ${Q.path.join('')} and takes ${timed(Q, Q.scan.time)}. ${rest.map(x => `${x} takes $${Q.by[x].time}$`).join(', ')}. How long does ${k.name} take?`, ...spent(Q, k.time), worked: `The times on the critical path add to $${Q.scan.time}$\n${rest.length > 1 ? `$${rest.map(x => Q.by[x].time).join(' + ')} = ${sum(rest.map(x => Q.by[x].time))}$` : `${rest[0]} takes $${Q.by[rest[0]].time}$`}\n$${Q.scan.time} - ${sum(rest.map(x => Q.by[x].time))} = ${k.time}$` };
        },
        function mostFloat(rng) {
            const Q = project(rng, 'most float', rc(rng, [7, 8, 9])), f = Q && Math.max(...Q.scan.activities.map(a => a.float)), top = Q?.scan.activities.filter(a => a.float === f);
            return top?.length === 1 ? { clue: `${start(Q)} Which activity has the greatest float time, and what is it?`, ...say(`${top[0].name}, ${timed(Q, f)}`), worked: `Scan both ways. The project takes $${Q.scan.time}$, on ${Q.path.join('')}\n${top[0].name} has an EST of $${top[0].est}$ and an LST of $${top[0].lst}$\n$${top[0].lst} - ${top[0].est} = ${f}$, and every other float is smaller`, diagram: draw(Q, { times: 'blank' }), answerDiagram: draw(Q, { times: true }) } : null;
        },
        function fromTable(rng) {
            const Q = project(rng, 'table path', rc(rng, [6, 7]));
            return Q && { clue: `The table is for ${Q.P.is}. Draw the network, then find the critical path and the shortest time.`, ...say(`${Q.path.join('')}, ${timed(Q, Q.scan.time)}`), worked: `Draw each activity as an edge\nThe longest path is ${Q.path.join('')}\n${pathSum(Q)}`, diagram: tableOf(Q), answerDiagram: draw(Q, { critical: true }) };
        },
    ],
};

// Further kinds: each level has six or more, as the plan asks
const CRITICAL_MORE = {
    Medium: [
        function countCritical(rng) {
            const Q = project(rng, 'count crit', rc(rng, [6, 7]));
            return Q && { clue: `${start(Q)} Each box shows the earliest time, then the latest time. How many activities are critical?`, ...amount(Q.path.length), worked: `An activity is critical when its earliest and latest starting times are equal\nThat is ${list([...Q.path].sort())}, so there are $${Q.path.length}$`, diagram: draw(Q, { times: true }) };
        },
    ],
};

export const CRITICAL_2 = { project: merged(TABLES, TABLES_MORE), starts: merged(STARTS, STARTS_MORE), critical: merged(CRITICAL, CRITICAL_MORE) };

// Shared with std12Long.js
export { project, draw as drawProject, tableOf, timed, start, pathSum, retime };
