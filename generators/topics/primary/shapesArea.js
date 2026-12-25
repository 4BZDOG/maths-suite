// =============================================================
// generators/topics/primary/shapesArea.js
// Two-dimensional shapes and area for Stages 1 to 3: naming shapes and their features, lines of
// symmetry (Stage 2), area by counting squares, then in square units, then by multiplying
// (Stage 3), and the area of parallelograms and triangles (Stage 3). The focus areas this answers:
// Two-dimensional spatial structure, in each stage.
//
// The shapes are drawn from renderers/shapeGeometry.js, and every fact a question asks (sides,
// corners, right angles, lines of symmetry) is read from the same points the diagram draws.
// =============================================================

import { ri, rc } from '../../genUtils.js';
import { primaryGenerator, shuffled, andList } from '../../shared/primary.js';
import { SHAPE_KINDS, shapeCorners, rightAngleCount, symmetryLineCount, isSymmetryLine, refPoint } from '../../../renderers/shapeGeometry.js';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const nameOf = (kind) => SHAPE_KINDS[kind].name;
const sidesOf = (kind) => (SHAPE_KINDS[kind].pts ? SHAPE_KINDS[kind].pts.length : 0);
const POLY_NAME = { 3: 'triangle', 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon' };
const corners = (lvl) => (lvl.rank === 1 ? 'corners' : 'vertices');
const corner = (lvl) => (lvl.rank === 1 ? 'corner' : 'vertex');
const squareCorners = (lvl) => (lvl.rank === 1 ? 'square corners' : 'right angles');
const article = (w) => (/^[aeiou]/.test(w) ? `an ${w}` : `a ${w}`);

// The shapes each stage names. Stage 1: the common shapes; Stage 2 adds the special
// quadrilaterals and the heptagon; Stage 3 adds the triangle types.
const POOL = {
    1: ['triangle', 'tri-isosceles', 'tri-scalene', 'square', 'rectangle', 'pentagon', 'pentagon-house', 'hexagon', 'hexagon-irr', 'octagon', 'circle'],
    2: ['triangle', 'tri-scalene', 'tri-right', 'square', 'rectangle', 'rhombus', 'parallelogram', 'trapezium', 'kite', 'quad-irregular',
        'pentagon', 'pentagon-irr', 'hexagon', 'hexagon-irr', 'heptagon', 'octagon', 'octagon-irr', 'circle', 'oval', 'semicircle'],
};
POOL[3] = POOL[2].concat(['tri-isosceles', 'tri-obtuse']);
const pool = (lvl) => POOL[lvl.rank];
const polygons = (lvl) => pool(lvl).filter(k => sidesOf(k) > 0);
// A turn that keeps a shape easy to read: Stage 1 mostly upright, later stages any way round.
const turn = (rng, lvl) => (lvl.rank === 1 ? rc(rng, [0, 0, 0, 15, -15]) : rc(rng, [0, 15, 30, 45, 90, 120, 160, 200, 250, 300]));
const one = (kind, rot = 0, extra = {}) => ({ type: 'shapes', essential: true, shapes: [{ kind, rot, ...extra }] });
const row = (kinds, rng, lvl, extra = {}) => ({
    type: 'shapes', essential: true, ...extra,
    shapes: kinds.map((kind, i) => ({ kind, rot: lvl ? turn(rng, lvl) : 0, s: LETTERS[i] })),
});

// What makes a shape that shape, in the stage's words.
function describe(kind, lvl) {
    const n = sidesOf(kind), name = nameOf(kind);
    if (kind === 'circle') return 'it is perfectly round, with no straight sides and no corners, so it is a circle';
    if (kind === 'oval') return 'it is a stretched round shape with no straight sides, so it is an oval';
    if (kind === 'semicircle') return 'it is half of a circle: one curved side and one straight side';
    if (kind === 'square') return `it has $4$ equal sides and $4$ ${squareCorners(lvl)}, so it is a square`;
    if (kind === 'rectangle') return `it has $4$ sides, opposite sides equal, and $4$ ${squareCorners(lvl)}, so it is a rectangle`;
    if (kind === 'rhombus') return 'it has $4$ equal sides but no right angles, so it is a rhombus';
    if (kind === 'parallelogram') return 'it has $2$ pairs of parallel sides and no right angles, so it is a parallelogram';
    if (kind === 'trapezium') return 'it has $4$ sides with exactly one pair of parallel sides, so it is a trapezium';
    if (kind === 'kite') return 'it has $2$ pairs of equal sides next to each other, so it is a kite';
    return `it has $${n}$ straight sides and $${n}$ ${corners(lvl)}, so it is ${article(name)}`;
}

// Distinct shape names, for a row where each letter is a different kind of shape.
function distinctNamed(rng, list, k) {
    const out = [], seen = new Set();
    for (const kind of shuffled(rng, list)) {
        if (seen.has(nameOf(kind))) continue;
        seen.add(nameOf(kind)); out.push(kind);
        if (out.length === k) break;
    }
    return out.length === k ? out : null;
}

// ─── Shapes and their features ───────────────────────────────────────────────
const features = {
    Easy: [
        (rng, lvl) => {
            const kind = rc(rng, polygons(lvl)), n = sidesOf(kind);
            return { clue: 'How many straight sides does this shape have?', answer: String(n), diagram: one(kind, turn(rng, lvl)),
                worked: `Count each side once, going round the shape: $${n}$ sides` };
        },
        (rng, lvl) => {
            const kind = rc(rng, polygons(lvl)), n = sidesOf(kind);
            return { clue: `How many ${corners(lvl)} does this shape have?`, answer: String(n), diagram: one(kind, turn(rng, lvl)),
                worked: `A ${corner(lvl)} is where two sides meet. Counting them gives $${n}$` };
        },
        (rng, lvl) => {
            const kind = rc(rng, pool(lvl).filter(k => !k.includes('irr') && k !== 'quad-irregular'));
            return { clue: 'What is the name of this shape?', answer: cap(nameOf(kind)), diagram: one(kind, turn(rng, lvl)), worked: cap(describe(kind, lvl)) };
        },
        (rng, lvl) => {
            const kinds = distinctNamed(rng, pool(lvl), 4);
            if (!kinds) return null;
            const i = ri(rng, 0, 3), name = nameOf(kinds[i]);
            return { clue: `Which shape is ${article(name)}?`, answer: LETTERS[i], diagram: row(kinds, rng, lvl),
                worked: `Shape ${LETTERS[i]}: ${describe(kinds[i], lvl)}` };
        },
        (rng, lvl) => {
            const n = rc(rng, lvl.rank === 1 ? [3, 4, 5, 6, 8] : [3, 4, 5, 6, 7, 8]);
            return { clue: `A shape has $${n}$ straight sides. What is it called?`, answer: cap(POLY_NAME[n]),
                worked: `A shape with $${n}$ straight sides is ${article(POLY_NAME[n])}` };
        },
        (rng, lvl) => {
            const n = rc(rng, lvl.rank === 1 ? [3, 4, 5, 6, 8] : [4, 5, 6, 7, 8]), name = POLY_NAME[n];
            const ask = rc(rng, ['sides', corners(lvl)]);
            return { clue: `How many ${ask} does ${article(name)} have?`, answer: String(n),
                worked: `${cap(article(name))} has $${n}$ sides and $${n}$ ${corners(lvl)}` };
        },
    ],
    Medium: [
        (rng, lvl) => {
            const kinds = shuffled(rng, pool(lvl)).slice(0, 5), want = rc(rng, [3, 4]);
            const k = kinds.filter(x => sidesOf(x) === want).length;
            if (k === 0) return null;
            const what = want === 3 ? 'triangles' : 'quadrilaterals (shapes with $4$ sides)';
            return { clue: `How many of these shapes are ${what}?`, answer: String(k), diagram: row(kinds, rng, lvl),
                worked: `${andList(kinds.map((x, i) => [x, LETTERS[i]]).filter(([x]) => sidesOf(x) === want).map(([, s]) => s))} ${k === 1 ? 'has' : 'have'} $${want}$ sides: $${k}$` };
        },
        (rng, lvl) => {
            const kind = rc(rng, polygons(lvl).filter(k => k.includes('irr') || k.startsWith('tri-') || k === 'pentagon-house'));
            const n = sidesOf(kind);
            return { clue: 'How many sides does this shape have, and what is its name?', answer: `${n}, ${nameOf(kind)}`,
                answerDisplay: `$${n}$ sides, ${article(nameOf(kind))}`, diagram: one(kind, turn(rng, lvl)),
                worked: `Count the sides: $${n}$. Any shape with $${n}$ straight sides is ${article(nameOf(kind))}, even when its sides are not all equal` };
        },
        (rng, lvl) => {
            const [a, b] = shuffled(rng, lvl.rank === 1 ? [3, 4, 5, 6, 8] : [3, 4, 5, 6, 7, 8]).slice(0, 2).sort((x, y) => y - x);
            return { clue: `How many more sides does ${article(POLY_NAME[a])} have than ${article(POLY_NAME[b])}?`, answer: String(a - b),
                worked: `${cap(article(POLY_NAME[a]))} has $${a}$ sides and ${article(POLY_NAME[b])} has $${b}$: $${a} - ${b} = ${a - b}$` };
        },
        (rng, lvl) => {
            const riddles = [
                ['triangle', `I have $3$ straight sides and $3$ ${corners(lvl)}. What shape am I?`],
                ['square', `I have $4$ sides that are all the same length, and $4$ ${squareCorners(lvl)}. What shape am I?`],
                ['rectangle', `I have $4$ sides and $4$ ${squareCorners(lvl)}. My opposite sides are equal, but my sides are not all the same length. What shape am I?`],
                ['circle', `I have $0$ straight sides and $0$ ${corners(lvl)}, and I am perfectly round. What shape am I?`],
                ['hexagon', `I have $6$ straight sides and $6$ ${corners(lvl)}. What shape am I?`],
                ['pentagon', `I have $1$ more side than a square. What shape am I?`],
                ['octagon', `I have $2$ more sides than a hexagon. What shape am I?`],
            ];
            if (lvl.rank >= 2) riddles.push(
                ['rhombus', 'I have $4$ equal sides but no right angles. What shape am I?'],
                ['trapezium', 'I have $4$ sides, and exactly $1$ pair of my sides are parallel. What shape am I?'],
                ['heptagon', 'I have $7$ straight sides. What shape am I?'],
            );
            const [name, clue] = rc(rng, riddles);
            return { clue, answer: cap(name), worked: `The ${name} is the only shape that matches every clue` };
        },
        (rng, lvl) => {
            const picks = shuffled(rng, lvl.rank === 1 ? ['triangle', 'square', 'pentagon', 'hexagon', 'octagon', 'rectangle'] : ['triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon', 'rectangle']).slice(0, 2);
            const ns = picks.map(p => sidesOf(p)), who = rc(rng, ['Ana', 'Ben', 'Zara', 'Leo', 'Mia', 'Kai']);
            return { clue: `${who} draws ${article(picks[0])} and ${article(picks[1])}. How many sides did ${who} draw altogether?`,
                answer: String(ns[0] + ns[1]), worked: `$${ns[0]} + ${ns[1]} = ${ns[0] + ns[1]}$ sides` };
        },
        (rng, lvl) => {
            // Odd one out: three quadrilaterals and one shape that is not.
            const quads = pool(lvl).filter(k => sidesOf(k) === 4), others = pool(lvl).filter(k => sidesOf(k) !== 4);
            const set = shuffled(rng, quads).slice(0, 3), odd = rc(rng, others), i = ri(rng, 0, 3);
            set.splice(i, 0, odd);
            return { clue: 'Which shape is not a quadrilateral?', answer: LETTERS[i], diagram: row(set, rng, lvl),
                worked: `A quadrilateral has $4$ sides. Shape ${LETTERS[i]} has ${sidesOf(odd) ? `$${sidesOf(odd)}$ sides` : 'a curved side, not $4$ straight ones'}` };
        },
        (rng, lvl) => {
            if (lvl.rank < 2) return null;
            const kind = rc(rng, ['square', 'rectangle', 'tri-right', 'pentagon-house', 'hexagon-irr', 'octagon-irr', 'trapezium', 'parallelogram', 'rhombus']);
            const n = rightAngleCount(shapeCorners(kind));
            return { clue: 'How many right angles does this shape have?', answer: String(n), diagram: one(kind, turn(rng, lvl)),
                worked: n ? `A right angle is a square corner. This shape has $${n}$ of them` : 'None of its corners is a square corner, so $0$' };
        },
    ],
    Hard: [
        (rng, lvl) => {
            const a = ri(rng, 2, lvl.rank === 1 ? 4 : 6), b = ri(rng, 2, lvl.rank === 1 ? 4 : 6);
            const [p, q] = shuffled(rng, lvl.rank === 1 ? ['triangle', 'square', 'pentagon', 'hexagon'] : ['triangle', 'square', 'pentagon', 'hexagon', 'octagon']).slice(0, 2);
            const sp = sidesOf(p), sq = sidesOf(q), who = rc(rng, ['Sam', 'Ava', 'Noah', 'Ruby']);
            return { clue: `${who} makes $${a}$ ${p}s and $${b}$ ${q}s from straws, with one straw for each side. How many straws does ${who} use?`,
                answer: String(a * sp + b * sq), worked: `$${a} \\times ${sp} + ${b} \\times ${sq} = ${a * sp} + ${b * sq} = ${a * sp + b * sq}$ straws` };
        },
        (rng, lvl) => {
            const base = rc(rng, [['a triangle', 3], ['a square', 4], ['a pentagon', 5], ['a hexagon', 6]]);
            const d = rc(rng, lvl.rank === 1 ? [1, 2] : [1, 2, 3, -1, -2]), n = base[1] + d;
            if (!POLY_NAME[n] || n === 4 || (lvl.rank === 1 && n === 7)) return null;
            const word = d > 0 ? `$${d}$ more side${d === 1 ? '' : 's'} than` : `$${-d}$ fewer side${d === -1 ? '' : 's'} than`;
            return { clue: `A shape has ${word} ${base[0]}. What is the name of the shape?`, answer: cap(POLY_NAME[n]),
                worked: `$${base[1]} ${d > 0 ? '+' : '-'} ${Math.abs(d)} = ${n}$ sides, which makes ${article(POLY_NAME[n])}` };
        },
        (rng, lvl) => {
            // Exactly two shapes in the row share a number of sides.
            const list = polygons(lvl), a = rc(rng, list), twin = rc(rng, list.filter(k => sidesOf(k) === sidesOf(a) && k !== a));
            if (!twin) return null;
            const rest = shuffled(rng, list.filter(k => sidesOf(k) !== sidesOf(a)));
            const two = [rest[0], rest.find(k => sidesOf(k) !== sidesOf(rest[0]))];
            if (!two[1]) return null;
            const kinds = shuffled(rng, [a, twin, ...two]), idx = kinds.map((k, i) => (sidesOf(k) === sidesOf(a) ? LETTERS[i] : null)).filter(Boolean);
            return { clue: 'Which two shapes have the same number of sides?', answer: idx.join(' and '), diagram: row(kinds, rng, lvl),
                worked: `${idx[0]} and ${idx[1]} both have $${sidesOf(a)}$ sides` };
        },
        (rng, lvl) => {
            const kind = rc(rng, lvl.rank === 1 ? ['hexagon-irr', 'pentagon-house', 'tri-scalene'] : ['hexagon-irr', 'pentagon-irr', 'octagon-irr', 'quad-irregular', 'tri-scalene']);
            const name = nameOf(kind), who = rc(rng, ['Lily', 'Omar', 'Grace', 'Jack']);
            return { clue: `${who} says this shape is not ${article(name)} because its sides are not all the same length. Is ${who} correct? Explain.`,
                answer: 'No', answerDisplay: `No, it is ${article(name)}`, diagram: one(kind, turn(rng, lvl)),
                worked: `It has $${sidesOf(kind)}$ straight sides, and any shape with $${sidesOf(kind)}$ straight sides is ${article(name)}` };
        },
        (rng, lvl) => {
            const picks = shuffled(rng, ['triangle', 'square', 'pentagon', 'hexagon', 'octagon', 'rectangle']).slice(0, 3);
            const ns = picks.map(sidesOf), total = ns.reduce((s, x) => s + x, 0);
            return { clue: `How many ${corners(lvl)} do ${andList(picks.map(article))} have altogether?`, answer: String(total),
                worked: `$${ns.join(' + ')} = ${total}$` };
        },
        (rng, lvl) => {
            if (lvl.rank < 2) return null;
            const kinds = shuffled(rng, ['square', 'rectangle', 'tri-right', 'pentagon-house', 'hexagon-irr', 'trapezium', 'rhombus']).slice(0, 3);
            const ns = kinds.map(k => rightAngleCount(shapeCorners(k))), total = ns.reduce((s, x) => s + x, 0);
            return { clue: 'How many right angles do these three shapes have altogether?', answer: String(total), diagram: row(kinds, rng, lvl),
                worked: `$${ns.join(' + ')} = ${total}$` };
        },
        (rng, lvl) => {
            // Stage 3: triangles classified by their sides or angles, from the marks drawn.
            if (lvl.rank < 3) return null;
            const types = [['tri-isosceles', 'isosceles', 'exactly two equal sides'], ['triangle', 'equilateral', 'three equal sides'],
                ['tri-scalene', 'scalene', 'no equal sides'], ['tri-right', 'right-angled', 'a right angle'], ['tri-obtuse', 'obtuse-angled', 'an angle bigger than a right angle']];
            const want = rc(rng, types), others = types.filter(t => t !== want && !(want[1] === 'scalene' && (t[1] === 'right-angled' || t[1] === 'obtuse-angled'))
                && !(t[1] === 'scalene' && (want[1] === 'right-angled' || want[1] === 'obtuse-angled')));
            const set = shuffled(rng, others).slice(0, 3), i = ri(rng, 0, 3);
            set.splice(i, 0, want);
            return { clue: `The marks show equal sides and right angles. Which triangle is ${want[1]}?`, answer: LETTERS[i],
                diagram: row(set.map(t => t[0]), rng, lvl, { marks: true }), worked: `Triangle ${LETTERS[i]} has ${want[2]}, so it is ${want[1]}` };
        },
        (rng, lvl) => {
            if (lvl.rank < 3) return null;
            const kind = rc(rng, ['acute', 'right', 'obtuse']);
            const a = kind === 'right' ? 90 : kind === 'obtuse' ? ri(rng, 95, 140) : ri(rng, 50, 80), b = ri(rng, 20, Math.min(85, 170 - a)), c = 180 - a - b;
            if (c <= 0 || (kind === 'acute' && c >= 90) || c === 90) return null;
            const angles = shuffled(rng, [a, b, c]), name = kind === 'right' ? 'right-angled' : `${kind}-angled`;
            const why = kind === 'right' ? 'one angle is $90^\\circ$' : kind === 'obtuse' ? `$${a}^\\circ$ is bigger than $90^\\circ$` : 'every angle is less than $90^\\circ$';
            return { clue: `A triangle has angles of $${angles[0]}^\\circ$, $${angles[1]}^\\circ$ and $${angles[2]}^\\circ$. Classify it by its angles.`,
                answer: cap(name), worked: `${cap(why)}, so it is ${article(name)} triangle` };
        },
        (rng, lvl) => {
            if (lvl.rank < 3) return null;
            const [name, clue] = rc(rng, [
                ['trapezium', 'I am a quadrilateral with exactly one pair of parallel sides. What am I?'],
                ['parallelogram', 'I am a quadrilateral with two pairs of parallel sides, no right angles, and sides that are not all equal. What am I?'],
                ['rhombus', 'I am a quadrilateral with four equal sides and no right angles. What am I?'],
                ['kite', 'I am a quadrilateral with two pairs of equal sides next to each other, and no parallel sides. What am I?'],
                ['rectangle', 'I am a quadrilateral with four right angles, and my sides are not all equal. What am I?'],
                ['square', 'I am a quadrilateral with four equal sides and four right angles. What am I?'],
            ]);
            return { clue, answer: cap(name), worked: `Only ${article(name)} has all of these properties` };
        },
    ],
};

// ─── Symmetry (Stage 2) ──────────────────────────────────────────────────────
// Candidate mirror lines for a shape: through two of its corners or side middles, via its centre.
function mirrorCandidates(kind) {
    const pts = shapeCorners(kind), n = pts.length, refs = [...pts.map((_, i) => i), ...pts.map((_, i) => `m${i}`)], out = [];
    const c = pts.reduce(([x, y], p) => [x + p[0] / n, y + p[1] / n], [0, 0]);
    for (let i = 0; i < refs.length; i++) for (let j = i + 1; j < refs.length; j++) {
        const a = refPoint(pts, refs[i]), b = refPoint(pts, refs[j]);
        const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (Math.abs(cross) > 0.5 || (typeof refs[i] === 'number' && typeof refs[j] === 'number' && (j - i === 1 || j - i === n - 1))) continue;
        out.push({ axis: [refs[i], refs[j]], ok: isSymmetryLine(pts, a, b) });
    }
    return out;
}
const SYM_KINDS = ['square', 'rectangle', 'rhombus', 'parallelogram', 'trapezium', 'kite', 'triangle', 'tri-isosceles', 'pentagon', 'pentagon-house', 'hexagon', 'octagon-irr'];
const symCount = (kind) => symmetryLineCount(shapeCorners(kind));

// A half pattern on a grid beside a mirror line, for completing.
function halfPattern(rng) {
    const rows = ri(rng, 3, 5), w = ri(rng, 2, 3), cells = new Set();
    for (let y = 0; y < rows; y++) for (let x = 0; x < w; x++) if (rng() < 0.55) cells.add(`${x},${y}`);
    for (let y = 0; y < rows; y++) cells.add(`${w - 1},${y}`);   // touches the mirror line on every row
    const list = [...cells].map(s => s.split(',').map(Number));
    return { list, rows, w };
}

const symmetry = {
    Easy: [
        (rng) => {
            const kind = rc(rng, SYM_KINDS), cand = rc(rng, mirrorCandidates(kind));
            return { clue: 'Is the dashed line a line of symmetry of this shape?', answer: cand.ok ? 'Yes' : 'No',
                diagram: one(kind, 0, { axis: cand.axis }),
                worked: cand.ok ? 'Folded along the line, the two halves match exactly' : 'Folded along the line, the two halves do not match' };
        },
        (rng) => {
            const kind = rc(rng, ['square', 'rectangle', 'triangle', 'pentagon', 'hexagon', 'rhombus', 'kite', 'tri-isosceles']), n = symCount(kind);
            return { clue: 'How many lines of symmetry does this shape have?', answer: String(n), diagram: one(kind, rc(rng, [0, 0, 30])),
                worked: `Each fold that makes the halves match is a line of symmetry: $${n}$` };
        },
        (rng) => {
            const kinds = shuffled(rng, ['parallelogram', 'quad-irregular', 'tri-scalene', 'pentagon-irr', 'hexagon-irr']).slice(0, 3);
            const sym = rc(rng, ['square', 'rectangle', 'kite', 'tri-isosceles', 'pentagon-house', 'trapezium']), i = ri(rng, 0, 3);
            kinds.splice(i, 0, sym);
            return { clue: 'Only one of these shapes has a line of symmetry. Which one?', answer: LETTERS[i], diagram: row(kinds, rng, null),
                worked: `Shape ${LETTERS[i]} can be folded so that its halves match` };
        },
        (rng) => {
            const [letter, n] = rc(rng, [['A', 1], ['B', 1], ['C', 1], ['D', 1], ['E', 1], ['H', 2], ['M', 1], ['T', 1], ['U', 1], ['V', 1], ['W', 1], ['X', 2], ['Y', 1], ['F', 0], ['G', 0], ['J', 0], ['L', 0], ['N', 0], ['P', 0], ['R', 0], ['S', 0], ['Z', 0]]);
            return { clue: `How many lines of symmetry does the capital letter ${letter} have (written in plain block capitals)?`, answer: String(n),
                worked: n ? `${letter} folds onto itself along ${n === 2 ? 'a vertical and a horizontal line' : 'one line'}: $${n}$` : `No fold makes the two halves of ${letter} match: $0$` };
        },
        (rng) => {
            const kind = rc(rng, ['square', 'rectangle', 'triangle', 'hexagon', 'octagon', 'pentagon']), n = symCount(kind);
            return { clue: `How many lines of symmetry does a ${kind === 'triangle' ? 'triangle with all sides equal' : `regular ${nameOf(kind)}`.replace('regular square', 'square').replace('regular rectangle', 'rectangle')} have?`,
                answer: String(n), worked: `It folds onto itself in $${n}$ different ways` };
        },
        (rng) => {
            const { list, rows, w } = halfPattern(rng);
            return { clue: 'The dashed line is a line of symmetry. How many squares will be shaded when the shape is completed?', answer: String(2 * list.length),
                diagram: { type: 'grid-shape', essential: true, cols: 2 * w + 2, rows: rows + 2, cells: list.map(([x, y]) => [x + 1, y + 1]), axis: { x: w + 1 } },
                worked: `The mirror image has the same $${list.length}$ squares, so $${list.length} \\times 2 = ${2 * list.length}$` };
        },
    ],
};
// Stage 2 Medium and Hard ask the same skills with the less obvious cases: diagonals, turned shapes.
symmetry.Medium = [
    (rng) => {
        const kind = rc(rng, ['rectangle', 'parallelogram', 'rhombus', 'kite', 'trapezium']), cands = mirrorCandidates(kind);
        const cand = rc(rng, cands.filter(c => typeof c.axis[0] === 'number' && typeof c.axis[1] === 'number').concat(cands));
        return { clue: `Is the dashed line a line of symmetry of this ${nameOf(kind)}? Explain.`, answer: cand.ok ? 'Yes' : 'No',
            diagram: one(kind, rc(rng, [0, 20, 90]), { axis: cand.axis }),
            worked: cand.ok ? 'Each point on one side has a matching point the same distance away on the other' : 'Folding along it, the corners do not land on each other' };
    },
    (rng) => {
        const kind = rc(rng, ['square', 'rectangle', 'rhombus', 'kite', 'trapezium', 'parallelogram', 'tri-isosceles', 'pentagon-house', 'hexagon', 'octagon-irr']), n = symCount(kind);
        return { clue: 'How many lines of symmetry does this shape have?', answer: String(n), diagram: one(kind, rc(rng, [20, 45, 90, 135])),
            worked: `Turning a shape does not change its lines of symmetry: $${n}$` };
    },
    ...symmetry.Easy.slice(3),
    (rng) => {
        const kinds = shuffled(rng, ['square', 'rectangle', 'rhombus', 'kite', 'parallelogram', 'trapezium', 'hexagon']).slice(0, 3), ns = kinds.map(symCount);
        const most = Math.max(...ns);
        if (ns.filter(x => x === most).length > 1) return null;
        const i = ns.indexOf(most);
        return { clue: 'Which shape has the most lines of symmetry?', answer: LETTERS[i], diagram: row(kinds, rng, null),
            worked: `${andList(kinds.map((k, j) => `${LETTERS[j]} has $${ns[j]}$`))}` };
    },
];
symmetry.Hard = [
    (rng) => {
        const { list, rows, w } = halfPattern(rng), total = 2 * list.length;
        return { clue: 'Complete the shape so the dashed line is a line of symmetry. How many more squares need shading?', answer: String(list.length),
            diagram: { type: 'grid-shape', essential: true, cols: 2 * w + 2, rows: rows + 2, cells: list.map(([x, y]) => [x + 1, y + 1]), axis: { x: w + 1 } },
            worked: `Each shaded square needs its mirror image: $${list.length}$ more, making $${total}$` };
    },
    (rng) => {
        const [shape, n, why] = rc(rng, [['square', 4, 'two through the middles of the sides and two along the diagonals'],
            ['rectangle', 2, 'only through the middles of opposite sides; a diagonal does not work'],
            ['rhombus', 2, 'only along the two diagonals'], ['parallelogram', 0, 'no fold makes the halves match']]);
        const who = rc(rng, ['Maya', 'Eli', 'Ivy', 'Tom']), say = n === 4 ? 2 : n + 2;
        return { clue: `${who} says a ${shape} has $${say}$ lines of symmetry. Is ${who} correct? Explain.`, answer: 'No', answerDisplay: `No, it has $${n}$`,
            worked: `A ${shape} has $${n}$: ${why}` };
    },
    (rng) => {
        const kinds = shuffled(rng, ['square', 'rectangle', 'rhombus', 'kite', 'trapezium', 'parallelogram', 'tri-isosceles', 'triangle', 'hexagon']).slice(0, 4);
        const ns = kinds.map(symCount), total = ns.reduce((s, x) => s + x, 0);
        return { clue: 'How many lines of symmetry do these four shapes have altogether?', answer: String(total), diagram: row(kinds, rng, null),
            worked: `$${ns.join(' + ')} = ${total}$` };
    },
    ...symmetry.Medium.slice(0, 2),
    (rng) => {
        const word = rc(rng, [['MUM', 1], ['WOW', 1], ['TOT', 1], ['HOH', 2], ['DAD', 0], ['BOB', 0], ['MAT', 0], ['YAY', 1]]);
        return { clue: `Written in plain block capitals, how many lines of symmetry does the word ${word[0]} have?`, answer: String(word[1]),
            worked: word[1] ? `The word folds onto itself along ${word[1] === 2 ? 'a vertical and a horizontal line' : 'a vertical line through its middle letter'}: $${word[1]}$` : 'Folded down the middle, the two halves do not match, and no other fold works either: $0$' };
    },
];

// ─── Area ────────────────────────────────────────────────────────────────────
// A connected shape of k squares, grown one neighbour at a time, placed with a border of one square.
function blob(rng, k, maxW = 6, maxH = 4) {
    const cells = [[0, 0]], has = (x, y) => cells.some(([a, b]) => a === x && b === y);
    while (cells.length < k) {
        const [x, y] = rc(rng, cells), [dx, dy] = rc(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]]), nx = x + dx, ny = y + dy;
        const xs = cells.map(c => c[0]).concat(nx), ys = cells.map(c => c[1]).concat(ny);
        if (has(nx, ny) || Math.max(...xs) - Math.min(...xs) >= maxW || Math.max(...ys) - Math.min(...ys) >= maxH) continue;
        cells.push([nx, ny]);
    }
    const x0 = Math.min(...cells.map(c => c[0])), y0 = Math.min(...cells.map(c => c[1]));
    const out = cells.map(([x, y]) => [x - x0 + 1, y - y0 + 1]);
    return { cells: out, cols: Math.max(...out.map(c => c[0])) + 2, rows: Math.max(...out.map(c => c[1])) + 2 };
}
const rectCells = (c, r, x0 = 1, y0 = 1) => { const out = []; for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) out.push([x + x0, y + y0]); return out; };
const grid = (shape, extra = {}) => ({ type: 'grid-shape', essential: true, cols: shape.cols, rows: shape.rows, cells: shape.cells, outline: true, ...extra });
// Two labelled shapes side by side on one grid.
function pairGrid(rng, ka, kb) {
    const a = blob(rng, ka, 4, 4), b = blob(rng, kb, 4, 4), shift = a.cols - 1;
    return { type: 'grid-shape', essential: true, cols: shift + b.cols, rows: Math.max(a.rows, b.rows), groups: [{ s: 'A', cells: a.cells }, { s: 'B', cells: b.cells.map(([x, y]) => [x + shift, y]) }] };
}
const sq = (u) => `${u}²`;
const unitTex = (u, two = false) => `\\text{ ${u}}${two ? '^2' : ''}`;
// A rectangle drawn to scale with its sides labelled (the compound diagram), for Stage 3.
const rectDiagram = (l, w, u, labels = [true, true]) => ({
    type: 'compound', essential: true, pts: [[0, 0], [l, 0], [l, w], [0, w]],
    sides: [labels[0] ? { i: 0, s: `${l} ${u}` } : null, labels[1] ? { i: 1, s: `${w} ${u}` } : null].filter(Boolean),
});
const areaAns = (n, u) => ({ answer: String(n), answerDisplay: `${n} ${sq(u)}`, unit: sq(u) });
const who = (rng) => rc(rng, ['Ava', 'Leo', 'Isla', 'Kai', 'Mia', 'Ravi', 'Zoe', 'Finn']);

const areaS1 = {
    Easy: [
        (rng) => { const s = blob(rng, ri(rng, 4, 11)); return { clue: 'How many squares does the shaded shape cover?', answer: String(s.cells.length), diagram: grid(s), worked: `Count the shaded squares one by one: $${s.cells.length}$` }; },
        (rng) => {
            const c = ri(rng, 2, 6), r = ri(rng, 2, 4);
            return { clue: 'The rectangle is covered by squares in rows. How many squares cover it?', answer: String(c * r),
                diagram: grid({ cells: rectCells(c, r), cols: c + 2, rows: r + 2 }), worked: `$${r}$ rows of $${c}$: count on by $${c}$s to $${c * r}$` };
        },
        (rng) => {
            const c = ri(rng, 2, 6), r = ri(rng, 2, 4), ask = rc(rng, [['rows', r], ['squares in each row', c]]);
            return { clue: `How many ${ask[0]} does the rectangle have?`, answer: String(ask[1]),
                diagram: grid({ cells: rectCells(c, r), cols: c + 2, rows: r + 2 }), worked: `The rectangle has $${r}$ rows with $${c}$ squares in each row` };
        },
        (rng) => {
            const ka = ri(rng, 4, 9), kb = ri(rng, 4, 9);
            if (ka === kb) return null;
            return { clue: 'Which shape covers more squares, A or B?', answer: ka > kb ? 'A' : 'B', diagram: pairGrid(rng, ka, kb),
                worked: `A covers $${ka}$ squares and B covers $${kb}$` };
        },
        (rng) => {
            const r = ri(rng, 2, 5), c = ri(rng, 2, 5), thing = rc(rng, ['tiles', 'stickers', 'sticky notes', 'pavers']);
            return { clue: `A pattern has $${r}$ rows of ${thing} with $${c}$ ${thing} in each row. How many ${thing} are there?`, answer: String(r * c),
                worked: `Count by $${c}$s, $${r}$ times: $${Array.from({ length: r }, (_, i) => c * (i + 1)).join(', ')}$` };
        },
        (rng) => {
            const ka = ri(rng, 5, 10), kb = ri(rng, 3, ka - 1);
            return { clue: 'How many more squares does shape A cover than shape B?', answer: String(ka - kb), diagram: pairGrid(rng, ka, kb),
                worked: `$${ka} - ${kb} = ${ka - kb}$` };
        },
    ],
    Medium: [
        (rng) => {
            // Only the first row and column are drawn: the rest is seen in the mind's eye.
            const c = ri(rng, 3, 6), r = ri(rng, 3, 4), cells = [...rectCells(c, 1), ...rectCells(1, r - 1, 1, 2)];
            return { clue: 'The first row and column of squares are shaded. How many squares would cover the whole outlined rectangle?',
                answer: String(c * r), diagram: { type: 'grid-shape', essential: true, cols: c + 2, rows: r + 2, cells, frame: [1, 1, c, r] },
                worked: `$${r}$ rows of $${c}$ squares: $${c * r}$` };
        },
        (rng) => {
            const k = ri(rng, 6, 10), same = rng() < 0.5, kb = same ? k : k + rc(rng, [-2, -1, 1, 2]);
            return { clue: 'Do shapes A and B cover the same number of squares?', answer: same ? 'Yes' : 'No',
                answerDisplay: same ? `Yes, both cover $${k}$` : `No, $${k}$ and $${kb}$`, diagram: pairGrid(rng, k, kb), worked: `A covers $${k}$ squares and B covers $${kb}$` };
        },
        (rng) => {
            const r = ri(rng, 2, 4), c = ri(rng, 3, 5), off = ri(rng, 2, r * c - 2);
            return { clue: `A rug is covered by $${r}$ rows of $${c}$ tiles. $${off}$ tiles are lifted. How many tiles are still on the rug?`, answer: String(r * c - off),
                worked: `$${r} \\times ${c} = ${r * c}$ tiles, and $${r * c} - ${off} = ${r * c - off}$` };
        },
        (rng) => {
            const r = ri(rng, 2, 4), c = ri(rng, 2, 5), name = who(rng);
            return { clue: `${name} covers a book with $${r * c}$ sticky notes in $${r}$ equal rows. How many notes are in each row?`, answer: String(c),
                worked: `Share $${r * c}$ into $${r}$ equal rows: $${c}$ in each` };
        },
        (rng) => {
            const ks = shuffled(rng, [4, 5, 6, 7, 8, 9]).slice(0, 2), [ka, kb] = ks, c = ri(rng, 2, 4), r = 2;
            const a = blob(rng, ka, 3, 3), b = blob(rng, kb, 3, 3), shiftB = a.cols - 1, shiftC = shiftB + b.cols - 1;
            const areas = { A: ka, B: kb, C: c * r }, order = Object.entries(areas).sort((x, y) => x[1] - y[1]);
            if (new Set(Object.values(areas)).size < 3) return null;
            return { clue: 'Order the shapes by the number of squares they cover, smallest first.', answer: order.map(o => o[0]).join(', '),
                diagram: { type: 'grid-shape', essential: true, cols: shiftC + c + 2, rows: Math.max(a.rows, b.rows, r + 2), groups: [
                    { s: 'A', cells: a.cells }, { s: 'B', cells: b.cells.map(([x, y]) => [x + shiftB, y]) }, { s: 'C', cells: rectCells(c, r, shiftC + 1, 1) }] },
                worked: `${order.map(([s, n]) => `${s} covers $${n}$`).join(', ')}` };
        },
        (rng) => {
            const c = ri(rng, 3, 5), r = ri(rng, 2, 3), all = rectCells(c, r), take = shuffled(rng, all).slice(0, ri(rng, 2, 4));
            const cells = all.filter(p => !take.includes(p));
            return { clue: `How many more squares are needed to fill the rectangle that is $${c}$ squares long and $${r}$ squares tall?`, answer: String(take.length),
                diagram: { type: 'grid-shape', essential: true, cols: c + 2, rows: r + 2, cells, frame: [1, 1, c, r] }, worked: `The rectangle needs $${c * r}$ squares and $${cells.length}$ are shaded: $${c * r} - ${cells.length} = ${take.length}$` };
        },
    ],
    Hard: [
        (rng) => {
            const n = rc(rng, [12, 18, 20, 24]), opts = [[2, n / 2], [3, n / 3], [4, n / 4]].filter(([, x]) => Number.isInteger(x)), [[r1, c1], [r2, c2]] = shuffled(rng, opts);
            return { clue: `Two rectangles are each made of $${n}$ squares. One has $${r1}$ rows and the other has $${r2}$ rows. How many ${c2 > c1 ? 'more' : 'fewer'} squares are in each row of the second rectangle?`,
                answer: String(Math.abs(c2 - c1)), worked: `$${n}$ in $${r1}$ rows is $${c1}$ a row; in $${r2}$ rows it is $${c2}$ a row: $${Math.max(c1, c2)} - ${Math.min(c1, c2)} = ${Math.abs(c2 - c1)}$` };
        },
        (rng) => {
            const a = [ri(rng, 2, 5), ri(rng, 2, 5)], b = [ri(rng, 2, 5), ri(rng, 2, 5)], A = a[0] * a[1], B = b[0] * b[1];
            if (A === B) return null;
            return { clue: `Which covers more: $${a[0]}$ rows of $${a[1]}$ squares, or $${b[0]}$ rows of $${b[1]}$ squares? By how many squares?`,
                answer: A > B ? `First, ${A - B}` : `Second, ${B - A}`, answerDisplay: `${A > B ? 'The first' : 'The second'}, by $${Math.abs(A - B)}$`,
                worked: `$${a[0]} \\times ${a[1]} = ${A}$ and $${b[0]} \\times ${b[1]} = ${B}$` };
        },
        (rng) => {
            const r = ri(rng, 2, 5), c = ri(rng, 2, 5);
            if (r === c) return null;
            const name = who(rng);
            return { clue: `${name} says $${r}$ rows of $${c}$ squares covers more than $${c}$ rows of $${r}$ squares. Is ${name} correct? Explain.`, answer: 'No',
                answerDisplay: `No, both cover $${r * c}$`, worked: `$${r} \\times ${c} = ${r * c}$ and $${c} \\times ${r} = ${r * c}$: turning a rectangle does not change how much it covers` };
        },
        (rng) => {
            const n = rc(rng, [6, 8, 10, 12]), ways = [];
            for (let r = 1; r * r <= n; r++) if (n % r === 0) ways.push(`${r} by ${n / r}`);
            return { clue: `List all the different rectangles you can make with $${n}$ squares, as rows by squares in each row. Count a rectangle and the same one turned as one.`, answer: ways.join(', '),
                worked: `Find the pairs that multiply to $${n}$: ${andList(ways)}` };
        },
        (rng) => {
            const r = ri(rng, 2, 4), c = 2 * ri(rng, 2, 3);
            return { clue: `A garden path is covered by $${r}$ rows of pavers, with $${c}$ pavers in each row. Half of the pavers are grey. How many are grey?`,
                answer: String((r * c) / 2), worked: `$${r} \\times ${c} = ${r * c}$ pavers, and half of $${r * c}$ is $${(r * c) / 2}$` };
        },
        (rng) => {
            const s = blob(rng, ri(rng, 6, 11), 4, 4), add = ri(rng, 2, 4);
            return { clue: `$${add}$ more squares are added to the shaded shape. How many squares will it cover then?`, answer: String(s.cells.length + add), diagram: grid(s),
                worked: `It covers $${s.cells.length}$ now, and $${s.cells.length} + ${add} = ${s.cells.length + add}$` };
        },
    ],
};

// Stage 2: square centimetres and square metres, halves of squares, rows times columns.
function halvesShape(rng) {
    const s = blob(rng, ri(rng, 4, 8), 4, 3), has = (x, y) => s.cells.some(([a, b]) => a === x && b === y), halves = [];
    for (const [x, y] of s.cells) {
        if (halves.length >= 4) break;
        if (!has(x + 1, y) && rng() < 0.6) halves.push([x + 1, y, rc(rng, ['tl', 'bl'])]);
        else if (!has(x, y - 1) && rng() < 0.4) halves.push([x, y - 1, rc(rng, ['bl', 'br'])]);
    }
    const uniq = halves.filter((h, i) => halves.findIndex(g => g[0] === h[0] && g[1] === h[1]) === i && !has(h[0], h[1]));
    const fix = ([x, y, k]) => [x + 1, y + 1, k], cells = s.cells.map(([x, y]) => [x + 1, y + 1]);
    return { cells, halves: uniq.map(fix), cols: s.cols + 2, rows: s.rows + 2 };
}
const areaS2 = {
    Easy: [
        (rng) => {
            const s = blob(rng, ri(rng, 6, 14)), u = rc(rng, ['cm', 'cm', 'm']);
            return { clue: `Each square is $1${unitTex(u, true)}$. What is the area of the shaded shape?`, ...areaAns(s.cells.length, u), diagram: grid(s),
                worked: `It covers $${s.cells.length}$ squares, so its area is $${s.cells.length}${unitTex(u, true)}$` };
        },
        (rng) => {
            const c = ri(rng, 3, 8), r = ri(rng, 2, 5);
            return { clue: `Each square is $1${unitTex('cm', true)}$. What is the area of the rectangle?`, ...areaAns(c * r, 'cm'),
                diagram: grid({ cells: rectCells(c, r), cols: c + 2, rows: r + 2 }), worked: `$${r}$ rows of $${c}$ squares: $${r} \\times ${c} = ${r * c}${unitTex('cm', true)}$` };
        },
        (rng) => {
            const [thing, u] = rc(rng, [['a classroom floor', 'm²'], ['a postage stamp', 'cm²'], ['a netball court', 'm²'], ['the cover of a book', 'cm²'],
                ['a sheet of paper', 'cm²'], ['a backyard', 'm²'], ['a playing card', 'cm²'], ['the school hall floor', 'm²']]);
            return { clue: `Which unit would you use to measure the area of ${thing}: square centimetres (cm²) or square metres (m²)?`, answer: u,
                worked: u === 'm²' ? 'It is large, so square metres are the sensible unit' : 'It is small, so square centimetres are the sensible unit' };
        },
        (rng) => {
            const ka = ri(rng, 5, 11), kb = ri(rng, 5, 11);
            if (ka === kb) return null;
            return { clue: `Each square is $1${unitTex('cm', true)}$. Which shape has the larger area, and by how much?`, answer: `${ka > kb ? 'A' : 'B'}, ${Math.abs(ka - kb)}`,
                answerDisplay: `${ka > kb ? 'A' : 'B'}, by ${Math.abs(ka - kb)} cm²`, diagram: pairGrid(rng, ka, kb), worked: `A is $${ka}${unitTex('cm', true)}$ and B is $${kb}${unitTex('cm', true)}$` };
        },
        (rng) => {
            const s = halvesShape(rng), k = s.halves.length;
            if (k < 2 || k % 2) return null;
            const a = s.cells.length + k / 2;
            return { clue: `Each square is $1${unitTex('cm', true)}$. Two half squares make one whole square. What is the area of the shape?`, ...areaAns(a, 'cm'),
                diagram: { type: 'grid-shape', essential: true, ...s }, worked: `$${s.cells.length}$ whole squares and $${k}$ halves, which make $${k / 2}$: $${s.cells.length} + ${k / 2} = ${a}${unitTex('cm', true)}$` };
        },
        (rng) => {
            const l = ri(rng, 3, 9), w = ri(rng, 2, 6);
            return { clue: `A rectangle is $${l}${unitTex('cm')}$ long and $${w}${unitTex('cm')}$ wide. How many $1${unitTex('cm', true)}$ squares cover it?`, answer: String(l * w),
                worked: `$${w}$ rows of $${l}$ squares: $${w} \\times ${l} = ${l * w}$` };
        },
    ],
    Medium: [
        (rng) => {
            const s = halvesShape(rng), k = s.halves.length;
            if (k < 2 || k % 2) return null;
            const a = s.cells.length + k / 2;
            return { clue: `Each square is $1${unitTex('cm', true)}$. Find the area of the shape. Count two halves as one square.`, ...areaAns(a, 'cm'),
                diagram: { type: 'grid-shape', essential: true, ...s }, worked: `$${s.cells.length} + ${k} \\div 2 = ${a}${unitTex('cm', true)}$` };
        },
        (rng) => {
            const l = ri(rng, 4, 10), w = ri(rng, 2, 6), u = rc(rng, ['cm', 'm']);
            return { clue: `Find the area of a rectangle $${l}${unitTex(u)}$ long and $${w}${unitTex(u)}$ wide.`, ...areaAns(l * w, u),
                diagram: rectDiagram(l, w, u), worked: `$${w}$ rows of $${l}$ squares: $${l} \\times ${w} = ${l * w}${unitTex(u, true)}$` };
        },
        (rng) => {
            const w = ri(rng, 2, 6), l = ri(rng, 3, 9);
            return { clue: `A rectangle has an area of $${l * w}${unitTex('cm', true)}$. It has $${w}$ rows of square centimetres. How many squares are in each row?`, answer: String(l),
                worked: `$${l * w} \\div ${w} = ${l}$` };
        },
        (rng) => {
            const n = rc(rng, [12, 16, 18, 20, 24]), opts = [];
            for (let w = 2; w * w <= n; w++) if (n % w === 0) opts.push([n / w, w]);
            const [l, w] = rc(rng, opts), d = rc(rng, [1, 2]), l2 = l + 2 * d, w2 = w - 1;
            if (w2 < 2 || l * w === l2 * w2) return null;
            return { clue: `Rectangle A is $${l}${unitTex('cm')}$ by $${w}${unitTex('cm')}$. Rectangle B is $${l2}${unitTex('cm')}$ by $${w2}${unitTex('cm')}$. Which has the larger area?`,
                answer: l * w > l2 * w2 ? 'A' : 'B', worked: `A: $${l} \\times ${w} = ${l * w}${unitTex('cm', true)}$. B: $${l2} \\times ${w2} = ${l2 * w2}${unitTex('cm', true)}$` };
        },
        (rng) => {
            const a = [ri(rng, 3, 5), ri(rng, 2, 3)], b = [ri(rng, 2, 3), ri(rng, 2, 4)], cells = [...rectCells(a[0], a[1]), ...rectCells(b[0], b[1], 1, a[1] + 1)];
            const total = a[0] * a[1] + b[0] * b[1];
            return { clue: `Each square is $1${unitTex('m', true)}$. The shape is made of two rectangles. What is its area?`, ...areaAns(total, 'm'),
                diagram: grid({ cells, cols: Math.max(a[0], b[0]) + 2, rows: a[1] + b[1] + 2 }), worked: `$${a[0]} \\times ${a[1]} + ${b[0]} \\times ${b[1]} = ${a[0] * a[1]} + ${b[0] * b[1]} = ${total}${unitTex('m', true)}$` };
        },
        (rng) => {
            const s = blob(rng, ri(rng, 6, 12), 5, 4), more = ri(rng, 3, 8);
            return { clue: `Each square is $1${unitTex('cm', true)}$. A second shape has an area $${more}${unitTex('cm', true)}$ larger than this one. What is its area?`,
                ...areaAns(s.cells.length + more, 'cm'), diagram: grid(s), worked: `$${s.cells.length} + ${more} = ${s.cells.length + more}${unitTex('cm', true)}$` };
        },
    ],
    Hard: [
        (rng) => {
            const n = rc(rng, [12, 16, 18, 20, 24, 30, 36]), ways = [];
            for (let w = 1; w * w <= n; w++) if (n % w === 0) ways.push(`${n / w} by ${w}`);
            return { clue: `Counting a rectangle and the same one turned as one, how many different rectangles with whole-centimetre sides have an area of $${n}${unitTex('cm', true)}$?`, answer: String(ways.length),
                worked: `${andList(ways)}: $${ways.length}$` };
        },
        (rng) => {
            const L = ri(rng, 4, 8), W = ri(rng, 3, 6), cl = ri(rng, 1, 2), cw = ri(rng, 1, 2);
            return { clue: `A room is $${L}${unitTex('m')}$ long and $${W}${unitTex('m')}$ wide. A cupboard takes up $${cl}${unitTex('m')}$ by $${cw}${unitTex('m')}$ of the floor. How many square metres of carpet are needed for the rest?`,
                ...areaAns(L * W - cl * cw, 'm'), worked: `$${L} \\times ${W} - ${cl} \\times ${cw} = ${L * W} - ${cl * cw} = ${L * W - cl * cw}${unitTex('m', true)}$` };
        },
        (rng) => {
            const full = ri(rng, 6, 14), halves = 2 * ri(rng, 2, 5);
            return { clue: `A leaf traced on centimetre grid paper covers $${full}$ whole squares and $${halves}$ half squares. Estimate its area.`, ...areaAns(full + halves / 2, 'cm'),
                worked: `$${halves}$ halves make $${halves / 2}$ wholes: $${full} + ${halves / 2} = ${full + halves / 2}${unitTex('cm', true)}$` };
        },
        (rng) => {
            const n = rc(rng, [24, 36, 48]), w1 = rc(rng, [3, 4]), w2 = rc(rng, [6, 8].filter(x => n % x === 0).concat(2));
            if (n % w1 || n % w2 || w1 === w2) return null;
            return { clue: `Two rectangles both have an area of $${n}${unitTex('cm', true)}$. One is $${w1}${unitTex('cm')}$ wide and the other is $${w2}${unitTex('cm')}$ wide. How much longer is the narrower one?`,
                answer: String(Math.abs(n / Math.min(w1, w2) - n / Math.max(w1, w2))), answerDisplay: `${Math.abs(n / Math.min(w1, w2) - n / Math.max(w1, w2))} cm`,
                worked: `$${n} \\div ${Math.min(w1, w2)} = ${n / Math.min(w1, w2)}$ and $${n} \\div ${Math.max(w1, w2)} = ${n / Math.max(w1, w2)}$, so $${n / Math.min(w1, w2)} - ${n / Math.max(w1, w2)} = ${n / Math.min(w1, w2) - n / Math.max(w1, w2)}${unitTex('cm')}$` };
        },
        (rng) => {
            const s = halvesShape(rng), k = s.halves.length;
            if (k < 2 || k % 2) return null;
            const a = s.cells.length + k / 2, name = who(rng), wrong = s.cells.length + k;
            return { clue: `Each square is $1${unitTex('cm', true)}$. ${name} says the area of this shape is $${wrong}${unitTex('cm', true)}$. What mistake did ${name} make, and what is the area?`,
                answer: String(a), answerDisplay: `Halves counted as wholes; ${a} cm²`, diagram: { type: 'grid-shape', essential: true, ...s },
                worked: `${name} counted each half square as a whole one. $${s.cells.length} + ${k / 2} = ${a}${unitTex('cm', true)}$` };
        },
        (rng) => {
            const t = ri(rng, 3, 6), r = ri(rng, 2, 4), c = ri(rng, 3, 5);
            return { clue: `A wall is tiled with square tiles of $1${unitTex('m', true)}$ in $${r}$ rows of $${c}$. A second wall needs $${t}$ more rows the same length. What is the total area tiled?`,
                ...areaAns((2 * r + t) * c, 'm'), worked: `First wall $${r} \\times ${c} = ${r * c}$, second $${r + t} \\times ${c} = ${(r + t) * c}$: total $${(2 * r + t) * c}${unitTex('m', true)}$` };
        },
    ],
};

// Stage 3: rectangles by multiplying, missing sides, composite rectangles, hectares.
function lShape(rng, u) {
    const L = ri(rng, 8, 16), H = ri(rng, 6, 12), cl = ri(rng, 3, L - 3), ch = ri(rng, 2, H - 2);
    // The top-right corner is cut out: [0,0] → [L,0] → [L,H-ch] → [L-cl,H-ch] → [L-cl,H] → [0,H] (y up).
    const pts = [[0, 0], [L, 0], [L, H - ch], [L - cl, H - ch], [L - cl, H], [0, H]];
    return { L, H, cl, ch, pts, area: L * H - cl * ch, u };
}
const areaS3 = {
    Easy: [
        (rng) => { const l = ri(rng, 4, 15), w = ri(rng, 2, 9), u = rc(rng, ['cm', 'm']); return { clue: 'Find the area of the rectangle.', ...areaAns(l * w, u), diagram: rectDiagram(l, w, u), worked: `$A = l \\times w = ${l} \\times ${w} = ${l * w}${unitTex(u, true)}$` }; },
        (rng) => { const s = ri(rng, 3, 12), u = rc(rng, ['cm', 'm']); return { clue: `Find the area of a square with sides of $${s}${unitTex(u)}$.`, ...areaAns(s * s, u), worked: `$A = ${s} \\times ${s} = ${s * s}${unitTex(u, true)}$` }; },
        (rng) => { const l = ri(rng, 12, 40), w = ri(rng, 5, 20); return { clue: `A rectangular garden bed is $${l}${unitTex('m')}$ long and $${w}${unitTex('m')}$ wide. What is its area?`, ...areaAns(l * w, 'm'), worked: `$${l} \\times ${w} = ${l * w}${unitTex('m', true)}$` }; },
        (rng) => {
            const [thing, u] = rc(rng, [['a farm', 'ha'], ['a national park', 'km²'], ['a phone screen', 'cm²'], ['a bedroom floor', 'm²'], ['a city', 'km²'], ['a soccer field', 'm²'], ['a vineyard', 'ha'], ['a fingernail', 'mm²']]);
            return { clue: `Which unit best measures the area of ${thing}: mm², cm², m², ha (hectares) or km²?`, answer: u, worked: `The area of ${thing} is best measured in ${u}` };
        },
        (rng) => { const w = ri(rng, 3, 9), l = ri(rng, 4, 12); return { clue: `A rectangle has an area of $${l * w}${unitTex('cm', true)}$ and a width of $${w}${unitTex('cm')}$. What is its length?`, answer: String(l), answerDisplay: `${l} cm`, worked: `$l = ${l * w} \\div ${w} = ${l}${unitTex('cm')}$` }; },
        (rng) => { const c = ri(rng, 4, 9), r = ri(rng, 3, 6); return { clue: `Each square is $1${unitTex('cm', true)}$. Use multiplication to find the area of the rectangle.`, ...areaAns(c * r, 'cm'), diagram: grid({ cells: rectCells(c, r), cols: c + 2, rows: r + 2 }), worked: `$${c} \\times ${r} = ${c * r}${unitTex('cm', true)}$` }; },
    ],
    Medium: [
        (rng) => { const w = ri(rng, 3, 12), l = ri(rng, 5, 15), u = rc(rng, ['cm', 'm']); return { clue: `The rectangle has an area of $${l * w}${unitTex(u, true)}$. Find the missing side length.`, answer: String(w), answerDisplay: `${w} ${u}`, diagram: { ...rectDiagram(l, w, u, [true, false]), sides: [{ i: 0, s: `${l} ${u}` }, { i: 1, s: '?' }] }, worked: `$${l * w} \\div ${l} = ${w}${unitTex(u)}$` }; },
        (rng) => {
            const s = lShape(rng, 'm');
            return { clue: 'Find the area of the shape. All corners are right angles.', ...areaAns(s.area, 'm'),
                diagram: { type: 'compound', essential: true, pts: s.pts, sides: s.pts.map((_, i) => ({ i, s: `${[s.L, s.H - s.ch, s.cl, s.ch, s.L - s.cl, s.H][i]} m` })) },
                worked: `Split it into two rectangles: $${s.L - s.cl} \\times ${s.H} + ${s.cl} \\times ${s.H - s.ch} = ${(s.L - s.cl) * s.H} + ${s.cl * (s.H - s.ch)} = ${s.area}${unitTex('m', true)}$` };
        },
        (rng) => { const ha = ri(rng, 2, 9); return { clue: `One hectare is $10\\,000${unitTex('m', true)}$. How many square metres are in $${ha}$ hectares?`, answer: String(ha * 10000), answerDisplay: `${ha * 10}\u2009000 m²`, worked: `$${ha} \\times 10\\,000 = ${ha * 10}\\,000${unitTex('m', true)}$` }; },
        (rng) => { const l = ri(rng, 3, 8), w = ri(rng, 2, 6), cost = rc(rng, [12, 15, 20, 25, 30]); return { clue: `Carpet costs $\\$${cost}$ a square metre. How much does it cost to carpet a room $${l}${unitTex('m')}$ by $${w}${unitTex('m')}$?`, answer: String(l * w * cost), answerDisplay: `$${l * w * cost}`, worked: `$${l} \\times ${w} = ${l * w}${unitTex('m', true)}$, and $${l * w} \\times \\$${cost} = \\$${l * w * cost}$` }; },
        (rng) => {
            const P = 2 * ri(rng, 8, 12), opts = []; for (let w = 1; w < P / 4; w++) opts.push([P / 2 - w, w]);
            const [[l1, w1], [l2, w2]] = shuffled(rng, opts).slice(0, 2);
            if (l1 * w1 === l2 * w2) return null;
            return { clue: `Rectangle A is $${l1}${unitTex('cm')}$ by $${w1}${unitTex('cm')}$ and rectangle B is $${l2}${unitTex('cm')}$ by $${w2}${unitTex('cm')}$. Both have a perimeter of $${P}${unitTex('cm')}$. Which has the larger area, and by how much?`,
                answer: `${l1 * w1 > l2 * w2 ? 'A' : 'B'}, ${Math.abs(l1 * w1 - l2 * w2)}`, answerDisplay: `${l1 * w1 > l2 * w2 ? 'A' : 'B'}, by ${Math.abs(l1 * w1 - l2 * w2)} cm²`,
                worked: `A: $${l1 * w1}${unitTex('cm', true)}$, B: $${l2 * w2}${unitTex('cm', true)}$. The same perimeter can hold different areas` };
        },
        (rng) => { const s = rc(rng, [4, 5, 6, 7, 8, 9, 10, 11, 12]); return { clue: `A square has an area of $${s * s}${unitTex('cm', true)}$. How long is each side?`, answer: String(s), answerDisplay: `${s} cm`, worked: `$${s} \\times ${s} = ${s * s}$, so each side is $${s}${unitTex('cm')}$` }; },
    ],
    Hard: [
        (rng) => {
            const s = lShape(rng, 'cm'), show = [0, 1, 4, 5];
            return { clue: 'Find the area of the shape. All corners are right angles.', ...areaAns(s.area, 'cm'),
                diagram: { type: 'compound', essential: true, pts: s.pts, sides: show.map(i => ({ i, s: `${[s.L, s.H - s.ch, s.cl, s.ch, s.L - s.cl, s.H][i]} cm` })) },
                worked: `The missing sides are $${s.L} - ${s.L - s.cl} = ${s.cl}$ and $${s.H} - ${s.H - s.ch} = ${s.ch}$. Area $= ${s.L} \\times ${s.H} - ${s.cl} \\times ${s.ch} = ${s.area}${unitTex('cm', true)}$` };
        },
        (rng) => {
            const L = ri(rng, 8, 14), W = ri(rng, 5, 9), p = 1, inner = (L - 2 * p) * (W - 2 * p);
            return { clue: `A lawn $${L}${unitTex('m')}$ by $${W}${unitTex('m')}$ has a path $1${unitTex('m')}$ wide inside its edge, all the way round. What is the area of the path?`,
                ...areaAns(L * W - inner, 'm'), worked: `Lawn $${L} \\times ${W} = ${L * W}$, inside the path $${L - 2} \\times ${W - 2} = ${inner}$: path $= ${L * W} - ${inner} = ${L * W - inner}${unitTex('m', true)}$` };
        },
        (rng) => { const l = 50 * ri(rng, 3, 8), w = 20 * ri(rng, 5, 12); const m2 = l * w, ha = m2 / 10000; return { clue: `One hectare is $10\\,000${unitTex('m', true)}$. A paddock is $${l}${unitTex('m')}$ long and $${w}${unitTex('m')}$ wide. What is its area in hectares?`, answer: String(ha), answerDisplay: `${ha} ha`, worked: `$${l} \\times ${w} = ${String(m2).replace(/\B(?=(\d{3})+(?!\d))/g, '\\,')}${unitTex('m', true)}$, and $\\div 10\\,000$ gives $${ha}$ ha` }; },
        (rng) => { const w = ri(rng, 3, 9), l = ri(rng, w + 1, 15), P = 2 * (l + w); return { clue: `A rectangle has a perimeter of $${P}${unitTex('cm')}$ and a width of $${w}${unitTex('cm')}$. What is its area?`, ...areaAns(l * w, 'cm'), worked: `Length $= ${P} \\div 2 - ${w} = ${l}${unitTex('cm')}$, area $= ${l} \\times ${w} = ${l * w}${unitTex('cm', true)}$` }; },
        (rng) => { const a = ri(rng, 3, 8), k = rc(rng, [2, 3]); return { clue: `A square has sides of $${a}${unitTex('cm')}$. Each side is made ${k} times as long. How many times larger is the new area?`, answer: String(k * k), worked: `Old $${a * a}${unitTex('cm', true)}$, new $${k * a} \\times ${k * a} = ${k * k * a * a}${unitTex('cm', true)}$: $${k * k}$ times` }; },
        (rng) => { const tile = rc(rng, [20, 25, 50]), l = tile * ri(rng, 6, 12), w = tile * ri(rng, 4, 8); return { clue: `How many square tiles with sides of $${tile}${unitTex('cm')}$ are needed to cover a floor $${l}${unitTex('cm')}$ by $${w}${unitTex('cm')}$?`, answer: String((l / tile) * (w / tile)), worked: `$${l} \\div ${tile} = ${l / tile}$ tiles along, $${w} \\div ${tile} = ${w / tile}$ across: $${l / tile} \\times ${w / tile} = ${(l / tile) * (w / tile)}$` }; },
    ],
};
const area = {};
for (const d of ['Easy', 'Medium', 'Hard']) {
    area[d] = [0, 1, 2, 3, 4, 5].map(i => (rng, lvl) => [areaS1, areaS2, areaS3][lvl.rank - 1][d][i](rng, lvl));
}

// ─── Area of parallelograms and triangles (Stage 3) ──────────────────────────
// The height runs from its foot on the base up to the top side, with the right angle marked at the foot.
const para = (b, h, u, slant = 0, off = Math.max(2, Math.round(b / 3))) => ({
    type: 'compound', essential: true, pts: [[0, 0], [b, 0], [b + off, h], [off, h]],
    sides: [{ i: 0, s: `${b} ${u}` }, ...(slant ? [{ i: 1, s: `${slant} ${u}` }] : [])],
    // The height's measure sits on a dimension line outside the left side, clear of the slanted sides.
    lines: [{ a: [off, 0], b: [off, h], dash: true, square: [b, 0] }], dims: [{ a: [0, 0], b: [0, h], s: `${h} ${u}`, off: 12 }],
});
const tri = (b, h, u, apex = 0.4) => ({
    type: 'compound', essential: true, pts: [[0, 0], [b, 0], [b * apex, h]],
    sides: [{ i: 0, s: `${b} ${u}` }], lines: [{ a: [b * apex, 0], b: [b * apex, h], dash: true, square: [b, 0] }],
    dims: [{ a: [0, 0], b: [0, h], s: `${h} ${u}`, off: 12 }],
});
const areaTriangles = {
    Easy: [
        (rng) => { const b = ri(rng, 4, 14), h = ri(rng, 3, 9), u = rc(rng, ['cm', 'm']); return { clue: 'Find the area of the parallelogram.', ...areaAns(b * h, u), diagram: para(b, h, u), worked: `$A = b \\times h = ${b} \\times ${h} = ${b * h}${unitTex(u, true)}$` }; },
        (rng) => { const b = 2 * ri(rng, 2, 8), h = ri(rng, 3, 9), u = rc(rng, ['cm', 'm']); return { clue: 'Find the area of the triangle.', ...areaAns((b * h) / 2, u), diagram: tri(b, h, u, rc(rng, [0.3, 0.5, 0.7])), worked: `$A = \\frac{1}{2} \\times b \\times h = \\frac{1}{2} \\times ${b} \\times ${h} = ${(b * h) / 2}${unitTex(u, true)}$` }; },
        (rng) => { const b = ri(rng, 4, 12), h = 2 * ri(rng, 2, 6); return { clue: `A triangle has a base of $${b}${unitTex('cm')}$ and a perpendicular height of $${h}${unitTex('cm')}$. What is its area?`, ...areaAns((b * h) / 2, 'cm'), worked: `$\\frac{1}{2} \\times ${b} \\times ${h} = ${(b * h) / 2}${unitTex('cm', true)}$` }; },
        (rng) => { const a = 2 * ri(rng, 2, 6), c = ri(rng, 3, 9); return { clue: 'Find the area of the right-angled triangle.', ...areaAns((a * c) / 2, 'cm'), diagram: { type: 'compound', essential: true, pts: [[0, 0], [a, 0], [0, c]], sides: [{ i: 0, s: `${a} cm` }, { i: 2, s: `${c} cm` }] }, worked: `The two shorter sides are the base and height: $\\frac{1}{2} \\times ${a} \\times ${c} = ${(a * c) / 2}${unitTex('cm', true)}$` }; },
        (rng) => { const l = ri(rng, 4, 12), w = 2 * ri(rng, 2, 5); return { clue: `A rectangle $${l}${unitTex('cm')}$ by $${w}${unitTex('cm')}$ is cut along a diagonal into two equal triangles. What is the area of one triangle?`, ...areaAns((l * w) / 2, 'cm'), worked: `The rectangle is $${l * w}${unitTex('cm', true)}$, and half of it is $${(l * w) / 2}${unitTex('cm', true)}$` }; },
        (rng) => { const b = ri(rng, 5, 12), h = ri(rng, 3, 8); return { clue: `A parallelogram is cut and rearranged into a rectangle $${b}${unitTex('cm')}$ long and $${h}${unitTex('cm')}$ high. What was the area of the parallelogram?`, ...areaAns(b * h, 'cm'), worked: `Moving the pieces does not change the area: $${b} \\times ${h} = ${b * h}${unitTex('cm', true)}$` }; },
    ],
    Medium: [
        (rng) => {
            // The slanted side is drawn to its true length: height, run and slant from a Pythagorean triple.
            const [h, run, s] = rc(rng, [[4, 3, 5], [3, 4, 5], [8, 6, 10], [6, 8, 10], [12, 5, 13], [5, 12, 13]]), b = ri(rng, Math.max(5, run + 2), 15);
            return { clue: 'Find the area of the parallelogram. Choose the measurements you need.', ...areaAns(b * h, 'cm'), diagram: para(b, h, 'cm', s, run), worked: `Use the base and the perpendicular height, not the slanted side: $${b} \\times ${h} = ${b * h}${unitTex('cm', true)}$` }; },
        (rng) => { const b = ri(rng, 4, 12), h = ri(rng, 3, 9); return { clue: `A parallelogram has an area of $${b * h}${unitTex('m', true)}$ and a base of $${b}${unitTex('m')}$. What is its perpendicular height?`, answer: String(h), answerDisplay: `${h} m`, worked: `$h = ${b * h} \\div ${b} = ${h}${unitTex('m')}$` }; },
        (rng) => {
            const w = 2 * ri(rng, 3, 6), H = ri(rng, 4, 8), r = ri(rng, 3, 6), tot = w * H + (w * r) / 2;
            return { clue: 'The shape is a rectangle with a triangle on top. Find its total area.', ...areaAns(tot, 'm'),
                diagram: { type: 'compound', essential: true, pts: [[0, 0], [w, 0], [w, H], [w / 2, H + r], [0, H]], sides: [{ i: 0, s: `${w} m` }, { i: 1, s: `${H} m` }], splits: [[[0, H], [w, H]]], lines: [{ a: [w / 2, H + r], b: [w / 2, H], s: `${r} m`, dash: true }] },
                worked: `Rectangle $${w} \\times ${H} = ${w * H}$, triangle $\\frac{1}{2} \\times ${w} \\times ${r} = ${(w * r) / 2}$: total $${tot}${unitTex('m', true)}$` };
        },
        (rng) => { const b = 2 * ri(rng, 3, 8), h = ri(rng, 4, 10), u = 'm'; return { clue: `A triangular sail has a base of $${b}${unitTex(u)}$ and a height of $${h}${unitTex(u)}$. How much sail cloth is in it?`, ...areaAns((b * h) / 2, u), worked: `$\\frac{1}{2} \\times ${b} \\times ${h} = ${(b * h) / 2}${unitTex(u, true)}$` }; },
        (rng) => { const b = ri(rng, 4, 10), h = ri(rng, 3, 8); return { clue: `A triangle and a parallelogram both have a base of $${b}${unitTex('cm')}$ and a height of $${h}${unitTex('cm')}$. How much larger is the parallelogram's area?`, ...areaAns((b * h) / 2, 'cm'), worked: `The triangle is half the parallelogram: $${b * h} - ${(b * h) / 2} = ${(b * h) / 2}${unitTex('cm', true)}$` }; },
        (rng) => { const b = 2 * ri(rng, 2, 7), h = ri(rng, 3, 9), apex = rc(rng, [1.3, 1.5]); return { clue: 'Find the area of the triangle. Its height is measured outside the shape.', ...areaAns((b * h) / 2, 'cm'), diagram: { type: 'compound', essential: true, pts: [[0, 0], [b, 0], [b * apex, h]], sides: [{ i: 0, s: `${b} cm` }], lines: [{ a: [b * apex, 0], b: [b * apex, h], dash: true, square: [0, 0] }, { a: [b, 0], b: [b * apex, 0], dash: true }], dims: [{ a: [b * apex, 0], b: [b * apex, h], s: `${h} cm`, off: -12 }] }, worked: `The height still meets the base line at a right angle: $\\frac{1}{2} \\times ${b} \\times ${h} = ${(b * h) / 2}${unitTex('cm', true)}$` }; },
    ],
    Hard: [
        (rng) => { const h = ri(rng, 4, 10), b = 2 * ri(rng, 3, 8); return { clue: `A triangle has an area of $${(b * h) / 2}${unitTex('cm', true)}$ and a height of $${h}${unitTex('cm')}$. How long is its base?`, answer: String(b), answerDisplay: `${b} cm`, worked: `$b = 2 \\times ${(b * h) / 2} \\div ${h} = ${b}${unitTex('cm')}$` }; },
        (rng) => { const L = ri(rng, 8, 14), W = 2 * ri(rng, 3, 5), b = 2 * ri(rng, 1, 3), h = ri(rng, 2, W - 1), tot = L * W - (b * h) / 2; return { clue: `A triangle with base $${b}${unitTex('m')}$ and height $${h}${unitTex('m')}$ is cut from a rectangle $${L}${unitTex('m')}$ by $${W}${unitTex('m')}$. What area is left?`, ...areaAns(tot, 'm'), worked: `$${L} \\times ${W} - \\frac{1}{2} \\times ${b} \\times ${h} = ${L * W} - ${(b * h) / 2} = ${tot}${unitTex('m', true)}$` }; },
        (rng) => { const b = ri(rng, 5, 12), h = ri(rng, 3, 8), k = ri(rng, 2, 3); return { clue: `A parallelogram has a base of $${b}${unitTex('cm')}$ and a height of $${h}${unitTex('cm')}$. If the base is made $${k}$ times as long and the height stays the same, what is the new area?`, ...areaAns(k * b * h, 'cm'), worked: `$${k * b} \\times ${h} = ${k * b * h}${unitTex('cm', true)}$, $${k}$ times the old $${b * h}$` }; },
        (rng) => { const b = 2 * ri(rng, 3, 8), h = ri(rng, 4, 9), name = who(rng); return { clue: `${name} says a triangle with base $${b}${unitTex('cm')}$ and height $${h}${unitTex('cm')}$ has an area of $${b * h}${unitTex('cm', true)}$. Explain the mistake and give the correct area.`, ...areaAns((b * h) / 2, 'cm'), answerDisplay: `Forgot to halve; ${(b * h) / 2} cm²`, worked: `A triangle is half a parallelogram with the same base and height: $${b * h} \\div 2 = ${(b * h) / 2}${unitTex('cm', true)}$` }; },
        (rng) => { const b1 = 2 * ri(rng, 2, 5), b2 = 2 * ri(rng, 2, 5), h = ri(rng, 3, 7), tot = ((b1 + b2) * h) / 2; return { clue: `Two triangles share the same height of $${h}${unitTex('cm')}$. Their bases are $${b1}${unitTex('cm')}$ and $${b2}${unitTex('cm')}$. What is their total area?`, ...areaAns(tot, 'cm'), worked: `$\\frac{1}{2} \\times ${b1} \\times ${h} + \\frac{1}{2} \\times ${b2} \\times ${h} = ${(b1 * h) / 2} + ${(b2 * h) / 2} = ${tot}${unitTex('cm', true)}$` }; },
        (rng) => { const s = 2 * ri(rng, 3, 7), cost = rc(rng, [4, 5, 8, 10]); return { clue: `A triangular garden bed has a base of $${s}${unitTex('m')}$ and a height of $${s}${unitTex('m')}$. Mulch costs $\\$${cost}$ a square metre. What does it cost to cover the bed?`, answer: String(((s * s) / 2) * cost), answerDisplay: `$${((s * s) / 2) * cost}`, worked: `Area $\\frac{1}{2} \\times ${s} \\times ${s} = ${(s * s) / 2}${unitTex('m', true)}$, cost $${(s * s) / 2} \\times \\$${cost} = \\$${((s * s) / 2) * cost}$` }; },
    ],
};

const KINDS = { 'shape-features': features, symmetry, area, 'area-triangles': areaTriangles };

export const genShapesArea = primaryGenerator(KINDS);
