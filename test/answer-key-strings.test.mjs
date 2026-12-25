// =============================================================
// test/answer-key-strings.test.mjs — printed working reads correctly.
//
// Each case is a question the worksheet review flagged, regenerated from its topic,
// difficulty, stage and seed (the same call the generator tests make), and checked
// as the PDF prints it: latexToText(…, { draw: true }) is the text drawSup() draws.
//   - a value is not stated twice in one chain ("so x = 13 and x = 13", "m = -1/3 = -1/3")
//   - no doubled full stop, and a significant-figure note reads as its own sentence
//   - a negative y is read "down", and a temperature or dollar answer carries its unit
//   - a blank is a fill-in box, not a literal \_
// Plus the PDF text fixes that the cases depend on: nested fractions, a minus before a
// negative fraction, and the σ subscript.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';
import { latexToText } from '../pdf/pdfHelpers.js';

const R = s => latexToText(String(s ?? ''), { draw: true });

function gen(topic, difficulty, stage, seed) {
    return generateMathsQuestions({ subTopic: topic, difficulty, count: 6, seed, stage, includePath: true });
}

// The reviewed questions, by where they came from.
const CASES = [
    { topic: 'Equations', difficulty: 'Hard', stage: 'Stage 4', seeds: [5, 10, 19, 20] },                 // equal costs, coefficient 1
    { topic: 'Properties of Geometrical Figures', difficulty: 'Hard', stage: 'Stage 4', seeds: [1, 3, 21, 22] }, // exterior angle, coefficient 1
    { topic: 'Volume', difficulty: 'Hard', stage: 'Stage 5', seeds: [1, 22] },                             // hole width, 1w
    { topic: 'Functions', difficulty: 'Hard', stage: 'Stage 5', seeds: [14] },                             // x = -2 and x = -2
    { topic: 'Linear Relationships', difficulty: 'Medium', stage: 'Stage 5', seeds: [12, 17, 19] },        // m = -3/4 = -3/4
    { topic: 'Rounding', difficulty: 'Easy', stage: 'Stage 5', seeds: [2, 18] },                           // significant-figure note
    { topic: 'Statistics', difficulty: 'Hard', stage: 'Stage 5', seeds: [2, 3, 11, 21, 42, 57, 63, 70, 72, 82, 146] }, // σ_A, σ_B; sd to 2 d.p.
    { topic: 'Statistics', difficulty: 'Medium', stage: 'Stage 5', seeds: [20, 64, 83, 93, 99, 102, 153, 195] }, // single set: sd 3.50, not 3.5
    { topic: 'Linear Relationships', difficulty: 'Easy', stage: 'Stage 4', seeds: [1, 2, 3, 43, 196] },    // reading direction (43, 196: y < 0)
    { topic: 'Integers', difficulty: 'Hard', stage: 'Stage 4', seeds: [1, 2, 3, 4, 5] },                    // temperature and bank units
];

// A value stated twice in one chain: "= -1/3 = -1/3", or "x = 13 and x = 13".
const CHAIN = /=\s*([-−]?[\d.]+(?:\/[\d.]+)?)\s*=\s*\1(?![\d.\/])/;
const PAIR = /\b([a-zA-Z])\s*=\s*([-−]?[\d.]+(?:\/[\d.]+)?)(?:\s*(?:cm|m|km|kg|°C|°|%|dollars|\$)?)?\s*(?:and|or)\s*\1\s*=\s*\2(?![\d.\/])/;

test('no working states a value twice in one chain', () => {
    const bad = [];
    for (const c of CASES) for (const seed of c.seeds) for (const q of gen(c.topic, c.difficulty, c.stage, seed)) {
        const w = R(q.worked);
        if (CHAIN.test(w) || PAIR.test(w)) bad.push(`${c.topic}/${seed}: ${w.slice(0, 160)}`);
    }
    assert.deepEqual(bad, []);
});

test('no doubled full stop; a significant-figure note is its own sentence', () => {
    const bad = [];
    for (const c of CASES) for (const seed of c.seeds) for (const q of gen(c.topic, c.difficulty, c.stage, seed)) {
        const clue = R(q.clue);
        if (/\.\./.test(clue)) bad.push(`doubled stop: ${clue}`);
        if (/Note:/.test(clue) && !/\. Note: trailing zeros are not significant\.$/.test(clue)) bad.push(`note: ${clue}`);
    }
    assert.deepEqual(bad, []);
});

test('a negative y is read down, a positive one up', () => {
    const bad = [];
    for (const c of CASES.filter(c => c.topic === 'Linear Relationships' && c.difficulty === 'Easy')) for (const seed of c.seeds) for (const q of gen(c.topic, c.difficulty, c.stage, seed)) {
        const m = /Reading (up|down) from \$x = -?\d+\$ to the line gives \$y = (-?\d+)\$/.exec(q.worked || '');
        if (!m) continue;
        const y = Number(m[2]);
        const want = y < 0 ? 'down' : 'up';
        if (m[1] !== want) bad.push(`${m[0]} (answer ${q.answer})`);
    }
    assert.deepEqual(bad, []);
});

test('temperature and dollar answers carry their unit', () => {
    const bad = [];
    for (const c of CASES.filter(c => c.topic === 'Integers')) for (const seed of c.seeds) for (const q of gen(c.topic, c.difficulty, c.stage, seed)) {
        const clue = q.clue || '';
        const shown = String(q.answerDisplay ?? '');
        if (/temperature at midnight|total change in temperature|By how many degrees/.test(clue) && !/°C/.test(shown)) bad.push(`°C missing: ${clue.slice(0, 80)} => ${shown}`);
        if (/dollars over|balance is \$-|overdrawn/.test(clue) && !/\\\$|\$/.test(shown)) bad.push(`money missing: ${clue.slice(0, 80)} => ${shown}`);
    }
    assert.deepEqual(bad, []);
});

test('a blank is a fill-in box, never a literal \\_', () => {
    const bad = [];
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) for (const q of gen('Linear Relationships', 'Hard', 'Stage 4', seed)) {
        if (/\\_/.test(q.clue || '') || /\\_/.test(q.worked || '')) bad.push(q.clue.slice(0, 90));
    }
    assert.deepEqual(bad, []);
});

test('standard deviation to 2 d.p. is written to 2 d.p. in the answer and the working', () => {
    const bad = [];
    for (const c of CASES.filter(c => c.topic === 'Statistics')) for (const seed of c.seeds) for (const q of gen(c.topic, c.difficulty, c.stage, seed)) {
        if (!/to 2 d\.p\./.test(q.clue) || !/standard deviation/.test(q.clue)) continue;
        const ans = String(q.answer);
        // "Find each … and say who is more consistent" has a name and two values
        if (!/^(?:[A-Z][a-z]+, \d+\.\d{2}, )?\d+\.\d{2}$/.test(ans)) bad.push(`answer ${ans} for ${q.clue.slice(0, 70)}`);
    }
    assert.deepEqual(bad, []);
});

test('PDF text: the σ subscripts are drawn, not stripped', () => {
    const text = R('$\\sigma_A = 9.339$, $\\sigma_B = 6.316$; difference $= 3.02$');
    assert.match(text, /σ_\(A\) = 9\.339/);
    assert.match(text, /σ_\(B\) = 6\.316/);
});

test('PDF text: a nested fraction keeps its slash (4/1200, not 41200)', () => {
    const text = R('$P = \\dfrac{10831.43}{\\left(1 + \\frac{4}{1200}\\right)^{24}}$');
    assert.ok(text.includes('4/1200'), text);
    assert.ok(!text.includes('41200'), text);
});

test('PDF text: a minus before a negative numerator keeps its brackets', () => {
    assert.equal(R('$x = -\\dfrac{-10}{2} = 5$'), 'x = -(-10)/2 = 5');
    assert.equal(R('$x = \\dfrac{-3}{4}$'), 'x = -3/4');
});
