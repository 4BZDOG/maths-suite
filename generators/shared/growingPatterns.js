// generators/shared/growingPatterns.js — patterns that grow by the same amount each time, for the 'pattern' drawing.
// `of(n)` gives the drawing of Shape n, and the number of `what` in it is a × n + b.
// `each` is what one more shape adds, and `made` says what the pattern is.

const range = (n, from = 0) => Array.from({ length: Math.max(0, n) }, (_, i) => i + from);
const H = Math.sqrt(3) / 2;
/** Matchsticks with a shared side counted once. */
function sticks(list) {
    const seen = new Set();
    return list.filter(([x1, y1, x2, y2]) => {
        const key = [[x1, y1], [x2, y2]].map(p => p.map(v => (v + 0).toFixed(3)).join()).sort().join(' ');
        return !seen.has(key) && seen.add(key);
    });
}
const box = (x, y = 0) => [[x, y, x + 1, y], [x + 1, y, x + 1, y + 1], [x + 1, y + 1, x, y + 1], [x, y + 1, x, y]];
const triangle = (i) => (i % 2 ? [[i / 2, H, i / 2 + 1, H], [i / 2 + 1, H, i / 2 + 0.5, 0], [i / 2 + 0.5, 0, i / 2, H]] : [[i / 2, 0, i / 2 + 1, 0], [i / 2 + 1, 0, i / 2 + 0.5, H], [i / 2 + 0.5, H, i / 2, 0]]);
const hexagon = (i) => { const x = 2 * H * i, p = [[x, 0.5], [x + H, 0], [x + 2 * H, 0.5], [x + 2 * H, 1.5], [x + H, 2], [x, 1.5]]; return p.map((a, j) => [...a, ...p[(j + 1) % 6]]); };
const roof = (x) => [[x, 1, x + 0.5, 1 + H], [x + 0.5, 1 + H, x + 1, 1]];
const row = (n, y, x = 0) => range(n).map(i => [x + i, y]);
const column = (n, x, y = 0) => range(n).map(i => [x, y + i]);

const MATCHES = 'matchsticks', TILES = 'tiles', SEATS = 'seats';
export const GROWING = [
    { a: 3, b: 1, what: MATCHES, each: 'square', made: 'a row of squares made from matchsticks', of: (n) => ({ sticks: sticks(range(n).flatMap(i => box(i))) }) },
    { a: 2, b: 1, what: MATCHES, each: 'triangle', made: 'a row of triangles made from matchsticks', of: (n) => ({ sticks: sticks(range(n).flatMap(triangle)) }) },
    { a: 5, b: 1, what: MATCHES, each: 'hexagon', made: 'a row of hexagons made from matchsticks', of: (n) => ({ sticks: sticks(range(n).flatMap(hexagon)) }) },
    { a: 5, b: 1, what: MATCHES, each: 'house', made: 'a row of houses made from matchsticks', of: (n) => ({ sticks: sticks(range(n).flatMap(i => [...box(i), ...roof(i)])) }) },
    { a: 5, b: 2, what: MATCHES, made: 'two rows of squares made from matchsticks', of: (n) => ({ sticks: sticks(range(n).flatMap(i => [...box(i), ...box(i, 1)])) }) },
    { a: 3, b: 3, what: MATCHES, made: 'arrows made from matchsticks', of: (n) => ({ sticks: sticks([...range(n).flatMap(i => box(i)), [n, 0, n + H, 0.5], [n + H, 0.5, n, 1]]) }) },
    { a: 4, b: 0, apart: true, what: MATCHES, each: 'square', made: 'separate squares made from matchsticks', of: (n) => ({ sticks: range(n).flatMap(i => box(i * 1.4)) }) },
    { a: 3, b: 0, apart: true, what: MATCHES, each: 'triangle', made: 'separate triangles made from matchsticks', of: (n) => ({ sticks: range(n).flatMap(i => triangle(0).map(([x1, y1, x2, y2]) => [x1 + 1.35 * i, y1, x2 + 1.35 * i, y2])) }) },
    { a: 6, b: 0, apart: true, what: MATCHES, each: 'house', made: 'separate houses made from matchsticks', of: (n) => ({ sticks: range(n).flatMap(i => [...box(i * 1.4), ...roof(i * 1.4)]) }) },
    { a: 2, b: 1, what: TILES, made: 'L shapes made from square tiles', of: (n) => ({ shaded: [...column(n + 1, 0), ...row(n, 0, 1)] }) },
    { a: 3, b: 1, what: TILES, made: 'T shapes made from square tiles', of: (n) => ({ shaded: [...row(2 * n + 1, n), ...column(n, n)] }) },
    { a: 4, b: 1, what: TILES, made: 'crosses made from square tiles', of: (n) => ({ shaded: [...row(2 * n + 1, n), ...column(n, n), ...column(n, n, n + 1)] }) },
    { a: 2, b: 3, what: TILES, made: 'U shapes made from square tiles', of: (n) => ({ shaded: [...row(3, 0), ...column(n, 0, 1), ...column(n, 2, 1)] }) },
    { a: 3, b: 2, what: TILES, made: 'castles made from square tiles', of: (n) => ({ shaded: [...row(2 * n + 1, 0), ...range(n + 1).map(i => [2 * i, 1])] }) },
    { a: 2, b: 1, what: TILES, made: 'towers made from square tiles', of: (n) => ({ shaded: [...column(n, 0), ...column(n + 1, 1)] }) },
    { a: 2, b: 6, frame: true, what: 'shaded tiles', made: 'shaded tiles round a row of white tiles', of: (n) => ({ tiles: row(n, 1, 1), shaded: [...row(n + 2, 0), ...row(n + 2, 2), [0, 1], [n + 1, 1]] }) },
    { a: 2, b: 2, what: SEATS, each: 'table', made: 'square tables joined in a row', of: (n) => ({ tables: range(n).map(i => [i, 0, 1]), seats: [...range(n).flatMap(i => [[i + 0.5, -0.42], [i + 0.5, 1.42]]), [-0.42, 0.5], [n + 0.42, 0.5]] }) },
    { a: 4, b: 2, what: SEATS, each: 'table', made: 'long tables joined end to end', of: (n) => ({ tables: range(n).map(i => [2 * i, 0, 2]), seats: [...range(2 * n).flatMap(i => [[i + 0.5, -0.42], [i + 0.5, 1.42]]), [-0.42, 0.5], [2 * n + 0.42, 0.5]] }) },
    { a: 4, b: 0, apart: true, what: SEATS, each: 'table', made: 'separate square tables', of: (n) => ({ tables: range(n).map(i => [2.7 * i, 0, 1]), seats: range(n).flatMap(i => [[2.7 * i + 0.5, -0.42], [2.7 * i + 0.5, 1.42], [2.7 * i - 0.42, 0.5], [2.7 * i + 1.42, 0.5]]) }) },
];
/** The kinds of question for a level: those in `Hard5` join the ones in `Hard` for Stage 5. */
export const forStage = (table, diff, stage) => [...table[diff], ...(stage === 'Stage 5' ? table[`${diff}5`] || [] : [])];
export const drawn = (P, shapes = 3) => ({ type: 'pattern', essential: true, figures: range(shapes, 1).map(P.of) });
/** The rule as it is written in a clue or an answer: 3n + 1, or 40 - 3n when the pattern goes down. In x it is mx + c. */
export const ruleOf = (a, b, v = 'n') => {
    const an = `${Math.abs(a) === 1 ? '' : Math.abs(a)}${v}`;
    return a < 0 ? (b > 0 && v !== 'x' ? `${b} - ${an}` : `-${an}${b ? ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}` : ''}`) : `${an}${b ? ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}` : ''}`;
};
export const ruleAnswer = (a, b, V = 'T', v = 'n') => ({ answer: `${V}=${ruleOf(a, b, v)}`, answerDisplay: `$${V} = ${ruleOf(a, b, v)}$` });
/** The rule worked out at n = k, as it is written in the working: 3 \\times 20 + 1. */
export const ruleAt = (a, b, k) => (a < 0 ? `${b} - ${-a} \\times ${k}` : `${a === 1 ? k : `${a} \\times ${k}`}${b ? ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}` : ''}`);
/** How the rule is found from what is added each time and the first number. */
export const ruleSteps = (a, b, V = 'T', v = 'n') => `The numbers go ${a < 0 ? 'down' : 'up'} by $${Math.abs(a)}$, so compare them with $${ruleOf(a, 0, v)}$: when $${v} = 1$, $${ruleOf(a, 0, v)} = ${a}$, and the first number is $${a + b}$${b ? `, which is $${Math.abs(b)}$ ${b < 0 ? 'less' : 'more'}` : ''}. So $${V} = ${ruleOf(a, b, v)}$`;
