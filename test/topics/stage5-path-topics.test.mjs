// =============================================================
// test/topics/stage5-path-topics.test.mjs — verifiers for the four
// Stage 5 Path topics added from the 2026 curriculum: Networks,
// Polynomials, Logarithms and Functions.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { genStage5, DIFFS, approxEqual, checkStructure } from '../_helpers.mjs';

const nums = (s) => [...String(s).matchAll(/-?\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
// Evaluate a displayed polynomial/quadratic string (e.g. "2x^3 - 5x + 1") at x.
function evalAt(expr, x) {
    const e = String(expr).replace(/\s/g, '').replace(/\^/g, '**')
        .replace(/(\d)x/g, '$1*x').replace(/x/g, `(${x})`);
    return Function(`return (${e});`)();
}

const NEW = {
    'Networks': ['euler', 'degree-sum', 'euler-trail'],
    'Polynomials': ['degree', 'remainder', 'factor-theorem'],
    'Logarithms': ['evaluate', 'laws', 'solve'],
    'Functions': ['evaluate', 'domain-range', 'circle', 'hyperbola'],
};

test('Stage 5 Path topics: every sub-op is structurally valid and generates', () => {
    for (const [topic, ops] of Object.entries(NEW)) {
        for (const op of ops) {
            let count = 0;
            for (const diff of DIFFS) {
                for (let seed = 1; seed <= 40; seed++) {
                    const qs = genStage5({ topic, difficulty: diff, count: 6, seed,
                        subOpsFilter: { [topic]: [op] } });
                    for (const q of qs) { checkStructure(q, `${topic}/${op}/${diff}/seed${seed}`, assert); count++; }
                }
            }
            assert.ok(count > 30, `${topic}/${op}: only ${count} questions generated`);
        }
    }
});

test('Networks Euler: V + F − E = 2 holds for the recomputed answer', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 120; seed++) {
            const qs = genStage5({ topic: 'Networks', difficulty: diff, count: 6, seed,
                subOpsFilter: { Networks: ['euler'] } });
            for (const q of qs) {
                const [x, y, z] = nums(q.clue);
                const a = Number(q.answer);
                let ok;
                if (/^(Yes|No)$/.test(q.answer)) ok = (q.answer === 'Yes') === (x + z - y === 2);  // claim: x=V, y=E, z=F
                else if (/each of degree|vertices has degree/.test(q.clue)) ok = a === 2 - x + x * y / 2; // x=V, y=degree
                else if (/not counting the outside region/i.test(q.clue)) ok = a === 1 - x + y;       // enclosed regions: F - 1, x=V, y=E
                else if (/more edges?/.test(q.clue)) ok = a === 2 - x + y + z;                  // x=V, y=E, z=edges added
                else if (/(?:number of|how many) \*faces\*/.test(q.clue)) ok = a === 2 - x + y;        // x=V, y=E
                else if (/number of \*vertices\*/.test(q.clue)) ok = a === 2 - y + x; // x=E, y=F
                else ok = a === x + y - 2;                                            // edges: x=V, y=F
                assert.ok(ok, `${diff}/seed${seed}: ${q.clue} → ${q.answer}`);
                checked++;
            }
        }
    }
    assert.ok(checked > 30, `only ${checked} Euler questions verified`);
});

test('Networks degree/edges & Eulerian classification are correct', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 120; seed++) {
            for (const op of ['degree-sum', 'euler-trail']) {
                const qs = genStage5({ topic: 'Networks', difficulty: diff, count: 4, seed,
                    subOpsFilter: { Networks: [op] } });
                for (const q of qs) {
                    // degree list lives in the clue, or in the diagram when one is drawn
                    const fromClue = (re) => { const m = q.clue.match(re); return m ? m[1].split(',').map(Number) : null; };
                    if (op === 'degree-sum') {
                        if (/sum of the degrees/.test(q.clue)) {
                            const E = nums(q.clue)[0];
                            assert.equal(Number(q.answer), 2 * E, `${diff}/seed${seed}: ${q.clue}`);
                        } else {
                            const list = q.diagram ? q.diagram.degrees : fromClue(/degrees \$([\d, ]+)\$/);
                            assert.equal(Number(q.answer), list.reduce((x, y) => x + y, 0) / 2, `${diff}/seed${seed}: ${q.clue}`);
                        }
                    } else if (diff === 'Hard') {
                        // Hard asks for the edges to add to reach an Eulerian circuit (checked in
                        // test/topics/stage5-fixes-measure.test.mjs), not the classification.
                        checked++;
                        continue;
                    } else {
                        const list = q.diagram ? q.diagram.degrees : fromClue(/degree \$([\d, ]+)\$/);
                        const odd = list.filter(d => d % 2 === 1).length;
                        const exp = odd === 0 ? 'Eulerian circuit' : odd === 2 ? 'Eulerian trail' : 'neither';
                        assert.equal(q.answer, exp, `${diff}/seed${seed}: ${q.clue}`);
                    }
                    checked++;
                }
            }
        }
    }
    assert.ok(checked > 40, `only ${checked} network questions verified`);
});

test('Polynomials remainder/factor: answer matches P(k) of the shown polynomial', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 150; seed++) {
            for (const op of ['remainder', 'factor-theorem', 'degree']) {
                const qs = genStage5({ topic: 'Polynomials', difficulty: diff, count: 4, seed,
                    subOpsFilter: { Polynomials: [op] } });
                for (const q of qs) {
                    const pm = q.clue.match(/P\(x\) = ([^$]+)\$/);
                    if (op === 'degree') {
                        // Easy/Medium degree: the highest power written in the polynomial (progression-polynomials covers Hard)
                        if (/state the \*degree\*/.test(q.clue) && pm) {
                            const deg = Math.max(...[...pm[1].matchAll(/x(?:\^(\d+))?/g)].map(m => (m[1] ? Number(m[1]) : 1)));
                            assert.equal(Number(q.answer), deg, `${q.clue}`);
                        }
                        checked++; continue;
                    }
                    // Easy/Hard forms with a divisor (2x ∓ 1), an unknown k, or no divisor are checked in progression-polynomials
                    const km = q.clue.match(/\(x ([+-]) (\d+)\)/);
                    if (!pm || !km || /k/.test(pm[1])) continue;
                    const k = (km[1] === '-' ? 1 : -1) * Number(km[2]);
                    const Pk = evalAt(pm[1], k);
                    if (op === 'remainder') {
                        assert.equal(Number(q.answer), Pk, `${diff}/seed${seed}: ${q.clue} → ${q.answer} (P(${k})=${Pk})`);
                    } else {
                        assert.equal(q.answer, Pk === 0 ? 'Yes' : 'No', `${diff}/seed${seed}: ${q.clue} (P(${k})=${Pk})`);
                    }
                    checked++;
                }
            }
        }
    }
    assert.ok(checked > 60, `only ${checked} polynomial questions verified`);
});

test('Logarithms: evaluate / solve answers are correct', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 150; seed++) {
            for (const op of ['evaluate', 'solve']) {
                const qs = genStage5({ topic: 'Logarithms', difficulty: diff, count: 4, seed,
                    subOpsFilter: { Logarithms: [op] } });
                for (const q of qs) {
                    let m;
                    if (op === 'evaluate' && (m = q.clue.match(/\\log_\{(\d+)\}\((\d+)\)(?=\$)/)) && !/\+|\\frac/.test(q.clue)) {
                        const [base, arg] = [+m[1], +m[2]];
                        assert.ok(approxEqual(Number(q.answer), Math.round(Math.log(arg) / Math.log(base))),
                            `eval ${diff}/seed${seed}: ${q.clue} → ${q.answer}`);
                        checked++;
                    } else if (op === 'solve' && (m = q.clue.match(/\$(\d+)\^x = (\d+)\$/))) {
                        assert.ok(approxEqual(Number(q.answer), Math.log(+m[2]) / Math.log(+m[1])),
                            `solve-exp ${diff}/seed${seed}: ${q.clue} → ${q.answer}`);
                        checked++;
                    } else if (op === 'solve' && (m = q.clue.match(/\\log_\{(\d+)\}\(x\) = (\d+)\$/))) {
                        assert.equal(Number(q.answer), (+m[1]) ** (+m[2]), `solve-log ${diff}/seed${seed}: ${q.clue}`);
                        checked++;
                    } else if (op === 'solve' && (m = q.clue.match(/\\log_\{(\d+)\}\(x\) \+ \\log_\{\d+\}\(x - (\d+)\) = (\d+)/))) {
                        // log_b(x) + log_b(x - k) = c  →  x(x - k) = b^c, with x - k > 0
                        const [b, k, c] = [+m[1], +m[2], +m[3]], root = Number(q.answer);
                        assert.equal(root * (root - k), b ** c, `solve-sum ${diff}/seed${seed}: ${q.clue} → ${q.answer}`);
                        assert.ok(root - k > 0, `solve-sum domain ${diff}/seed${seed}: ${q.clue} → ${q.answer}`);
                        checked++;
                    }
                }
            }
        }
    }
    assert.ok(checked > 40, `only ${checked} logarithm questions verified`);
});

test('Networks: attached graph diagram realises the stated degree sequence', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 150; seed++) {
            for (const op of ['degree-sum', 'euler-trail']) {
                const qs = genStage5({ topic: 'Networks', difficulty: diff, count: 4, seed,
                    subOpsFilter: { Networks: [op] } });
                for (const q of qs) {
                    if (!q.diagram || q.diagram.type !== 'network') continue;
                    const { degrees, edges } = q.diagram;
                    const deg = degrees.map(() => 0);
                    for (const [a, b] of edges) { deg[a]++; deg[b]++; assert.ok(a !== b, 'self-loop'); }
                    assert.deepEqual(deg, degrees, `${diff}/seed${seed}: edges don't realise degrees`);
                    checked++;
                }
            }
        }
    }
    assert.ok(checked > 20, `only ${checked} network diagrams verified`);
});

test('Functions: graph diagrams carry parameters consistent with the answer', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 120; seed++) {
            for (const op of ['circle', 'hyperbola']) {
                const qs = genStage5({ topic: 'Functions', difficulty: diff, count: 4, seed,
                    subOpsFilter: { Functions: [op] } });
                for (const q of qs) {
                    if (!q.diagram) continue;
                    if (q.diagram.type === 'coord-circle') {
                        // the displayed equation must expand to this centre/radius
                        const em = q.clue.match(/x\^2 \+ y\^2 ([+-]) (\d+)x ([+-]) (\d+)y ([+-]) (\d+) = 0/);
                        if (!em) continue;
                        const D = (em[1] === '-' ? -1 : 1) * +em[2], E = (em[3] === '-' ? -1 : 1) * +em[4], F = (em[5] === '-' ? -1 : 1) * +em[6];
                        assert.ok(approxEqual(q.diagram.h, -D / 2)); assert.ok(approxEqual(q.diagram.k, -E / 2));
                        assert.ok(approxEqual(q.diagram.r, Math.sqrt(q.diagram.h ** 2 + q.diagram.k ** 2 - F)));
                        checked++;
                    } else if (q.diagram.type === 'hyperbola') {
                        const asy = q.answer.match(/^([xy])=(-?\d+)$/);
                        if (asy) assert.equal(asy[1] === 'x' ? q.diagram.h : q.diagram.k, Number(asy[2]),
                            `${diff}/seed${seed}: asymptote ${q.answer} vs diagram`);
                        checked++;
                    }
                }
            }
        }
    }
    assert.ok(checked > 20, `only ${checked} function diagrams verified`);
});

test('Functions: f(k) evaluation and circle centre/radius are correct', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 150; seed++) {
            for (const op of ['evaluate', 'circle']) {
                const qs = genStage5({ topic: 'Functions', difficulty: diff, count: 4, seed,
                    subOpsFilter: { Functions: [op] } });
                for (const q of qs) {
                    if (op === 'evaluate') {
                        const fm = q.clue.match(/f\(x\) = ([^$]+)\$, evaluate \$f\((-?\d+)\)/);
                        if (!fm) continue;
                        assert.equal(Number(q.answer), evalAt(fm[1], Number(fm[2])),
                            `eval ${diff}/seed${seed}: ${q.clue} → ${q.answer}`);
                        checked++;
                    } else {
                        const em = q.clue.match(/x\^2 \+ y\^2 ([+-]) (\d+)x ([+-]) (\d+)y ([+-]) (\d+) = 0/);
                        if (!em) continue;
                        const D = (em[1] === '-' ? -1 : 1) * +em[2];
                        const E = (em[3] === '-' ? -1 : 1) * +em[4];
                        const F = (em[5] === '-' ? -1 : 1) * +em[6];
                        const h = -D / 2, k = -E / 2, r = Math.sqrt(h * h + k * k - F);
                        if (/\*centre\*/.test(q.clue)) {
                            assert.equal(q.answer, `(${h},${k})`, `centre ${diff}/seed${seed}: ${q.clue}`);
                        } else {
                            assert.ok(approxEqual(Number(q.answer), r), `radius ${diff}/seed${seed}: ${q.clue} → ${q.answer} (r=${r})`);
                        }
                        checked++;
                    }
                }
            }
        }
    }
    assert.ok(checked > 40, `only ${checked} function questions verified`);
});
