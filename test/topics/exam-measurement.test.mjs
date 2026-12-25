// =============================================================
// test/topics/exam-measurement.test.mjs — exam-style measurement & ratio variants
// (generators/exam/measurement.js). Every answer is recomputed from the clue text.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS } from '../../generators/exam/measurement.js';
import { mulberry32 } from '../../generators/genUtils.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const num = (s) => Number(String(s).replace(/\\,|\\/g, '').replace(/\s/g, ''));
const close = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;

// Recompute the expected answer from the clue text. Returns null when the
// clue is a shape this checker does not parse (the generator is then only
// checked structurally).
const EXPECT = {
    'map-scale': (c) => {
        let m = c.match(/(?:represents|to) \$(\d+)\$ km\. [^$]*?\$([\d.]+)\$ cm (?:apart|long)/);
        if (m) return { v: Number(m[2]) * Number(m[1]), kind: 'num' };
        m = c.match(/scale of \$1 : ([\d\\,]+)\$\. Two points are \$(\d+)\$ cm/);
        if (m) return { v: Number(m[2]) * num(m[1]) / 100000, kind: 'num' };
        m = c.match(/scale of \$1 : ([\d\\,]+)\$\. Two towns are \$([\d.]+)\$ km/);
        if (m) return { v: Number(m[2]) * 100000 / num(m[1]), kind: 'num' };
        m = c.match(/scale of \$1 : ([\d\\,]+)\$, a road is \$(\d+)\$ cm/);
        if (m) return { v: Number(m[2]) * num(m[1]) / 100000, kind: 'num' };
        m = c.match(/scale of \$1 : ([\d\\,]+)\$\. The trail is \$(\d+)\$ cm/);
        if (m) return { v: Number(m[2]) * num(m[1]) / 100000, kind: 'num' };
        m = c.match(/uses a scale of \$1 : (\d+)\$\. A wall is \$(\d+)\$ cm/);
        if (m) return { v: Number(m[2]) * Number(m[1]) / 100, kind: 'num' };
        m = c.match(/(?:scale of|uses) \$1 : ([\d\\,]+)\$\. Two towns are \$(\d+)\$ cm apart on the map\. (?:What is the real distance|How far apart are they) in metres/);
        if (m) return { v: Number(m[2]) * num(m[1]) / 100, kind: 'num' };
        m = c.match(/scale of \$1 : ([\d\\,]+)\$\. How many centimetres on the map represent \$(\d+)\$ km/);
        if (m) return { v: Number(m[2]) * 100000 / num(m[1]), kind: 'num' };
        // Widened wordings (same maths, different sentence shapes). The "bridge" wording must
        // come before the "$1$ cm represents" ratio check, which would otherwise claim it.
        m = c.match(/\$([\d.]+)\$ cm long\. If \$1\$ cm represents \$(\d+)\$ km/);
        if (m) return { v: Number(m[1]) * Number(m[2]), kind: 'num' };
        m = c.match(/\$(\d+)\$ cm (?:represents|stands for|for) \$(\d+)\$ km/);
        if (m) return { v: `1 : ${(Number(m[2]) * 100000) / Number(m[1])}`, kind: 'str' };
        m = c.match(/for every \$(\d+)\$ km\. [^$]*?\$([\d.]+)\$ cm (?:apart|long)/);
        if (m) return { v: Number(m[2]) * Number(m[1]), kind: 'num' };
        m = c.match(/to \$(\d+)\$ km, [^$]*?\$([\d.]+)\$ cm/);
        if (m) return { v: Number(m[2]) * Number(m[1]), kind: 'num' };
        m = c.match(/scale of \$1 : ([\d\\,]+)\$, two points are \$(\d+)\$ cm apart/);
        if (m) return { v: Number(m[2]) * num(m[1]) / 100000, kind: 'num' };
        m = c.match(/drawn to a scale of \$1 : (\d+)\$\. A wall measures \$(\d+)\$ cm/);
        if (m) return { v: Number(m[2]) * Number(m[1]) / 100, kind: 'num' };
        m = c.match(/drawn to \$1 : 25\\,000\$, a track measures \$(\d+)\$ cm/);
        if (m) return { v: Number(m[1]) * 25000 / 100000, kind: 'num' };
        m = c.match(/Two towns are \$(\d+)\$ cm apart on a map drawn to \$1 : ([\d\\,]+)\$\. Find the real distance in metres/);
        if (m) return { v: Number(m[1]) * num(m[2]) / 100, kind: 'num' };
        m = c.match(/(?:On a map drawn to|Using the scale) \$1 : ([\d\\,]+)\$, (?:how many centimetres show|find how many centimetres on a map show) \$(\d+)\$ km/);
        if (m) return { v: Number(m[2]) * 100000 / num(m[1]), kind: 'num' };
        m = c.match(/A scale of \$(\d+)\$ cm to \$(\d+)\$ km is written/);
        if (m) return { v: `1 : ${(Number(m[2]) * 100000) / Number(m[1])}`, kind: 'str' };
        return null;
    },
    'unit-rate': (c) => {
        let m = c.match(/uses fuel at \$(\d+)\$ km\/L\. How far can it travel on \$(\d+)\$ L/);
        if (m) return { v: Number(m[1]) * Number(m[2]), kind: 'num' };
        m = c.match(/travels \$(\d+)\$ km per litre\. How much fuel is needed for \$(\d+)\$ km/);
        if (m) return { v: Number(m[2]) / Number(m[1]), kind: 'num' };
        m = c.match(/Grass costs \$\\\$([\d.]+)\$ per m\$\^2\$\. Find the cost to cover \$(\d+)\$/);
        if (m) return { v: Math.round(Number(m[1]) * Number(m[2]) * 100) / 100, kind: 'num' };
        m = c.match(/is paid \$\\\$([\d.]+)\$ for \$(\d+)\$ hours\. .* is paid \$\\\$([\d.]+)\$ for \$(\d+)\$ hours/);
        if (m) return { v: Math.round(Math.abs(Number(m[1]) / Number(m[2]) - Number(m[3]) / Number(m[4])) * 100) / 100, kind: 'num' };
        m = c.match(/can finish a job in \$(\d+)\$ days\. .* can finish it in \$(\d+)\$ days/);
        if (m) return { v: Math.round((Number(m[1]) * Number(m[2]) / (Number(m[1]) + Number(m[2]))) * 10) / 10, kind: 'num' };
        return null;
    },
    'speed': (c) => {
        const m = c.match(/walks \$(\d+)\$ m in \$(\d+)\$ minutes/);
        return m ? { v: Math.round((Number(m[1]) / 1000) / (Number(m[2]) / 60) * 100) / 100, kind: 'num' } : null;
    },
    'equivalent': (c) => {
        const m = c.match(/ratio of \w+ to \w+ is \$(\d+) : (\d+)\$\. There are \$(\d+)\$ \w+\./);
        return m ? { v: (Number(m[1]) * Number(m[3])) / Number(m[2]), kind: 'num' } : null;
    },
    'simplify': (c) => {
        let m = c.match(/\$(\d+)\$ chocolates\. \$(\d+)\$ have soft/);
        if (m) {
            const T = Number(m[1]), s = Number(m[2]), h = T - s;
            const g = gcdN(s, h);
            return { v: `${s / g} : ${h / g}`, kind: 'str' };
        }
        m = c.match(/Simplify \$([\d.]+) : ([\d.]+)\$\./);
        if (m) {
            const x = Math.round(Number(m[1]) * 100), y = Math.round(Number(m[2]) * 100);
            const g = gcdN(x, y);
            return { v: `${x / g} : ${y / g}`, kind: 'str' };
        }
        return null;
    },
    'area-units': (c) => {
        let m = c.match(/Convert \$(\d+)\$ m² to cm²/) || c.match(/How many cm² are in \$(\d+)\$ m²/);
        if (m) return { v: Number(m[1]) * 10000, kind: 'num' };
        m = c.match(/Convert \$(\d+)\$ cm² to mm²/) || c.match(/Express \$(\d+)\$ cm² in mm²/) || c.match(/How many mm² are in \$(\d+)\$ cm²/);
        if (m) return { v: Number(m[1]) * 100, kind: 'num' };
        m = c.match(/Convert \$([\d.]+)\$ ha to m²/) || c.match(/How many m² are in \$([\d.]+)\$ ha\?/) || c.match(/Express \$([\d.]+)\$ ha in m²/);
        if (m) return { v: Math.round(Number(m[1]) * 10000 * 100) / 100, kind: 'num' };
        m = c.match(/Convert \$([\d\\,]+)\\text\{ m\}\^2\$ to hectares/) || c.match(/How many hectares are in \$([\d\\,]+)\$ m²/);
        if (m) return { v: num(m[1]) / 10000, kind: 'num' };
        m = c.match(/Convert \$(\d+)\$ km² to m²/);
        if (m) return { v: Number(m[1]) * 1000000, kind: 'num' };
        m = c.match(/Convert \$([\d.]+)\$ km² to hectares/);
        if (m) return { v: Math.round(Number(m[1]) * 100 * 100) / 100, kind: 'num' };
        m = c.match(/Convert \$([\d\\,]+)\\text\{ m\}\^2\$ to km/) || c.match(/Express \$([\d\\,]+)\$ m² in km²/);
        if (m) return { v: Math.round(num(m[1]) / 1e6 * 100) / 100, kind: 'num' };
        m = c.match(/Convert \$([\d\\,]+)\$ cm² to m²/);
        if (m) return { v: Math.round(num(m[1]) / 10000 * 10000) / 10000, kind: 'num' };
        m = c.match(/paddock measures \$(\d+)\$ m by \$(\d+)\$ m/);
        if (m) return { v: Math.round(Number(m[1]) * Number(m[2]) / 10000 * 10000) / 10000, kind: 'num' };
        return null;
    },
    'area-perimeter': (c) => {
        let m = c.match(/One measures \$(\d+)\$ m by \$(\d+)\$ m and the other measures \$(\d+)\$ m by \$(\d+)\$ m/);
        if (m) return { v: Number(m[1]) * Number(m[2]) + Number(m[3]) * Number(m[4]), kind: 'num' };
        m = c.match(/base of \$(\d+)\$ m and a perpendicular height of \$([\d\\,]+)\$ cm/);
        if (m) return { v: (Number(m[1]) * num(m[2]) / 100) / 2, kind: 'num' };
        return null;
    },
    'classify-shapes': (c) => {
        let m = c.match(/sides? (?:of |lengths )?\$(\d+)\$ cm, \$(\d+)\$ cm and \$(\d+)\$ cm/);
        if (m) {
            const [x, y, z] = m.slice(1).map(Number);
            const v = x === y && y === z ? 'equilateral' : (x === y || y === z || x === z) ? 'isosceles' : 'scalene';
            return { v, kind: 'str' };
        }
        m = c.match(/angles? (?:of )?\$(\d+)\$°, \$(\d+)\$° and \$(\d+)\$°/);
        if (m) {
            const mx = Math.max(...m.slice(1).map(Number));
            return { v: mx > 90 ? 'obtuse' : mx === 90 ? 'right-angled' : 'acute', kind: 'str' };
        }
        m = c.match(/(?:interior angles of a triangle are|angles of a triangle measure|triangle has two angles of) \$(\d+)\$° and \$(\d+)\$°/);
        if (m) {
            const third = 180 - Number(m[1]) - Number(m[2]);
            return { v: third > 90 ? 'obtuse' : third === 90 ? 'right-angled' : 'acute', kind: 'str' };
        }
        if (/exactly four equal sides and four right angles/.test(c)) return { v: 'square', kind: 'str' };
        if (/all four sides equal and all four angles equal/.test(c)) return { v: 'square', kind: 'str' };
        if (/four equal sides, but (?:not four right angles|no right angles)/.test(c)) return { v: 'rhombus', kind: 'str' };
        if (/four right angles, but (?:not four equal sides|its sides are not all equal)/.test(c)) return { v: 'rectangle', kind: 'str' };
        if (/two pairs of parallel sides, but no right angles/.test(c)) return { v: 'parallelogram', kind: 'str' };
        if (/exactly one pair of parallel sides/.test(c)) return { v: 'trapezium', kind: 'str' };
        if (/two pairs of equal adjacent sides/.test(c)) return { v: 'kite', kind: 'str' };
        return null;
    },
    'angles': (c) => {
        let m = c.match(/complement of \$(\d+)\$°/); if (m) return { v: 90 - Number(m[1]), kind: 'num' };
        m = c.match(/supplement of \$(\d+)\$°/); if (m) return { v: 180 - Number(m[1]), kind: 'num' };
        m = c.match(/measures \$(\d+)\$°\. Name the type/);
        if (m) {
            const v = Number(m[1]);
            const word = v < 90 ? 'acute' : v === 90 ? 'right' : v < 180 ? 'obtuse' : v === 180 ? 'straight' : v < 360 ? 'reflex' : 'revolution';
            return { v: word, kind: 'str' };
        }
        m = c.match(/at a point are \$(\d+)\$°, \$(\d+)\$° and/);
        if (m) return { v: 360 - Number(m[1]) - Number(m[2]), kind: 'num' };
        return null;
    },
    'perimeter': (c) => {
        let m = c.match(/side lengths (.*)\. Find its perimeter/);
        if (m) return { v: [...m[1].matchAll(/\$(\d+)\$ cm/g)].map(x => Number(x[1])).reduce((a, b) => a + b, 0), kind: 'num' };
        m = c.match(/quadrilateral.*perimeter is \$(\d+)\$ cm/);
        if (m) return { v: (Number(m[1]) - 10) / 4, kind: 'num' };
        if (/isosceles/.test(c)) {
            const [P, b] = [c.match(/perimeter[^$]*\$(\d+)\$ cm/)[1], c.match(/base[^$]*\$(\d+)\$ cm/)[1]].map(Number);
            return { v: (P - b) / 2, kind: 'num' };
        }
        m = c.match(/\$(\d+)\$ cm (?:more than|longer than).*perimeter is \$(\d+)\$ cm/);
        if (m) { const w = (Number(m[2]) - 2 * Number(m[1])) / 4; return { v: `${w + Number(m[1])} cm and ${w} cm`, kind: 'str' }; }
        return null;
    },
    'hypotenuse': (c) => {
        let m = c.match(/A ship sails \$(\d+)\$ km south and then \$(\d+)\$ km east/);
        if (m) return { v: Math.round(Math.sqrt(Number(m[1]) ** 2 + Number(m[2]) ** 2) * 10) / 10, kind: 'num' };
        m = c.match(/shorter sides of a right-angled triangle are \$(\d+)\$ cm and \$(\d+)\$ cm/);
        if (m) return { v: Math.sqrt(Number(m[1]) ** 2 + Number(m[2]) ** 2), kind: 'num' };
        return null;
    },
};

function gcdN(a, b) { return b === 0 ? a : gcdN(b, a % b); }

function checkAnswer(topic, key, q, label) {
    const exp = EXPECT[key](q.clue);
    if (!exp) return false;
    if (exp.kind === 'num') {
        assert.ok(close(Number(q.answer), exp.v, 0.011),
            `${label}: answer ${q.answer} ≠ expected ${exp.v} for "${q.clue}"`);
    } else {
        assert.equal(q.answer, exp.v, `${label}: "${q.clue}"`);
    }
    return true;
}

// The four options share one line: "(A) x (B) y (C) z (D) w".
function checkMC(q, label) {
    const body = q.clue.split('\n').slice(1).join(' ');
    const opts = [...body.matchAll(/\(([A-D])\) (.*?)(?= \([A-D]\) |$)/g)].map(m => ({ letter: m[1], text: m[2] }));
    assert.equal(opts.length, 4, `${label}: MC needs four options`);
    assert.deepEqual(opts.map(o => o.letter), ['A', 'B', 'C', 'D'], `${label}: option letters`);
    assert.equal(new Set(opts.map(o => o.text)).size, 4, `${label}: MC options not distinct`);
    const chosen = opts.find(o => o.letter === q.answer);
    assert.ok(chosen, `${label}: MC answer letter ${q.answer}`);
    assert.equal(q.answerDisplay, `(${q.answer}) ${chosen.text}`, `${label}: answerDisplay matches the letter`);
    return chosen.text;
}

// ── Exclusive keys: generated through the public generator ───────────────────
const EXCLUSIVE = [
    ['Ratios & Rates', 'map-scale'],
    ['Area', 'area-units'],
    ['Properties of Geometrical Figures', 'classify-shapes'],
];

for (const [topic, key] of EXCLUSIVE) {
    test(`exam ${topic} / ${key}: every difficulty generates and answers recompute`, () => {
        for (const difficulty of DIFFS) {
            let total = 0;
            for (let seed = 1; seed <= 15; seed++) {
                const qs = generateMathsQuestions({ subTopic: topic, subOpsFilter: { [topic]: [key] }, difficulty, count: 10, seed });
                assert.ok(qs.length > 0, `${difficulty}/seed${seed}: no questions`);
                for (const q of qs) {
                    total++;
                    assert.ok(q.clue && q.answer && String(q.answerDisplay || q.answer).length <= 60, `${difficulty}/seed${seed}: structure`);
                    if (key === 'classify-shapes' && difficulty === 'Hard') {
                        const word = checkMC(q, `${difficulty}/seed${seed}`);
                        const eq = q.clue.match(/\$\((\d*)x \+ (\d+)\)\$°, \$\((\d*)x \+ (\d+)\)\$° and \$(\d+)\$°/);
                        if (eq) {
                            // the option chosen for x must make the three angles add to 180 ("x" alone means 1x)
                            const x = Number(word.match(/\d+/)[0]);
                            const coef = (t) => (t === '' ? 1 : Number(t));
                            const [a1, k1, a2, k2, c3] = [coef(eq[1]), Number(eq[2]), coef(eq[3]), Number(eq[4]), Number(eq[5])];
                            assert.equal(a1 * x + k1 + a2 * x + k2 + c3, 180, `${difficulty}/seed${seed}: x=${x} does not solve the angle sum`);
                        } else if (/set of angles/.test(q.clue)) {
                            const sum = word.match(/\d+/g).map(Number).reduce((a, b) => a + b, 0);
                            assert.equal(sum, 180, `${difficulty}/seed${seed}: correct option sums to ${sum}`);
                        } else {
                            const ALWAYS_TRUE = ['Every square is a rhombus.', 'Every square is a rectangle.', 'Every rectangle is a parallelogram.',
                                'Every rhombus is a parallelogram.', 'An equilateral triangle is also isosceles.'];
                            assert.ok(ALWAYS_TRUE.includes(word), `${difficulty}/seed${seed}: always-true option "${word}"`);
                        }
                        continue;
                    }
                    checkAnswer(topic, key, q, `${difficulty}/seed${seed}`);
                }
            }
            assert.ok(total >= 30, `${topic}/${key}/${difficulty}: only ${total} questions`);
        }
    });
}

// ── Extra variants: call the fn directly over many seeds ────────────────────
const EXTRAS = [
    ['Ratios & Rates', 'unit-rate'],
    ['Ratios & Rates', 'speed'],
    ['Ratios & Rates', 'equivalent'],
    ['Ratios & Rates', 'simplify'],
    ['Area', 'area-perimeter'],
    ['Geometry', 'angles'],
    ['Properties of Geometrical Figures', 'angles'],
    ['Length', 'perimeter'],
    ["Pythagoras' Theorem", 'hypotenuse'],
];

for (const [topic, key] of EXTRAS) {
    test(`exam extra ${topic} / ${key}: answers recompute over 50 seeds per difficulty`, () => {
        const entry = EXAM_OPS[topic][key];
        assert.ok(entry && entry.exclusive === false, `${topic}/${key} registered as extra`);
        let checked = 0;
        for (const difficulty of DIFFS) {
            for (let seed = 1; seed <= 50; seed++) {
                const q = entry.fn(mulberry32(seed), difficulty, {});
                if (!q) continue;
                assert.ok(q.clue && q.answer, `${difficulty}/seed${seed}: empty clue or answer`);
                if (checkAnswer(topic, key, q, `${difficulty}/seed${seed}`)) checked++;
            }
        }
        assert.ok(checked >= 10, `${topic}/${key}: only ${checked} answers recomputed`);
    });
}

test('exam extra Pythagoras hypotenuse: diagram sides satisfy a²+b²=c²', () => {
    for (const difficulty of ['Medium', 'Hard']) {
        for (let seed = 1; seed <= 50; seed++) {
            const q = EXAM_OPS["Pythagoras' Theorem"].hypotenuse.fn(mulberry32(seed), difficulty, {});
            if (!q || !q.diagram) continue; // surd-bounds items have no diagram
            const { a, b, c } = q.diagram;
            assert.ok(Math.abs(a * a + b * b - c * c) < 1e-6, `${difficulty}/seed${seed}: a²+b²≠c²`);
        }
    }
});

test('exam Ratios & Rates map-scale: Hard answers recompute from the clue (ratio, metres, centimetres)', () => {
    const wordings = new Set();
    for (let seed = 1; seed <= 50; seed++) {
        const q = EXAM_OPS['Ratios & Rates']['map-scale'].fn(mulberry32(seed), 'Hard', {});
        const exp = EXPECT['map-scale'](q.clue);
        assert.ok(exp, `seed${seed}: unparsed clue: ${q.clue}`);
        if (exp.kind === 'str') assert.equal(q.answer, exp.v, `seed${seed}: ${q.clue}`);
        else assert.ok(close(Number(q.answer), exp.v), `seed${seed}: ${q.answer} vs ${exp.v} | ${q.clue}`);
        wordings.add(q.clue.replace(/\$[^$]*\$/g, '#'));
    }
    assert.ok(wordings.size >= 4, `only ${wordings.size} Hard map-scale wordings produced`);
});

test('exam unit-rate pay comparison: difference of hourly rates is recomputed', () => {
    let found = 0;
    for (const difficulty of ['Medium']) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = generateMathsQuestions({ subTopic: 'Ratios & Rates', subOpsFilter: { 'Ratios & Rates': ['unit-rate'] }, difficulty, count: 10, seed });
            for (const q of qs) {
                if (!/higher-paid/.test(q.clue)) continue;
                const exp = EXPECT['unit-rate'](q.clue);
                assert.ok(exp, `unparsed pay clue "${q.clue}"`);
                assert.ok(close(Number(q.answer), exp.v), `pay: ${q.answer} ≠ ${exp.v} for "${q.clue}"`);
                found++;
            }
        }
    }
    assert.ok(found > 5, `only ${found} pay-rate questions`);
});
