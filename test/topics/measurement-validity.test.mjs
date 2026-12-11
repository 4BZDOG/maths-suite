// =============================================================
// test/topics/measurement-validity.test.mjs — Measurement & Space review fixes.
//
// Pins the geometry-validity rules a teacher checks by hand:
//   - three side lengths in a triangle question always form a triangle;
//   - a rectangle's length is never shorter than its width (diagram and clue);
//   - shape definitions that only one shape fits (quadrilateral Easy / Medium);
//   - the diagonals question asks about every shape of its kind ("always");
//   - a Stage 4 distance between two points is framed as Pythagoras;
//   - a printed diagram label uses the π symbol, not the word "pi".
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS } from '../_helpers.mjs';

const SEEDS = 40;

// Pythagoras triad check: "(a, b, c)" tuples in the clue are the three side lengths.
function sidesOf(clue) {
    const m = clue.match(/\((-?\d+(?:\.\d+)?), (-?\d+(?:\.\d+)?), (-?\d+(?:\.\d+)?)\)/);
    return m ? m.slice(1).map(Number) : null;
}

test('Pythagoras triads: the three sides always form a triangle (a + b > c)', () => {
    let checked = 0;
    for (const diff of DIFFS) for (let seed = 1; seed <= SEEDS; seed++) {
        const qs = gen({ topic: "Pythagoras' Theorem", difficulty: diff, count: 12, seed,
            subOpsFilter: { "Pythagoras' Theorem": ['triads'] } });
        for (const q of qs) {
            const s = sidesOf(q.clue);
            if (!s) continue;
            checked++;
            const [p, r, t] = [...s].sort((x, y) => x - y);
            assert.ok(p + r > t, `${diff}/seed${seed}: sides ${s.join(', ')} are not a triangle: ${q.clue}`);
        }
    }
    assert.ok(checked > 200, `only ${checked} triad questions with three sides`);
});

test('Rectangles: length is never shorter than width (diagram labels)', () => {
    let checked = 0;
    for (const topic of ['Length', 'Area', "Pythagoras' Theorem"]) for (const diff of DIFFS) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            for (const q of gen({ topic, difficulty: diff, count: 12, seed })) {
                const d = q.diagram;
                if (!d || d.type !== 'rectangle' || d.l == null || d.w == null) continue;
                checked++;
                assert.ok(d.l >= d.w, `${topic}/${diff}/seed${seed}: l=${d.l} < w=${d.w}: ${q.clue}`);
            }
        }
    }
    assert.ok(checked > 20, `only ${checked} rectangle diagrams`);
});

test('Rectangle perimeter (Easy): the clue gives the longer side first', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: 'Length', difficulty: 'Easy', count: 12, seed,
            subOpsFilter: { Length: ['perimeter'] } })) {
            const m = q.clue.match(/\$(\d+)\\text\{ cm\}\$ long and \$(\d+)/);
            if (!m) continue;
            assert.ok(Number(m[1]) >= Number(m[2]), `seed${seed}: length shorter than width: ${q.clue}`);
        }
    }
});

test('Quadrilaterals (Easy): no description fits more than one shape', () => {
    // A description the square or rhombus also satisfies would make the answer wrong.
    const BANNED = ['opposite sides equal and four right angles', 'four right angles and two pairs of equal opposite sides',
        'two pairs of adjacent equal sides'];
    const banned = BANNED.map(b => new RegExp(`(with|has) ${b}[.?]`));
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: 'Properties of Geometrical Figures', difficulty: 'Easy', count: 12, seed,
            subOpsFilter: { 'Properties of Geometrical Figures': ['quad-properties'] } })) {
            checked++;
            for (const re of banned) assert.ok(!re.test(q.clue), `seed${seed}: ambiguous description: ${q.clue}`);
        }
    }
    assert.ok(checked > 100, `only ${checked} Easy quadrilateral questions`);
});

test('Diagonals: the question asks whether they are always equal', () => {
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: 'Properties of Geometrical Figures', difficulty: 'Medium', count: 12, seed,
            subOpsFilter: { 'Properties of Geometrical Figures': ['quad-properties'] } })) {
            if (!/diagonals|diagonal/i.test(q.clue) || /bisect|cut each other|midpoints/i.test(q.clue)) continue;
            checked++;
            assert.ok(/always|every/i.test(q.clue), `seed${seed}: diagonals question must say always/every: ${q.clue}`);
            if (/trapezium/.test(q.clue)) assert.equal(q.answer, 'No', `seed${seed}: trapezium diagonals are not always equal`);
        }
    }
    assert.ok(checked > 10, `only ${checked} diagonal questions`);
});

test('Stage 4 distance between two points is framed as Pythagoras', () => {
    let checked = 0;
    for (const diff of DIFFS) for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: "Pythagoras' Theorem", difficulty: diff, count: 12, seed,
            subOpsFilter: { "Pythagoras' Theorem": ['hypotenuse'] } })) {
            if (!/distance between the points/i.test(q.clue)) continue;
            checked++;
            assert.ok(/Pythagoras/.test(q.clue), `${diff}/seed${seed}: distance without Pythagoras framing: ${q.clue}`);
        }
    }
    assert.ok(checked > 5, `only ${checked} coordinate-distance questions`);
});

test('Printed diagram labels use the π symbol, not the word "pi"', () => {
    for (const topic of ['Volume']) for (const diff of DIFFS) for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic, difficulty: diff, count: 12, seed })) {
            const g = q.diagram?.givenP;
            if (g !== undefined) assert.ok(!/\bpi\b/.test(g), `${diff}/seed${seed}: printed label "${g}" spells pi`);
            if (q.diagram?.given) assert.ok(!/\bpi\b/.test(q.diagram.given), `${diff}/seed${seed}: label "${q.diagram.given}" spells pi`);
        }
    }
});
