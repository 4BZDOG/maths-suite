// =============================================================
// generators/topics/primary/positionAngles.js
// Position, angles and moving shapes for Stages 1 to 3. The ops sit in two topics:
//   Length and Perimeter (Geometric measure): position (Stages 1 to 3) and angles (Stages 2 and 3).
//   Shapes and Area (Two-dimensional spatial structure): transform (Stage 2).
//
//   Stage 1 (MA1-GM-01): left, right, above, below and between on a grid; moves and half and quarter turns.
//   Stage 2 (MA2-GM-01, -03, MA2-2DS-02): grid references, compass directions and routes; angles
//     compared with a right angle and in turns; slides, flips and turns of a shape.
//   Stage 3 (MA3-GM-01, -03): points on the first-quadrant coordinate plane; measuring angles with a
//     protractor; angles on a straight line, at a point and in a right angle.
// =============================================================

import { ri, rc } from '../../genUtils.js';
import { shuffled } from '../../shared/primary.js';

const who = (rng) => rc(rng, ['Ava', 'Leo', 'Isla', 'Kai', 'Mia', 'Ravi', 'Zoe', 'Finn', 'Noor', 'Jack', 'Amira', 'Tom']);
const byRank = (table) => {
    const op = {};
    for (const d of ['Easy', 'Medium', 'Hard']) op[d] = Array.from({ length: Math.max(...Object.values(table).map(t => t[d].length)) }, (_, i) => i).map(i => (rng, lvl) => { const k = table[lvl.rank]?.[d]?.[i]; return k ? k(rng, lvl) : null; });
    return op;
};
const LET = 'ABCDEFGHIJ';

// ─── A grid with things in some squares ──────────────────────────────────────
const THINGS = ['Cat', 'Dog', 'Ball', 'Tree', 'Car', 'Bike', 'Kite', 'Hat', 'Fish', 'Duck', 'Shell', 'Boat'];
function board(rng, n = 6, cols = 5, rows = 4) {
    const cells = shuffled(rng, Array.from({ length: cols * rows }, (_, k) => [k % cols, Math.floor(k / cols)])).slice(0, n);
    const names = shuffled(rng, THINGS).slice(0, n);
    const items = cells.map(([c, r], i) => ({ c, r, s: names[i] }));
    return { cols, rows, items, at: (c, r) => items.find(it => it.c === c && it.r === r) };
}
const map = (B, extra = {}) => ({ type: 'grid-map', essential: true, cols: B.cols, rows: B.rows, items: B.items, ...extra });
const ref = (it) => `${LET[it.c]}${it.r + 1}`;
const lc = (s) => s.toLowerCase();
const pairs = (B, test) => B.items.flatMap(a => B.items.filter(b => b !== a && test(a, b)).map(b => [a, b]));
const lr = (dx) => (dx > 0 ? `${dx} right` : dx < 0 ? `${-dx} left` : '');
const ud = (dy) => (dy > 0 ? `${dy} up` : dy < 0 ? `${-dy} down` : '');
const ew = (dx) => (dx > 0 ? `${dx} east` : dx < 0 ? `${-dx} west` : '');
const ns = (dy) => (dy > 0 ? `${dy} north` : dy < 0 ? `${-dy} south` : '');
const both = (...parts) => parts.filter(Boolean).join(', ');

const posS1 = {
    Easy: [
        (rng) => { const B = board(rng), P = pairs(B, (a, b) => b.r === a.r && b.c === a.c - 1); if (!P.length) return null; const [a, b] = rc(rng, P); return { clue: `What is just to the left of the ${lc(a.s)}?`, answer: b.s, diagram: map(B), worked: `Look one square to the left of the ${lc(a.s)}: the ${lc(b.s)}` }; },
        (rng) => { const B = board(rng), P = pairs(B, (a, b) => b.c === a.c && b.r === a.r + 1); if (!P.length) return null; const [a, b] = rc(rng, P); return { clue: `What is just above the ${lc(a.s)}?`, answer: b.s, diagram: map(B), worked: `Look one square up from the ${lc(a.s)}: the ${lc(b.s)}` }; },
        (rng) => { const B = board(rng), P = pairs(B, (a, b) => b.c === a.c && b.r === a.r - 1); if (!P.length) return null; const [a, b] = rc(rng, P); return { clue: `What is just below the ${lc(a.s)}?`, answer: b.s, diagram: map(B), worked: `Look one square down from the ${lc(a.s)}: the ${lc(b.s)}` }; },
        (rng) => { const B = board(rng), P = pairs(B, (a, b) => b.r === a.r && b.c === a.c + 1); if (!P.length) return null; const [a, b] = rc(rng, P); return { clue: `What is just to the right of the ${lc(a.s)}?`, answer: b.s, diagram: map(B), worked: `Look one square to the right of the ${lc(a.s)}: the ${lc(b.s)}` }; },
        (rng) => { const B = board(rng), P = pairs(B, (a, b) => b.r === a.r && b.c !== a.c); if (!P.length) return null; const [a, b] = rc(rng, P); const w = a.c < b.c ? 'Left' : 'Right'; return { clue: `Is the ${lc(a.s)} to the left or to the right of the ${lc(b.s)}?`, answer: w, diagram: map(B), worked: `They are in the same row, and the ${lc(a.s)} is further ${lc(w)}: ${lc(w)}` }; },
        (rng) => { const B = board(rng), P = pairs(B, (a, b) => b.c === a.c && b.r !== a.r); if (!P.length) return null; const [a, b] = rc(rng, P); const w = a.r > b.r ? 'Above' : 'Below'; return { clue: `Is the ${lc(a.s)} above or below the ${lc(b.s)}?`, answer: w, diagram: map(B), worked: `They are in the same column, and the ${lc(a.s)} is ${lc(w)} it: ${lc(w)}` }; },
    ],
    Medium: [
        (rng) => { const B = board(rng), P = pairs(B, (a, b) => b.r === a.r && b.c > a.c + 1); if (!P.length) return null; const [a, b] = rc(rng, P); const d = b.c - a.c; return { clue: `How many squares to the right of the ${lc(a.s)} is the ${lc(b.s)}?`, answer: String(d), diagram: map(B), worked: `Count the moves along the row: $${d}$` }; },
        (rng) => { const B = board(rng, 7), P = pairs(B, (a, b) => b.r === a.r && b.c === a.c + 2 && B.at(a.c + 1, a.r)); if (!P.length) return null; const [a, b] = rc(rng, P); const m = B.at(a.c + 1, a.r); return { clue: `What is between the ${lc(a.s)} and the ${lc(b.s)}?`, answer: m.s, diagram: map(B), worked: `The square between them holds the ${lc(m.s)}` }; },
        (rng) => { const B = board(rng), it = rc(rng, B.items), n = ri(rng, 1, 3); const t = B.at(it.c, it.r + n); if (!t) return null; return { clue: `Start at the ${lc(it.s)}. Move $${n}$ ${n === 1 ? 'square' : 'squares'} up. What do you reach?`, answer: t.s, diagram: map(B), worked: `Up $${n}$ from the ${lc(it.s)}: the ${lc(t.s)}` }; },
        (rng) => { const B = board(rng), it = rc(rng, B.items), n = ri(rng, 1, 4); const t = B.at(it.c + n, it.r) || B.at(it.c - n, it.r); if (!t) return null; const w = t.c > it.c ? 'right' : 'left'; return { clue: `Start at the ${lc(it.s)}. Move $${n}$ ${n === 1 ? 'square' : 'squares'} to the ${w}. What do you reach?`, answer: t.s, diagram: map(B), worked: `${w === 'right' ? 'Right' : 'Left'} $${n}$ from the ${lc(it.s)}: the ${lc(t.s)}` }; },
        (rng) => { const B = board(rng), [a, b, c] = shuffled(rng, B.items); const db = Math.abs(a.c - b.c) + Math.abs(a.r - b.r), dc = Math.abs(a.c - c.c) + Math.abs(a.r - c.r); if (db === dc) return null; const n = db < dc ? b : c; return { clue: `Which is nearer to the ${lc(a.s)}, moving along the squares: the ${lc(b.s)} or the ${lc(c.s)}?`, answer: n.s, diagram: map(B), worked: `The ${lc(b.s)} is $${db}$ moves away and the ${lc(c.s)} $${dc}$: the ${lc(n.s)}` }; },
        (rng) => { const B = board(rng), P = pairs(B, (a, b) => b.c !== a.c && b.r !== a.r); if (!P.length) return null; const [a, b] = rc(rng, P); const ans = both(lr(b.c - a.c), ud(b.r - a.r)); return { clue: `Give directions from the ${lc(a.s)} to the ${lc(b.s)}: how many squares left or right, then up or down?`, answer: ans, diagram: map(B), worked: `Across first, then up or down: ${ans}` }; },
    ],
    Hard: [
        (rng) => { const B = board(rng), it = rc(rng, B.items), dx = ri(rng, -3, 3), dy = ri(rng, 1, 3); const t = B.at(it.c + dx, it.r + dy); if (!t || !dx) return null; return { clue: `Start at the ${lc(it.s)}. Move $${Math.abs(dx)}$ ${Math.abs(dx) === 1 ? 'square' : 'squares'} to the ${dx > 0 ? 'right' : 'left'}, then $${dy}$ up. What do you reach?`, answer: t.s, diagram: map(B), worked: `${lr(dx)}, then ${ud(dy)}: the ${lc(t.s)}` }; },
        (rng) => { const B = board(rng), P = pairs(B, (a, b) => b.c !== a.c && b.r !== a.r); if (!P.length) return null; const [a, b] = rc(rng, P); const path = [[a.c, a.r], [b.c, a.r], [b.c, b.r]]; return { clue: `Follow the arrow from the ${lc(a.s)}. Which thing does it end at?`, answer: b.s, diagram: map(B, { path }), worked: `The arrow goes ${lr(b.c - a.c)}, then ${ud(b.r - a.r)}, and stops at the ${lc(b.s)}` }; },
        (rng) => { const B = board(rng), P = pairs(B, (a, b) => b.c !== a.c && b.r !== a.r); if (!P.length) return null; const [a, b] = rc(rng, P); const d = Math.abs(b.c - a.c) + Math.abs(b.r - a.r); return { clue: `How many squares do you move to go from the ${lc(a.s)} to the ${lc(b.s)}, going only across and up or down?`, answer: String(d), diagram: map(B), worked: `$${Math.abs(b.c - a.c)}$ across and $${Math.abs(b.r - a.r)}$ up or down: $${Math.abs(b.c - a.c)} + ${Math.abs(b.r - a.r)} = ${d}$` }; },
        (rng) => { const [face, turn, ans] = rc(rng, [['the door', 'a half turn', 'Away from the door'], ['the board', 'a half turn', 'Away from the board'], ['the window', 'a full turn', 'Towards the window']]); const n = who(rng); return { clue: `${n} faces ${face} and makes ${turn}. Is ${n} now facing towards or away from ${face}?`, answer: ans, worked: `${turn === 'a half turn' ? 'A half turn faces the other way' : 'A full turn comes all the way back round'}: ${lc(ans)}` }; },
        (rng) => { const B = board(rng), top = Math.max(...B.items.map(i => i.r)); const row = B.items.filter(i => i.r === top); if (row.length !== 1) return null; return { clue: 'Which thing is in the highest row?', answer: row[0].s, diagram: map(B), worked: `Only the ${lc(row[0].s)} is in row ${top + 1}` }; },
        (rng) => { const [turns, ans, why] = rc(rng, [['two quarter turns', 'A half turn', 'Two quarters make a half'], ['four quarter turns', 'A full turn', 'Four quarters make a whole'], ['two half turns', 'A full turn', 'Two halves make a whole']]); return { clue: `${who(rng)} makes ${turns} the same way. What turn is that altogether?`, answer: ans, worked: `${why}: ${lc(ans)}` }; },
    ],
};

const compass = (B, extra = {}) => map(B, { compass: true, ...extra });
const DIR = (dx, dy) => `${dy > 0 ? 'north' : dy < 0 ? 'south' : ''}${dx && dy ? '-' : ''}${dx > 0 ? 'east' : dx < 0 ? 'west' : ''}`;
const posS2 = {
    Easy: [
        (rng) => { const B = board(rng, 6, 6, 5), it = rc(rng, B.items); return { clue: `What is in square ${ref(it)}?`, answer: it.s, diagram: map(B), worked: `Go along to column ${LET[it.c]} and up to row ${it.r + 1}: the ${lc(it.s)}` }; },
        (rng) => { const B = board(rng, 6, 6, 5), it = rc(rng, B.items); return { clue: `Which square is the ${lc(it.s)} in?`, answer: ref(it), diagram: map(B), worked: `Column ${LET[it.c]}, row ${it.r + 1}: ${ref(it)}` }; },
        (rng) => { const B = board(rng, 6, 6, 5), P = pairs(B, (a, b) => (a.c === b.c) !== (a.r === b.r)); if (!P.length) return null; const [a, b] = rc(rng, P); const d = DIR(a.c - b.c, a.r - b.r); return { clue: `Is the ${lc(a.s)} north, south, east or west of the ${lc(b.s)}?`, answer: d[0].toUpperCase() + d.slice(1), diagram: compass(B), worked: `North is up the page: the ${lc(a.s)} is ${d} of the ${lc(b.s)}` }; },
        (rng) => { const B = board(rng, 7, 6, 5), P = pairs(B, (a, b) => b.c === a.c && b.r === a.r + 1); if (!P.length) return null; const [a, b] = rc(rng, P); return { clue: `What is in the square just north of the ${lc(a.s)}?`, answer: b.s, diagram: compass(B), worked: `One square up the page from ${ref(a)} is ${ref(b)}: the ${lc(b.s)}` }; },
        (rng) => { const B = board(rng, 7, 6, 5), P = pairs(B, (a, b) => b.r === a.r && b.c === a.c + 1); if (!P.length) return null; const [a, b] = rc(rng, P); return { clue: `What is in the square just east of the ${lc(a.s)}?`, answer: b.s, diagram: compass(B), worked: `East is to the right: ${ref(b)}, the ${lc(b.s)}` }; },
        (rng) => { const c = ri(rng, 1, 4), r = ri(rng, 2, 5), d = rc(rng, [[0, -1, 'south'], [0, 1, 'north'], [1, 0, 'east'], [-1, 0, 'west']]); const t = `${LET[c + d[0]]}${r + d[1]}`; return { clue: `On a grid map with north up the page, which square is just ${d[2]} of ${LET[c]}${r}?`, answer: t, worked: `${d[2] === 'north' || d[2] === 'south' ? 'The column stays and the row changes' : 'The row stays and the column changes'}: ${t}` }; },
    ],
    Medium: [
        (rng) => { const D = ['north', 'east', 'south', 'west'], i = ri(rng, 0, 3), [k, t] = rc(rng, [[1, 'a quarter turn clockwise'], [2, 'a half turn'], [3, 'a three-quarter turn clockwise'], [-1, 'a quarter turn anticlockwise']]); const e = D[(i + k + 4) % 4]; const n = who(rng); return { clue: `${n} faces ${D[i]} and makes ${t}. Which way is ${n} facing now?`, answer: e[0].toUpperCase() + e.slice(1), worked: `${cap(t)} from ${D[i]}: ${e}` }; },
        (rng) => { const B = board(rng, 6, 6, 5), it = rc(rng, B.items), dx = ri(rng, -3, 3), dy = ri(rng, -2, 2); const t = B.at(it.c + dx, it.r + dy); if (!t || !dx || !dy) return null; return { clue: `Start at the ${lc(it.s)}. Go ${ew(dx)} and ${ns(dy)}. What do you reach?`, answer: t.s, diagram: compass(B), worked: `From ${ref(it)}, ${ew(dx)} then ${ns(dy)} reaches ${ref(t)}: the ${lc(t.s)}` }; },
        (rng) => { const B = board(rng, 6, 6, 5), P = pairs(B, (a, b) => b.c !== a.c && b.r !== a.r); if (!P.length) return null; const [a, b] = rc(rng, P); const ans = both(ew(b.c - a.c), ns(b.r - a.r)); return { clue: `Describe how to get from the ${lc(a.s)} to the ${lc(b.s)}: east or west first, then north or south.`, answer: ans, diagram: compass(B), worked: `${ref(a)} to ${ref(b)}: ${ans}` }; },
        (rng) => { const B = board(rng, 6, 6, 5), P = pairs(B, (a, b) => b.c !== a.c && b.r !== a.r); if (!P.length) return null; const [a, b] = rc(rng, P); const ans = both(ns(b.r - a.r), ew(b.c - a.c)); return { clue: `Write the route the arrow shows from the ${lc(a.s)}.`, answer: ans, diagram: compass(B, { path: [[a.c, a.r], [a.c, b.r], [b.c, b.r]] }), worked: `First ${ns(b.r - a.r)}, then ${ew(b.c - a.c)}: ${ans}` }; },
        (rng) => { const c = ri(rng, 0, 2), r = ri(rng, 1, 5), n = ri(rng, 2, 3); const t = `${LET[c + n]}${r}`; return { clue: `Which square is $${n}$ squares east of ${LET[c]}${r}?`, answer: t, worked: `Move along $${n}$ columns: ${LET[c]} to ${LET[c + n]}, so ${t}` }; },
        (rng) => { const B = board(rng, 6, 6, 5), P = pairs(B, (a, b) => b.c !== a.c && b.r !== a.r); if (!P.length) return null; const [a, b] = rc(rng, P); const d = DIR(a.c - b.c, a.r - b.r); return { clue: `In which direction is the ${lc(a.s)} from the ${lc(b.s)}: north-east, north-west, south-east or south-west?`, answer: d[0].toUpperCase() + d.slice(1), diagram: compass(B), worked: `It is ${ns(a.r - b.r)} and ${ew(a.c - b.c)}: ${d}` }; },
        (rng) => { const B = board(rng, 6, 6, 5), P = pairs(B, (a, b) => b.c === a.c && b.r > a.r); if (!P.length) return null; const [a, b] = rc(rng, P); return { clue: `How many squares north of the ${lc(a.s)} is the ${lc(b.s)}?`, answer: String(b.r - a.r), diagram: compass(B), worked: `Row ${a.r + 1} to row ${b.r + 1}: $${b.r - a.r}$` }; },
    ],
    Hard: [
        (rng) => { const B = board(rng, 7, 6, 5), it = rc(rng, B.items), m = [ri(rng, 1, 3), ri(rng, 1, 2), -1]; const t = B.at(it.c + m[0] + m[2], it.r + m[1]); if (!t) return null; return { clue: `Start at the ${lc(it.s)}. Go ${ew(m[0])}, ${ns(m[1])}, then ${ew(m[2])}. What do you reach?`, answer: t.s, diagram: compass(B), worked: `${ref(it)}, then ${ew(m[0])}, ${ns(m[1])} and ${ew(m[2])} ends at ${ref(t)}: the ${lc(t.s)}` }; },
        (rng) => { const B = board(rng, 7, 6, 5), P = pairs(B, (a, b) => b.c === a.c + 1 && b.r === a.r + 1); if (!P.length) return null; const [a, b] = rc(rng, P); return { clue: `What is in the square just north-east of the ${lc(a.s)}?`, answer: b.s, diagram: compass(B), worked: `One east and one north of ${ref(a)} is ${ref(b)}: the ${lc(b.s)}` }; },
        (rng) => { const B = board(rng, 6, 6, 5), P = pairs(B, (a, b) => b.c !== a.c && b.r !== a.r); if (!P.length) return null; const [a, b] = rc(rng, P); const d = Math.abs(b.c - a.c) + Math.abs(b.r - a.r); return { clue: `What is the shortest route from the ${lc(a.s)} to the ${lc(b.s)}, in squares, moving only north, south, east or west?`, answer: String(d), diagram: compass(B), worked: `$${Math.abs(b.c - a.c)}$ east or west and $${Math.abs(b.r - a.r)}$ north or south: $${d}$` }; },
        (rng) => { const [a, b, t] = rc(rng, [['east', 'south', 'A quarter turn clockwise'], ['north', 'west', 'A quarter turn anticlockwise'], ['west', 'east', 'A half turn'], ['south', 'west', 'A quarter turn clockwise']]); return { clue: `${who(rng)} faces ${a} and turns to face ${b}. What turn was it?`, answer: t, answerDisplay: /quarter/.test(t) ? `${t} (or three quarters of a turn ${/anticlockwise/.test(t) ? 'clockwise' : 'anticlockwise'})` : t, worked: `From ${a} round to ${b}: ${lc(t)}` }; },
        (rng) => { const c = ri(rng, 2, 4), r = ri(rng, 3, 5), w = ri(rng, 1, 2), s = ri(rng, 1, 2); const t = `${LET[c - w]}${r - s}`; return { clue: `On a grid map, start at ${LET[c]}${r}. Move ${w} west and ${s} south. Which square do you reach?`, answer: t, worked: `West moves back ${w} ${w === 1 ? 'column' : 'columns'} and south down ${s} ${s === 1 ? 'row' : 'rows'}: ${t}` }; },
    ],
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const pts = (rng, n, X = 8, Y = 6) => { const used = new Set(), out = []; while (out.length < n) { const p = [ri(rng, 0, X), ri(rng, 0, Y)], k = p.join(); if (!used.has(k) && (p[0] || p[1])) { used.add(k); out.push(p); } } return out; };
const plane = (list, extra = {}) => ({ type: 'grid-map', essential: true, mode: 'points', cols: 8, rows: 6, items: list.map(([c, r], i) => ({ c, r, s: 'ABCDEFG'[i] })), ...extra });
const xy = ([x, y]) => `(${x}, ${y})`;
const posS3 = {
    Easy: [
        (rng) => { const P = pts(rng, 3), i = ri(rng, 0, 2); return { clue: `What are the coordinates of point ${'ABC'[i]}?`, answer: xy(P[i]), diagram: plane(P), worked: `Go across $${P[i][0]}$, then up $${P[i][1]}$: $${xy(P[i])}$` }; },
        (rng) => { const P = pts(rng, 4), i = ri(rng, 0, 3); return { clue: `Which point is at $${xy(P[i])}$?`, answer: 'ABCD'[i], diagram: plane(P), worked: `Across $${P[i][0]}$ and up $${P[i][1]}$ is point ${'ABCD'[i]}` }; },
        (rng) => { const P = pts(rng, 3), i = ri(rng, 0, 2), w = rc(rng, ['x', 'y']); return { clue: `What is the ${w}-coordinate of point ${'ABC'[i]}?`, answer: String(P[i][w === 'x' ? 0 : 1]), diagram: plane(P), worked: `Point ${'ABC'[i]} is $${xy(P[i])}$, so its ${w}-coordinate is $${P[i][w === 'x' ? 0 : 1]}$` }; },
        (rng) => { const P = pts(rng, 2); if (P[0][1] === P[1][1]) return null; const hi = P[0][1] > P[1][1] ? 'A' : 'B'; return { clue: 'Which point is higher up: A or B?', answer: hi, diagram: plane(P), worked: `A has $y = ${P[0][1]}$ and B has $y = ${P[1][1]}$: ${hi}` }; },
        (rng) => { const [x, y] = [ri(rng, 0, 5), ri(rng, 0, 6)], d = ri(rng, 1, 3); return { clue: `A point at $${xy([x, y])}$ moves $${d}$ units to the right. What are its new coordinates?`, answer: xy([x + d, y]), worked: `Only $x$ changes: $${x} + ${d} = ${x + d}$, so $${xy([x + d, y])}$` }; },
        (rng) => { const [x, y] = [ri(rng, 1, 8), ri(rng, 1, 6)]; return { clue: `To plot $${xy([x, y])}$, how far do you go across and how far up from $(0, 0)$?`, answer: `${x} across, ${y} up`, worked: `The first number is across and the second is up: $${x}$ across, $${y}$ up` }; },
    ],
    Medium: [
        (rng) => { const P = pts(rng, 1, 5, 4), dx = ri(rng, 1, 3), dy = ri(rng, 1, 2); const e = [P[0][0] + dx, P[0][1] + dy]; return { clue: `Point A moves $${dx}$ right and $${dy}$ up. What are its new coordinates?`, answer: xy(e), diagram: plane(P), worked: `A is $${xy(P[0])}$: $${P[0][0]} + ${dx} = ${e[0]}$ and $${P[0][1]} + ${dy} = ${e[1]}$, so $${xy(e)}$` }; },
        (rng) => { const y = ri(rng, 0, 6), [x1, x2] = [ri(rng, 0, 3), ri(rng, 5, 8)]; return { clue: 'How many units apart are points A and B?', answer: String(x2 - x1), answerDisplay: `$${x2 - x1}$ units`, diagram: plane([[x1, y], [x2, y]]), worked: `Same $y$-coordinate, so count across: $${x2} - ${x1} = ${x2 - x1}$` }; },
        (rng) => { const [x1, y1] = [ri(rng, 0, 3), ri(rng, 0, 2)], [x2, y2] = [ri(rng, 5, 8), ri(rng, 4, 6)]; return { clue: 'A, B and C are three corners of a rectangle. What are the coordinates of the fourth corner?', answer: xy([x1, y2]), diagram: plane([[x1, y1], [x2, y1], [x2, y2]]), worked: `It lines up with A across and with C up: $${xy([x1, y2])}$` }; },
        (rng) => { const [x, y] = [ri(rng, 0, 3), ri(rng, 0, 6)], d = ri(rng, 2, 5); return { clue: `Point P is at $${xy([x, y])}$ and point Q at $${xy([x + d, y])}$. How far apart are they?`, answer: String(d), worked: `The $y$-coordinates match: $${x + d} - ${x} = ${d}$ units` }; },
        (rng) => { const y = ri(rng, 1, 6), x1 = ri(rng, 0, 3), h = ri(rng, 1, 2), x2 = x1 + 2 * h; return { clue: 'What are the coordinates of the point halfway between A and B?', answer: xy([x1 + h, y]), diagram: plane([[x1, y], [x2, y]]), worked: `Halfway from $${x1}$ to $${x2}$ is $${x1 + h}$: $${xy([x1 + h, y])}$` }; },
        (rng) => { const [x, y] = [ri(rng, 3, 8), ri(rng, 3, 6)], dx = ri(rng, 1, 3), dy = ri(rng, 1, 3); return { clue: `The point $${xy([x, y])}$ moves $${dx}$ left and $${dy}$ down. Where is it now?`, answer: xy([x - dx, y - dy]), worked: `$${x} - ${dx} = ${x - dx}$ and $${y} - ${dy} = ${y - dy}$: $${xy([x - dx, y - dy])}$` }; },
    ],
    Hard: [
        (rng) => { const [a, b] = [ri(rng, 0, 4), ri(rng, 0, 3)], s = ri(rng, 2, 3); return { clue: `A square has corners at $${xy([a, b])}$, $${xy([a + s, b])}$ and $${xy([a + s, b + s])}$. Where is the fourth corner?`, answer: xy([a, b + s]), worked: `Each side is $${s}$ long: $${xy([a, b + s])}$` }; },
        (rng) => { const [x1, y1] = [ri(rng, 0, 3), ri(rng, 0, 2)], [x2, y2] = [ri(rng, 5, 8), ri(rng, 4, 6)]; const p = 2 * (x2 - x1 + y2 - y1); return { clue: `A rectangle has opposite corners at $${xy([x1, y1])}$ and $${xy([x2, y2])}$. Each unit is $1$ cm. What is its perimeter?`, answer: String(p), answerDisplay: `${p} cm`, unit: 'cm', worked: `Sides $${x2 - x1}$ and $${y2 - y1}$: $2 \\times (${x2 - x1} + ${y2 - y1}) = ${p}$ cm` }; },
        (rng) => { const [x1, y1] = [ri(rng, 0, 3), ri(rng, 0, 2)], [x2, y2] = [ri(rng, 5, 8), ri(rng, 4, 6)]; const ar = (x2 - x1) * (y2 - y1); return { clue: `A rectangle has opposite corners at $${xy([x1, y1])}$ and $${xy([x2, y2])}$. Each unit is $1$ cm. What is its area?`, answer: String(ar), answerDisplay: `${ar} cm²`, unit: 'cm²', worked: `$${x2 - x1} \\times ${y2 - y1} = ${ar}$ cm²` }; },
        (rng) => { const A = [ri(rng, 0, 2), ri(rng, 0, 2)], B = [ri(rng, 4, 8), A[1]], C = [B[0], ri(rng, 4, 6)]; const d = B[0] - A[0] + C[1] - B[1]; return { clue: 'A path goes from A to B, then to C, along the grid lines. How many units long is it?', answer: String(d), diagram: plane([A, B, C]), worked: `A to B is $${B[0] - A[0]}$, B to C is $${C[1] - B[1]}$: $${B[0] - A[0]} + ${C[1] - B[1]} = ${d}$` }; },
        (rng) => { const x = ri(rng, 1, 6); let y = ri(rng, 1, 6); if (y === x) y = x === 6 ? 5 : x + 1; return { clue: `Is $${xy([x, y])}$ the same point as $${xy([y, x])}$?`, answer: 'No', worked: `$${xy([x, y])}$ is $${x}$ across and $${y}$ up, but $${xy([y, x])}$ is $${y}$ across and $${x}$ up: no` }; },
        (rng) => { const P = pts(rng, 3); const d = P.map(([x, y]) => x + y); const m = Math.min(...d); if (d.filter(v => v === m).length > 1) return null; const i = d.indexOf(m); return { clue: 'Which point is closest to $(0, 0)$, moving only along the grid lines?', answer: 'ABC'[i], diagram: plane(P), worked: `Add across and up: ${P.map((p, j) => `${'ABC'[j]} $${p[0]} + ${p[1]} = ${d[j]}$`).join(', ')}: ${'ABC'[i]}` }; },
    ],
};
export const position = byRank({ 1: posS1, 2: posS2, 3: posS3 });

// ─── Angles ──────────────────────────────────────────────────────────────────
const KIND = (a) => (a < 90 ? 'Acute' : a === 90 ? 'Right' : a < 180 ? 'Obtuse' : a === 180 ? 'Straight' : a < 360 ? 'Reflex' : 'Revolution');
const ang = (list) => ({ type: 'angles', essential: true, angles: list });
const one = (rng, a) => ang([{ a, rot: ri(rng, 0, 5) * 15 }]);
const pickA = (rng, k) => ({ Acute: ri(rng, 3, 8) * 10, Right: 90, Obtuse: ri(rng, 11, 16) * 10, Straight: 180, Reflex: ri(rng, 21, 33) * 10 })[k];
const set = (rng, kinds) => kinds.map((k, i) => ({ a: pickA(rng, k), rot: ri(rng, 0, 4) * 15, s: 'ABCD'[i] }));
const CLOCK = [[3, 'Right'], [9, 'Right'], [1, 'Acute'], [2, 'Acute'], [4, 'Obtuse'], [5, 'Obtuse'], [6, 'Straight']];
const angS2 = {
    Easy: [
        (rng) => { const h = rc(rng, [1, 2, 4, 5]); const w = h < 3 ? 'Smaller' : 'Larger'; return { clue: `At ${h} o'clock, is the angle between the hands of a clock smaller or larger than a right angle?`, answer: w, worked: `At $3$ o'clock the hands make a right angle, so at $${h}$ o'clock it is ${lc(w)}` }; },
        (rng) => { const n = who(rng); return { clue: `${n} folds a sheet of paper in half, then in half again. What kind of angle is the folded corner?`, answer: 'Right', worked: 'Two folds make a quarter of a turn at the corner: a right angle' }; },
        (rng) => { const [sh, n] = rc(rng, [['square', 4], ['rectangle', 4], ['right-angled triangle', 1], ['triangle with three equal sides', 0]]); return { clue: `How many right angles does a ${sh} have?`, answer: String(n), worked: `Check each corner against a square corner: $${n}$` }; },
        (rng) => { const k = rc(rng, ['Acute', 'Right', 'Obtuse']), a = pickA(rng, k); const w = { Acute: 'Smaller', Right: 'Equal', Obtuse: 'Larger' }[k]; return { clue: 'Is this angle smaller than, equal to, or larger than a right angle?', answer: w, diagram: one(rng, a), worked: `Compare it with the corner of a page: ${lc(w)}` }; },
        (rng) => { const L = set(rng, shuffled(rng, ['Acute', 'Right', 'Obtuse', 'Reflex'])), i = L.findIndex(g => g.a === 90); return { clue: 'Which angle is a right angle?', answer: L[i].s, diagram: ang(L), worked: `${L[i].s} is a square corner: a right angle` }; },
        (rng) => { const k = rc(rng, ['Acute', 'Right', 'Obtuse', 'Straight']), a = pickA(rng, k); return { clue: 'Name this angle: acute, right, obtuse or straight.', answer: k, diagram: one(rng, a), worked: `${k === 'Acute' ? 'Smaller than a right angle' : k === 'Right' ? 'A square corner' : k === 'Obtuse' ? 'Between a right angle and a straight line' : 'The arms make a straight line'}: ${lc(k)}` }; },
        (rng) => { const L = set(rng, shuffled(rng, ['Acute', 'Right', 'Obtuse', 'Straight'])), i = L.findIndex(g => g.a < 90); return { clue: 'Which angle is acute?', answer: L[i].s, diagram: ang(L), worked: `An acute angle is smaller than a right angle: ${L[i].s}` }; },
        (rng) => { const [w, n] = rc(rng, [['a straight angle', 2], ['a full turn', 4], ['a half turn', 2], ['a three-quarter turn', 3]]); return { clue: `How many right angles make ${w}?`, answer: String(n), worked: `${cap(w)} is $${n}$ right angles` }; },
        (rng) => { const L = set(rng, shuffled(rng, ['Acute', 'Right', 'Obtuse', 'Straight'])), i = L.findIndex(g => g.a > 90 && g.a < 180); return { clue: 'Which angle is obtuse?', answer: L[i].s, diagram: ang(L), worked: `An obtuse angle is bigger than a right angle but less than a straight line: ${L[i].s}` }; },
    ],
    Medium: [
        (rng) => { const L = set(rng, shuffled(rng, ['Acute', 'Right', 'Obtuse'])), o = [...L].sort((x, y) => x.a - y.a).map(g => g.s); return { clue: 'Order the angles from smallest to largest.', answer: o.join(', '), diagram: ang(L), worked: `Acute, then right, then obtuse: ${o.join(', ')}` }; },
        (rng) => { const ks = ['Acute', 'Right', 'Obtuse', 'Reflex', 'Straight'].map(() => rc(rng, ['Acute', 'Right', 'Obtuse', 'Reflex'])).slice(0, 4), L = set(rng, ks), n = L.filter(g => g.a > 90).length; return { clue: 'How many of these angles are larger than a right angle?', answer: String(n), diagram: ang(L), worked: `Count the obtuse and reflex angles: $${n}$` }; },
        (rng) => { const [t, k] = rc(rng, [['a quarter turn', 'Right'], ['a half turn', 'Straight'], ['a full turn', 'Revolution'], ['a three-quarter turn', 'Reflex']]); return { clue: `What kind of angle is ${t}: right, straight, reflex or a revolution?`, answer: k, worked: `${cap(t)} makes ${k === 'Revolution' ? 'a revolution' : `${an(lc(k))} angle`}` }; },
        (rng) => { const L = set(rng, shuffled(rng, ['Acute', 'Obtuse', 'Reflex', 'Right'])), i = L.findIndex(g => g.a > 180); return { clue: 'Which angle is a reflex angle?', answer: L[i].s, diagram: ang(L), worked: `A reflex angle is more than a straight line: ${L[i].s}` }; },
        (rng) => { const [t, n] = rc(rng, [['a three-quarter turn', 3], ['a half turn', 2], ['a full turn', 4]]); const nm = who(rng); return { clue: `${nm} turns ${t}. How many right angles has ${nm} turned through?`, answer: String(n), worked: `Each quarter turn is a right angle: $${n}$` }; },
        (rng) => { const [h, k] = rc(rng, CLOCK); return { clue: `Is the angle between the hands of a clock at ${h} o'clock acute, right, obtuse or straight?`, answer: k, worked: `The minute hand is on $12$ and the hour hand on $${h}$: ${lc(k)}` }; },
    ],
    Hard: [
        (rng) => { const [a, b, n] = rc(rng, [['north', 'south', 2], ['east', 'west', 2], ['north', 'east', 1], ['east', 'north', 3]]); return { clue: `${who(rng)} faces ${a} and turns clockwise until facing ${b}. How many right angles is that?`, answer: String(n), worked: `Each quarter turn clockwise is a right angle: $${n}$` }; },
        (rng) => { const ks = shuffled(rng, ['Acute', 'Right', 'Obtuse']), L = set(rng, ks); return { clue: 'Name angles A, B and C: acute, right or obtuse.', answer: ks.map(lc).join(', '), diagram: ang(L), worked: `Compare each with a right angle: ${ks.map((k, i) => `${'ABC'[i]} ${lc(k)}`).join(', ')}` }; },
        (rng) => { const ks = Array.from({ length: 4 }, () => rc(rng, ['Acute', 'Obtuse', 'Right'])), L = set(rng, ks), n = L.filter(g => g.a < 90).length; return { clue: 'How many acute angles are there?', answer: String(n), diagram: ang(L), worked: `Count the angles smaller than a right angle: $${n}$` }; },
        (rng) => { const a = ri(rng, 4, 8) * 10, b = a + rc(rng, [-20, 20, 30]); const L = [{ a, rot: 10, s: 'A' }, { a: b, rot: 40, s: 'B' }]; return { clue: 'Which angle is bigger, A or B?', answer: a > b ? 'A' : 'B', diagram: ang(L), worked: `The arms of ${a > b ? 'A' : 'B'} are opened wider: ${a > b ? 'A' : 'B'}` }; },
        (rng) => { const [q, n] = rc(rng, [['How many right angles does a rectangle have?', 4], ['How many right angles can a triangle have at most?', 1], ['How many right angles does a square have?', 4]]); return { clue: q, answer: String(n), worked: n === 1 ? 'Two right angles would leave no room for a third corner: $1$' : 'Every corner is a square corner: $4$' }; },
        (rng) => { const [e, t] = rc(rng, [[3, 'A quarter turn'], [6, 'A half turn'], [9, 'A three-quarter turn']]); return { clue: `The minute hand moves from $12$ to $${e}$. What turn is that?`, answer: t, worked: `$${e}$ is ${t === 'A quarter turn' ? 'a quarter' : t === 'A half turn' ? 'half' : 'three-quarters'} of the way round: ${lc(t)}` }; },
    ],
};
const an = (s) => (/^[aeiou]/.test(s) ? `an ${s}` : `a ${s}`);
const deg = (v) => ({ answer: String(v), answerDisplay: `${v}°`, unit: '°' });
const parts = (span, list) => ({ type: 'angle-parts', essential: true, span, parts: list });
const angS3 = {
    Easy: [
        (rng) => { const a = ri(rng, 2, 17) * 10; return { clue: 'What size is the angle between the two red arms?', ...deg(a), diagram: { type: 'protractor', essential: true, a }, worked: `One arm is on $0$, so read the other arm: $${a}°$` }; },
        (rng) => { const a = rc(rng, [ri(rng, 10, 85), 90, ri(rng, 95, 175), 180, ri(rng, 190, 350)]); return { clue: `Is an angle of $${a}°$ acute, right, obtuse, straight or reflex?`, answer: KIND(a), worked: `${a < 90 ? 'Less than $90°$' : a === 90 ? 'Exactly $90°$' : a < 180 ? 'Between $90°$ and $180°$' : a === 180 ? 'Exactly $180°$' : 'Between $180°$ and $360°$'}: ${lc(KIND(a))}` }; },
        (rng) => { const [w, v] = rc(rng, [['a right angle', 90], ['a straight angle', 180], ['a full turn', 360], ['a half turn', 180], ['a quarter turn', 90]]); return { clue: `How many degrees are in ${w}?`, ...deg(v), worked: `${cap(w)} is $${v}°$` }; },
        (rng) => { const a = ri(rng, 3, 15) * 10; return { clue: 'Find the missing angle on the straight line.', ...deg(180 - a), diagram: parts(180, [{ a, s: String(a) }, { a: 180 - a, s: '?' }]), worked: `Angles on a straight line add to $180°$: $180 - ${a} = ${180 - a}°$` }; },
        (rng) => { const a = ri(rng, 2, 7) * 10; return { clue: 'The two angles make a right angle. Find the missing angle.', ...deg(90 - a), diagram: parts(90, [{ a, s: String(a) }, { a: 90 - a, s: '?' }]), worked: `$90 - ${a} = ${90 - a}°$` }; },
        (rng) => { const a = rc(rng, [30, 90, 150]); return { clue: 'Is this angle about $30°$, $90°$ or $150°$?', ...deg(a), diagram: one(rng, a), worked: `${a === 90 ? 'It is a square corner' : a === 30 ? 'It is much smaller than a right angle' : 'It is much bigger than a right angle'}: about $${a}°$` }; },
    ],
    Medium: [
        (rng) => { const a = ri(rng, 6, 14) * 10, b = ri(rng, 6, 12) * 10, c = 360 - a - b; if (c < 40) return null; return { clue: 'Find the missing angle at the point.', ...deg(c), diagram: parts(360, [{ a, s: String(a) }, { a: b, s: String(b) }, { a: c, s: '?' }]), worked: `Angles at a point add to $360°$: $360 - ${a} - ${b} = ${c}°$` }; },
        (rng) => { const a = ri(rng, 3, 8) * 10, b = ri(rng, 3, 8) * 10, c = 180 - a - b; if (c < 20) return null; return { clue: 'Three angles sit on a straight line. Find the missing angle.', ...deg(c), diagram: parts(180, [{ a, s: String(a) }, { a: c, s: '?' }, { a: b, s: String(b) }]), worked: `$180 - ${a} - ${b} = ${c}°$` }; },
        (rng) => { const a = ri(rng, 4, 34) * 5; if (a % 10 === 0) return null; return { clue: 'Use the protractor to measure the angle.', ...deg(a), diagram: { type: 'protractor', essential: true, a }, worked: `The arm falls halfway between two tens: $${a}°$` }; },
        (rng) => { const [n, v] = rc(rng, [[2, 90], [3, 60], [4, 45], [6, 30]]); return { clue: `$${n}$ equal angles sit on a straight line. How big is each?`, ...deg(v), worked: `$180 \\div ${n} = ${v}°$` }; },
        (rng) => { const m = rc(rng, [10, 15, 20, 30, 45]); return { clue: `How many degrees does the minute hand turn in $${m}$ minutes?`, ...deg(6 * m), worked: `It turns $360°$ in $60$ minutes, so $6°$ a minute: $6 \\times ${m} = ${6 * m}°$` }; },
        (rng) => { const a = ri(rng, 3, 15) * 10; return { clue: `An angle of $${a}°$ and a reflex angle make a full turn at a point. How big is the reflex angle?`, ...deg(360 - a), worked: `$360 - ${a} = ${360 - a}°$` }; },
    ],
    Hard: [
        (rng) => { const a = ri(rng, 5, 10) * 10, b = ri(rng, 5, 10) * 10, c = ri(rng, 5, 9) * 10, d = 360 - a - b - c; if (d < 30) return null; return { clue: 'Four angles meet at a point. Find the missing angle.', ...deg(d), diagram: parts(360, [{ a, s: String(a) }, { a: b, s: String(b) }, { a: c, s: String(c) }, { a: d, s: '?' }]), worked: `$360 - ${a} - ${b} - ${c} = ${d}°$` }; },
        (rng) => { const [n, v] = rc(rng, [[3, 120], [4, 90], [5, 72], [6, 60], [8, 45]]); return { clue: `$${n}$ equal angles meet at a point. How big is each?`, ...deg(v), worked: `$360 \\div ${n} = ${v}°$` }; },
        (rng) => { const [k, w] = rc(rng, [[2, 'twice'], [3, 'three times'], [5, 'five times']]); const s = 180 / (k + 1); return { clue: `Two angles on a straight line: one is ${w} the other. Find the smaller angle.`, ...deg(s), worked: `$${k + 1}$ equal parts make $180°$: $180 \\div ${k + 1} = ${s}°$` }; },
        (rng) => { const h = ri(rng, 1, 6); return { clue: `What is the angle between the hands of a clock at ${h} o'clock?`, ...deg(30 * h), worked: `Each hour mark is $360 \\div 12 = 30°$: $${h} \\times 30 = ${30 * h}°$` }; },
        (rng) => { const D = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west']; const i = ri(rng, 1, 6); return { clue: `${who(rng)} faces north and turns clockwise to face ${D[i]}. How many degrees is the turn?`, ...deg(45 * i), worked: `Each step between compass points is $45°$: $${i} \\times 45 = ${45 * i}°$` }; },
        (rng) => { const a = ri(rng, 2, 8) * 10; return { clue: `An angle of $${a}°$ and two equal angles sit on a straight line. How big is each equal angle?`, ...deg((180 - a) / 2), worked: `$180 - ${a} = ${180 - a}$, then $${180 - a} \\div 2 = ${(180 - a) / 2}°$` }; },
    ],
};
export const angles = byRank({ 2: angS2, 3: angS3 });

// ─── Slides, flips and turns (Stage 2) ───────────────────────────────────────
const PIECES = [[[0, 0], [0, 1], [0, 2], [1, 0]], [[0, 0], [0, 1], [0, 2], [1, 1], [1, 2]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [1, 0], [2, 0], [2, 1]]];
const norm = (cells) => { const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1])); return cells.map(([x, y]) => [x - mx, y - my]); };
const flip = (cells) => norm(cells.map(([x, y]) => [-x, y]));
const turn = (cells, q) => norm(cells.map(([x, y]) => (q === 1 ? [y, -x] : q === 2 ? [-x, -y] : [-y, x])));
const width = (cells) => Math.max(...cells.map(c => c[0])) + 1;
const at = (cells, dx, dy) => cells.map(([x, y]) => [x + dx, y + dy]);
// A piece is drawn as one shape with a heavy outline (the grid lines still show its squares): the
// sides of its squares, less those two squares share, joined end to end.
function outline(cells) {
    const edges = new Map();
    for (const [x, y] of cells) {
        const c = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
        c.forEach((p, i) => {
            const q = c[(i + 1) % 4];
            if (!edges.delete(`${q}>${p}`)) edges.set(`${p}>${q}`, [p, q]);
        });
    }
    const next = new Map([...edges.values()].map(([p, q]) => [String(p), q]));
    const start = [...edges.values()][0][0], pts = [start];
    for (let p = next.get(String(start)); String(p) !== String(start); p = next.get(String(p))) pts.push(p);
    // only the corners: a point in the middle of a straight side is left out
    return pts.filter((p, i) => {
        const a = pts.at(i - 1), b = pts[(i + 1) % pts.length];
        return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]);
    });
}
const sq = (cells, fill, label) => [{ pts: outline(cells), fill, sw: 3, ...(label ? { s: label, at: [cells[0][0] + 0.5, cells[0][1] + 0.5] } : {}) }];
const scene = (cols, groups) => ({ type: 'grid-map', essential: true, cols, rows: 4, items: [], shapes: groups.flatMap(([cells, fill, label]) => sq(cells, fill, label)) });
function moved(rng, how) {
    const A = rc(rng, PIECES), same = (P, Q) => JSON.stringify([...P].sort()) === JSON.stringify([...Q].sort()), qs = [1, 2, 3].filter(q => !same(turn(A, q), norm(A))), B0 = how === 'slide' ? A : how === 'flip' ? flip(A) : turn(A, rc(rng, qs));
    const dx = width(A) + ri(rng, 1, 3), dy = how === 'slide' ? ri(rng, 0, 4 - Math.max(...A.map(c => c[1])) - 1) : 0;
    const B = at(B0, dx, Math.min(dy, 4 - Math.max(...B0.map(c => c[1])) - 1));
    return { A, B, dx, dy: B[0][1] - B0[0][1], cols: Math.max(8, dx + width(B0) + 1) };
}
const transS2 = {
    Easy: [
        (rng) => { const n = ri(rng, 2, 5), m = ri(rng, 1, 4); return { clue: `${who(rng)} slides a shape $${n}$ squares to the right, then $${m}$ more ${m === 1 ? 'square' : 'squares'} to the right. How far has it slid altogether?`, answer: String(n + m), worked: `$${n} + ${m} = ${n + m}$ squares` }; },
        (rng) => { const [t, a] = rc(rng, [['a letter seen in a mirror', 'Flip'], ['a wheel spinning round', 'Turn'], ['a drawer being pulled open', 'Slide'], ['the hands of a clock moving', 'Turn'], ['a book pushed across a desk', 'Slide'], ['a pancake tossed over in the pan', 'Flip']]); return { clue: `${who(rng)} watches ${t}. Is that most like a slide, a flip or a turn?`, answer: a, worked: `${cap(t)} is ${a === 'Flip' ? 'a mirror image' : a === 'Turn' ? 'a spin about a point' : 'a move along without turning'}: ${lc(a)}` }; },
        (rng) => { const m = moved(rng, 'flip'); return { clue: 'Shape A was flipped to make B. How many small squares does B cover?', answer: String(m.A.length), diagram: scene(m.cols, [[m.A, 'gtint', 'A'], [m.B, 'mtint', 'B']]), worked: `A flip does not change the size: $${m.A.length}$` }; },
        (rng) => { const m = moved(rng, 'slide'); return { clue: 'Shape A was moved to make shape B. Was it a slide, a flip or a turn?', answer: 'Slide', diagram: scene(m.cols, [[m.A, 'gtint', 'A'], [m.B, 'mtint', 'B']]), worked: 'B points the same way as A, only in a new place: a slide' }; },
        (rng) => { const m = moved(rng, 'flip'); return { clue: 'Shape B is shape A after one move. Did A slide, flip or turn?', answer: 'Flip', diagram: scene(m.cols, [[m.A, 'gtint', 'A'], [m.B, 'mtint', 'B']]), worked: 'B is a mirror image of A: a flip' }; },
        (rng) => { const m = moved(rng, 'turn'); return { clue: 'Was shape A slid, flipped or turned to make shape B?', answer: 'Turned', diagram: scene(m.cols, [[m.A, 'gtint', 'A'], [m.B, 'mtint', 'B']]), worked: 'B is A spun round, not a mirror image: turned' }; },
        (rng) => { const A = rc(rng, PIECES), n = ri(rng, 3, 5); const B = at(A, n, 0); return { clue: 'Shape A slides along the row to B. How many squares did it move?', answer: String(n), diagram: scene(Math.max(8, n + width(A) + 1), [[A, 'gtint', 'A'], [B, 'mtint', 'B']]), worked: `Each square of A moved $${n}$ to the right: $${n}$` }; },
        (rng) => { const A = rc(rng, PIECES); return { clue: 'How many small squares make shape A?', answer: String(A.length), diagram: scene(6, [[at(A, 1, 0), 'gtint', 'A']]), worked: `Count the squares: $${A.length}$` }; },
        (rng) => { const [q, a, w] = rc(rng, [['Does a slide change the size of a shape?', 'No', 'A slide only moves it'], ['Does a flip change the size of a shape?', 'No', 'A flip only makes a mirror image'], ['Does a turn change the size of a shape?', 'No', 'A turn only spins it']]); return { clue: q, answer: a, worked: `${w}: no` }; },
    ],
    Medium: [
        (rng) => { const [q, n, w] = rc(rng, [['A square is cut along both diagonals. How many triangles are made?', 4, 'Two cuts across each other make four triangles'], ['A square is cut into quarters with one cut across and one cut down. How many small squares are made?', 4, 'One cut each way makes four squares'], ['A rectangle is cut into thirds with two straight cuts. How many rectangles are made?', 3, 'Two cuts make three pieces']]); return { clue: q, answer: String(n), worked: `${w}: $${n}$` }; },
        (rng) => { const n = ri(rng, 3, 6); return { clue: `A large square is made from small squares, $${n}$ along each side. How many small squares are there?`, answer: String(n * n), worked: `$${n} \\times ${n} = ${n * n}$` }; },
        (rng) => { const A = rc(rng, PIECES), dx = width(A) + ri(rng, 1, 3), dy = ri(rng, 1, 1); if (Math.max(...A.map(c => c[1])) + dy > 3) return null; const B = at(A, dx, dy); return { clue: 'Shape A slid to B. How many squares right and how many up?', answer: `${dx} right, ${dy} up`, diagram: scene(Math.max(8, dx + width(A) + 1), [[A, 'gtint', 'A'], [B, 'mtint', 'B']]), worked: `Follow one corner square: $${dx}$ right and $${dy}$ up` }; },
        (rng) => { const how = rc(rng, ['flip', 'turn']), m = moved(rng, how); return { clue: 'Is shape B a flip of shape A?', answer: how === 'flip' ? 'Yes' : 'No', diagram: scene(m.cols, [[m.A, 'gtint', 'A'], [m.B, 'mtint', 'B']]), worked: how === 'flip' ? 'B is a mirror image of A: yes' : 'B is A turned round, not a mirror image: no' }; },
        (rng) => { const [q, a, w] = rc(rng, [['Two equal squares are joined side by side. What shape do they make?', 'Rectangle', 'Two squares in a row make a rectangle'], ['A square is cut along one diagonal. What two shapes are made?', 'Two triangles', 'The diagonal splits it into two triangles'], ['A rectangle is cut in half across its length. What two shapes can be made?', 'Two rectangles', 'Each half is still a rectangle'], ['Two equal right-angled triangles are joined along their longest sides. What shape can they make?', 'Rectangle', 'They fit together into a rectangle']]); return { clue: q, answer: a, worked: `${w}: ${lc(a)}` }; },
        (rng) => { const A = rc(rng, PIECES), F = flip(A), T = turn(A, 2); const fx = width(A) + 1, tx = fx + width(F) + 1; const fFirst = rng() < 0.5; const groups = fFirst ? [[A, 'gtint', 'A'], [at(F, fx, 0), 'mtint', 'B'], [at(T, tx, 0), 'mtint', 'C']] : [[A, 'gtint', 'A'], [at(T, fx, 0), 'mtint', 'B'], [at(F, fx + width(T) + 1, 0), 'mtint', 'C']]; return { clue: 'Which shape, B or C, is a flip of shape A?', answer: fFirst ? 'B' : 'C', diagram: scene(Math.max(10, tx + width(T) + 1), groups), worked: `${fFirst ? 'B' : 'C'} is the mirror image; the other is A turned: ${fFirst ? 'B' : 'C'}` }; },
        (rng) => { const m = moved(rng, 'turn'); return { clue: 'Shape A was turned to make B. How many small squares does B cover?', answer: String(m.A.length), diagram: scene(m.cols, [[m.A, 'gtint', 'A'], [m.B, 'mtint', 'B']]), worked: `A turn does not change the shape: $${m.A.length}$` }; },
        (rng) => { const l = ri(rng, 2, 5), w = ri(rng, 2, 4); return { clue: `How many square tiles make a rectangle $${l}$ tiles long and $${w}$ tiles wide?`, answer: String(l * w), worked: `$${w}$ rows of $${l}$: $${l * w}$` }; },
    ],
    Hard: [
        (rng) => { const n = ri(rng, 3, 6), k = ri(rng, 2, n * n - 2); return { clue: `A large square is made from small squares, $${n}$ along each side. $${k}$ of them are shaded. How many are not shaded?`, answer: String(n * n - k), worked: `$${n} \\times ${n} = ${n * n}$ squares, and $${n * n} - ${k} = ${n * n - k}$` }; },
        (rng) => { const A = rc(rng, PIECES), T = turn(A, 1), F = flip(A); const tFirst = rng() < 0.5, first = tFirst ? T : F, second = tFirst ? F : T, x1 = width(A) + 1, x2 = x1 + width(first) + 1; return { clue: 'Shape A makes a quarter turn. Which shape, B or C, shows it?', answer: tFirst ? 'B' : 'C', diagram: scene(Math.max(10, x2 + width(second) + 1), [[A, 'gtint', 'A'], [at(first, x1, 0), 'mtint', 'B'], [at(second, x2, 0), 'mtint', 'C']]), worked: `${tFirst ? 'B' : 'C'} is A spun round; the other is a mirror image: ${tFirst ? 'B' : 'C'}` }; },
        (rng) => { const A = rc(rng, PIECES), n = ri(rng, 3, 5); return { clue: 'Describe the move from shape A to shape B.', answer: `Slide ${n} right`, diagram: scene(Math.max(8, n + width(A) + 1), [[A, 'gtint', 'A'], [at(A, n, 0), 'mtint', 'B']]), worked: `Same way up, $${n}$ squares to the right: slide ${n} right` }; },
        (rng) => { const how = rc(rng, ['slide', 'flip', 'turn']), m = moved(rng, how); const ans = how === 'slide' ? 'Slide' : how === 'flip' ? 'Flip' : 'Turn'; return { clue: 'One move takes shape A to shape B. Name the move: slide, flip or turn.', answer: ans, diagram: scene(m.cols, [[m.A, 'gtint', 'A'], [m.B, 'mtint', 'B']]), worked: how === 'slide' ? 'Same way round, new place: slide' : how === 'flip' ? 'A mirror image: flip' : 'Spun round, not mirrored: turn' }; },
        (rng) => { const A = rc(rng, PIECES); return { clue: 'Is a half turn of this shape the same as a flip of it?', answer: 'No', diagram: scene(6, [[at(A, 1, 0), 'gtint', 'A']]), worked: 'A half turn keeps the shape the same way round, but a flip makes a mirror image: no' }; },
        (rng) => { const a = ri(rng, 4, 9), b = ri(rng, 1, a - 1); return { clue: `A shape slides $${a}$ squares right, then $${b}$ squares left. What single slide gets it to the same place?`, answer: `${a - b} right`, answerDisplay: `Slide $${a - b}$ right`, worked: `$${a} - ${b} = ${a - b}$, so slide $${a - b}$ right` }; },
        (rng) => { const t = ri(rng, 5, 11); if (t === 8) return null; const k = t % 4; return { clue: `A shape makes $${t}$ quarter turns. What is the fewest quarter turns the same way that leave it looking the same?`, answer: String(k), worked: `Every $4$ quarter turns is a full turn, and $${t}$ is $${t - k}$ and $${k}$ more: $${k}$` }; },
    ],
};
export const transform = byRank({ 2: transS2 });
