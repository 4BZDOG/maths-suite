// =============================================================
// test/topics/stage5-fixes-measure.test.mjs — regression tests for the Stage 5
// Measurement & Space / Statistics review fixes:
//   1. Networks euler: every (V, E, F) drawn is a possible simple planar graph.
//   2. Similar triangles and corresponding angles: the answer is not given in the clue.
//   3. Stated precision: "to N d.p." answers show exactly N decimals (sweep).
//   4. Rounded answers carry a rounding instruction (sweep).
//   5. Networks euler-trail: Hard asks a different question from Medium.
//   6. Trigonometry obtuse-angles: Easy and Medium contain an obtuse angle.
//   7. Congruence: AAS states the side's position; Hard answers "Yes, SAS/RHS".
//   8. Five-number summary: the full summary is asked for, answer in order.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { genStage5, DIFFS } from '../_helpers.mjs';
import { SUB_OPS } from '../../generators/subOps.js';

const SEEDS = 40;

// ---- 1. Euler's formula: planar bounds --------------------------------------
test('Networks euler: every (V, E, F) is a possible connected simple planar graph', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const qs = genStage5({ topic: 'Networks', difficulty: diff, count: 6, seed,
                subOpsFilter: { Networks: ['euler'] } });
            for (const q of qs) {
                const text = `${q.clue} ${q.answerDisplay}`;
                const V = (text.match(/\$(\d+)\$\s+vertices/) || [])[1];
                const E = (text.match(/\$(\d+)\$\s+edges/) || [])[1];
                const F = (text.match(/\$(\d+)\$\s+faces/) || [])[1];
                const vals = { V: V && +V, E: E && +E, F: F && +F };
                const deg = q.clue.match(/\$(\d+)\$ vertices, each of degree \$(\d+)\$|every one of the \$(\d+)\$ vertices has degree \$(\d+)\$/);
                const added = q.clue.match(/\$(\d+)\$ more edges?/);
                let claimed = false;
                if (/^(Yes|No)$/.test(q.answer)) {
                    // Hard: a claimed graph; the answer says whether V + F - E = 2
                    assert.equal(diff, 'Hard');
                    assert.ok(vals.V && vals.E && vals.F, `${diff}/seed${seed}: ${q.clue}`);
                    assert.equal(q.answer === 'Yes', vals.V - vals.E + vals.F === 2, `claim: ${q.clue} -> ${q.answer}`);
                    claimed = true;
                } else if (deg) {
                    // Hard: every vertex has the same degree, so E comes from the degree sum
                    assert.equal(diff, 'Hard');
                    vals.V = +(deg[1] ?? deg[3]); vals.E = vals.V * +(deg[2] ?? deg[4]) / 2; vals.F = Number(q.answer);
                } else if (/not counting the outside region/i.test(q.clue)) {
                    // Medium: enclosed regions are every face but the outside one
                    assert.equal(diff, 'Medium');
                    vals.F = Number(q.answer) + 1;
                } else if (added) {
                    // Hard: k edges added, so the answer is the faces of the bigger graph
                    assert.equal(diff, 'Hard');
                    vals.E += +added[1]; vals.F = Number(q.answer);
                } else {
                    // The asked quantity is the answer; the other two are in the clue.
                    const missing = Object.keys(vals).filter(k => vals[k] === undefined || Number.isNaN(vals[k]));
                    assert.equal(missing.length, 1, `${diff}/seed${seed}: ${q.clue}`);
                    vals[missing[0]] = Number(q.answer);
                }
                const { V: v, E: e, F: f } = vals;
                const label = `${diff}/seed${seed}: V=${v} E=${e} F=${f} (${q.clue})`;
                if (!claimed) assert.equal(v - e + f, 2, `Euler's formula fails: ${label}`);
                assert.ok(v >= 4, `V too small: ${label}`);
                assert.ok(e >= v - 1 && e <= 3 * v - 6, `E outside V-1..3V-6 (planar bound): ${label}`);
                assert.ok(f >= 1, `F must be at least 1: ${label}`);
                checked++;
            }
        }
    }
    assert.ok(checked > 300, `only ${checked} euler questions checked`);
});

// ---- 2. Answers given in the clue ------------------------------------------
const clueNumbers = (s) => new Set([...String(s).matchAll(/\d+(?:\.\d+)?/g)].map(m => Number(m[0])));

test('similar-ratio (Medium): the asked side is a different side and its length is not in the clue', () => {
    let checked = 0;
    for (const diff of ['Medium']) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const qs = genStage5({ topic: 'Properties of Geometrical Figures', difficulty: diff, count: 6, seed,
                subOpsFilter: { 'Properties of Geometrical Figures': ['similar-ratio'] } });
            for (const q of qs) {
                if (!/Find the side|corresponds|matches the|matching/.test(q.clue)) continue;
                assert.ok(!clueNumbers(q.clue).has(Number(q.answer)),
                    `${diff}/seed${seed}: answer ${q.answer} is given in "${q.clue}"`);
                checked++;
            }
        }
    }
    assert.ok(checked > 40, `only ${checked} similar-ratio questions checked`);
});

test('similar-triangles (Medium): the answer length is not given in the clue', () => {
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        const qs = genStage5({ topic: 'Geometry', difficulty: 'Medium', count: 6, seed,
            subOpsFilter: { Geometry: ['similar-triangles'] } });
        for (const q of qs) {
            assert.ok(!clueNumbers(q.clue).has(Number(q.answer)),
                `seed${seed}: answer ${q.answer} is given in "${q.clue}"`);
            checked++;
        }
    }
    assert.ok(checked > 40, `only ${checked} similar-triangles questions checked`);
});

test('corresponding angles (Hard): the answer is not the angle given in the clue', () => {
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        // A page holds each template once or twice, so a full page gives enough of this one.
        const qs = genStage5({ topic: 'Properties of Geometrical Figures', difficulty: 'Hard', count: 16, seed,
            subOpsFilter: { 'Properties of Geometrical Figures': ['angles'] } });
        for (const q of qs) {
            if (!/corresponding/i.test(q.clue)) continue;
            assert.ok(!clueNumbers(q.clue).has(Number(q.answer)),
                `seed${seed}: answer ${q.answer} is given in "${q.clue}"`);
            checked++;
        }
    }
    assert.ok(checked > 10, `only ${checked} corresponding-angle questions checked`);
});

// ---- 7. Congruence ----------------------------------------------------------
test('congruent-tests: AAS states the side is not between the angles; Hard answers "Yes, SAS/RHS"', () => {
    let aas = 0, hard = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const qs = genStage5({ topic: 'Properties of Geometrical Figures', difficulty: diff, count: 6, seed,
                subOpsFilter: { 'Properties of Geometrical Figures': ['congruent-tests'] } });
            for (const q of qs) {
                if (diff === 'Easy' && q.answer === 'AAS') {
                    assert.match(q.clue, /not between/, `${diff}/seed${seed}: AAS clue is ambiguous: ${q.clue}`);
                    aas++;
                }
                if (diff === 'Hard' && /congruent/.test(q.clue)) {
                    assert.match(q.answer, /^Yes, (SAS|RHS)$/, `Hard/seed${seed}: ${q.answer} for "${q.clue}"`);
                    hard++;
                }
            }
        }
    }
    assert.ok(aas > 0 && hard > 0, `no coverage (AAS ${aas}, Hard ${hard})`);
});

// ---- 5. euler-trail: Hard differs in kind from Medium -----------------------
test('euler-trail: Medium and Hard share at most 2 clues over 2 seeds, and Hard answers the edges to add', () => {
    const clueSet = (diff) => {
        const set = new Set();
        for (const seed of [1, 2]) {
            for (const q of genStage5({ topic: 'Networks', difficulty: diff, count: 12, seed,
                subOpsFilter: { Networks: ['euler-trail'] } })) set.add(q.clue);
        }
        return set;
    };
    const med = clueSet('Medium'), hard = clueSet('Hard');
    const shared = [...hard].filter(c => med.has(c)).length;
    assert.ok(shared <= 2, `${shared} clues shared between Medium and Hard`);

    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of genStage5({ topic: 'Networks', difficulty: 'Hard', count: 6, seed,
            subOpsFilter: { Networks: ['euler-trail'] } })) {
            const list = q.diagram ? q.diagram.degrees : (q.clue.match(/degrees? \$([\d, ]+)\$/) || [])[1]?.split(',').map(Number);
            assert.ok(list && list.length > 0, `no degree list: ${q.clue}`);
            assert.equal(list.reduce((s, d) => s + d, 0) % 2, 0, `odd degree sum: ${q.clue}`);
            const odd = list.filter(d => d % 2 === 1).length;
            const L = `seed${seed}: ${q.clue} -> ${q.answer}`;
            const names = 'ABCDEF'.slice(0, list.length).split('');
            const joined = q.clue.match(/joining \$([A-F])\$ and \$([A-F])\$|from \$([A-F])\$ to \$([A-F])\$/);
            if (joined) {
                // an edge is added between two named vertices: classify the new network
                const ends = [joined[1] ?? joined[3], joined[2] ?? joined[4]].map(x => names.indexOf(x));
                const after = list.map((d, k) => (ends.includes(k) ? d + 1 : d));
                const o2 = after.filter(d => d % 2 === 1).length;
                assert.equal(q.answer, o2 === 0 ? 'Eulerian circuit' : o2 === 2 ? 'Eulerian trail' : 'neither', L);
            } else if (/start and finish|ends of any/.test(q.clue)) {
                // the trail runs between the two odd vertices
                assert.equal(odd, 2, L);
                assert.equal(q.answer, names.filter((_, k) => list[k] % 2 === 1).join(' and '), L);
            } else if (/does not need to finish|may finish anywhere/.test(q.clue)) {
                assert.equal(Number(q.answer), (odd - 2) / 2, L);
            } else {
                assert.equal(Number(q.answer), odd / 2, L);
            }
            checked++;
        }
    }
    assert.ok(checked > 100, `only ${checked} Hard euler-trail questions checked`);
});

// ---- 6. obtuse-angles: every Easy and Medium question has an obtuse angle ---
test('Trigonometry obtuse-angles: Easy and Medium questions each contain an obtuse angle', () => {
    let checked = 0;
    for (const diff of ['Easy', 'Medium']) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const qs = genStage5({ topic: 'Trigonometry', difficulty: diff, count: 6, seed,
                subOpsFilter: { Trigonometry: ['obtuse-angles'] } });
            for (const q of qs) {
                const angs = [...q.clue.matchAll(/\b[ABC]\s*=\s*(\d+)/g)].map(m => Number(m[1]));
                assert.ok(angs.some(a => a > 90 && a < 180), `${diff}/seed${seed}: no obtuse angle in "${q.clue}"`);
                checked++;
            }
        }
    }
    assert.ok(checked > 80, `only ${checked} obtuse-angle questions checked`);
});

// ---- 8. Five-number summary ----------------------------------------------------
test('five-number-summary: the full summary is asked for and its answer is min, Q1, median, Q3, max in order', () => {
    let asked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const qs = genStage5({ topic: 'Statistics', difficulty: diff, count: 8, seed,
                subOpsFilter: { Statistics: ['five-number-summary'] } });
            for (const q of qs) {
                if (!/five-number summary/.test(q.clue)) continue;
                const parts = q.answer.split(',').map(s => Number(s.trim()));
                assert.equal(parts.length, 5, `${diff}/seed${seed}: ${q.answer}`);
                assert.ok(parts.every((v, i) => i === 0 || v >= parts[i - 1]), `not in order: ${q.answer}`);
                asked++;
            }
        }
    }
    assert.ok(asked > 20, `five-number summary asked only ${asked} times`);
});

// ---- 3 & 4. Precision and rounding sweep over every Stage 5 op --------------
const ROUNDING = /d\.p\.|decimal place|nearest|significant|correct to|round|approximately|\\approx/i;
// Clues that compute with trig, roots, pi or a mean are not exact; a decimal answer there
// must say how it was rounded.
const INEXACT_WORKED = /\\sin|\\cos|\\tan|\\sqrt|√|π|\\pi|\bsin|\bcos|\btan|sqrt|\\approx/;

test('Stage 5 sweep: stated decimal places are shown exactly; rounded answers carry a rounding instruction', () => {
    const problems = [];
    let total = 0;
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const op of ops) {
            if (op.stages && !op.stages.includes('Stage 5')) continue;
            for (const diff of DIFFS) {
                for (let seed = 1; seed <= 10; seed++) {
                    const qs = genStage5({ topic, difficulty: diff, count: 6, seed,
                        subOpsFilter: { [topic]: [op.key] } });
                    for (const q of qs) {
                        total++;
                        const label = `${topic}/${op.key}/${diff}/seed${seed}`;
                        const dp = (q.clue.match(/\b(\d+)\s*(?:d\.p\.|decimal places?)/i) || [])[1];
                        // Exponents (cm^3, 10^6) are not quantities, so they are not counted.
                        const disp = String(q.answerDisplay ?? q.answer).replace(/\^\{?\d+\}?/g, '');
                        if (dp !== undefined) {
                            for (const tok of disp.match(/\d+(?:\.\d+)?/g) || []) {
                                const places = (tok.split('.')[1] || '').length;
                                if (places !== Number(dp)) problems.push(`${label}: "${disp}" not to ${dp} d.p. ("${q.clue}")`);
                            }
                        } else if (/\d\.\d/.test(disp) && !ROUNDING.test(q.clue)) {
                            // Single numeric answers only (lists are exact values, sorted or matched),
                            // money is exact to the cent, and the worked line must show an approximation.
                            const single = !disp.includes(',');
                            const money = /\\\$/.test(disp) || /\\\$/.test(q.clue);
                            if (single && !money && INEXACT_WORKED.test(q.worked || '')) {
                                problems.push(`${label}: "${disp}" is rounded with no instruction ("${q.clue}")`);
                            }
                        }
                    }
                }
            }
        }
    }
    assert.ok(total > 1000, `only ${total} questions swept`);
    assert.deepEqual(problems.slice(0, 40), [], `${problems.length} precision/rounding problems`);
});
