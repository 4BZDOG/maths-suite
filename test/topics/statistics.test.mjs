// =============================================================
// test/topics/statistics.test.mjs — Statistics verifiers.
//
// Re-derive mean/median/mode/range from the dataset embedded in the clue
// and confirm the answer matches. For "missing value given mean" we
// reconstruct: missing = mean × n − sum(known).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5, DIFFS, approxEqual, parseDataList } from '../_helpers.mjs';

function mean(arr) { return arr.reduce((a, b) => a + b, 0) / arr.length; }
function median(arr) {
    const s = [...arr].sort((a, b) => a - b);
    const n = s.length, mid = Math.floor(n / 2);
    return n % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
function mode(arr) {
    const counts = new Map();
    for (const v of arr) counts.set(v, (counts.get(v) || 0) + 1);
    let best = -1, bestVal = null;
    for (const [v, c] of counts) if (c > best) { best = c; bestVal = v; }
    return bestVal;
}
function range(arr) { return Math.max(...arr) - Math.min(...arr); }
function quartiles(arr) {
    const s = [...arr].sort((a, b) => a - b);
    const n = s.length;
    const lower = s.slice(0, Math.floor(n / 2));
    const upper = s.slice(Math.ceil(n / 2));
    return [median(lower), median(upper)];
}

test('Statistics: mean/median/mode/range answers match recomputed values', () => {
    let checked = 0;
    const seen = { modes: 0, gap: 0, more: 0 };
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = gen({ topic: 'Statistics', difficulty: diff, count: 8, seed });
            for (const q of qs) {
                // Data in a graph or a table has its own test: test/topics/average-pictures.test.mjs.
                if (q.diagram) continue;
                const data = parseDataList(q.clue);
                if (!data) continue;
                const label = `${diff}/seed${seed}: ${q.clue}`, total = data.reduce((a, b) => a + b, 0);
                // two modes: every value that appears most often, smallest first
                if (/two modes/.test(q.clue)) {
                    const count = (v) => data.filter(x => x === v).length, most = Math.max(...data.map(count));
                    assert.equal(q.answer, [...new Set(data)].filter(v => count(v) === most).sort((a, b) => a - b).join(', '), label);
                    seen.modes++;
                    continue;
                }
                // Hard: the mean against the median
                if (/\bmean\b/.test(q.clue) && /\bmedian\b/.test(q.clue)) {
                    const gap = mean(data) - median(data), which = /Which is greater/.test(q.clue);
                    const [, word, n] = which ? /^(mean|median), ([\d.]+)$/.exec(q.answer) : [, null, q.answer];
                    assert.ok(approxEqual(Number(n), Math.abs(gap)), `${label} → ${q.answer}`);
                    if (which) assert.equal(word, gap > 0 ? 'mean' : 'median', label);
                    seen.gap++;
                    continue;
                }
                // Hard: one more value changes the mean
                if (/One more value/.test(q.clue)) {
                    const after = q.clue.match(/becomes \$(\d+)\$/), extra = q.clue.match(/One more value, \$(\d+)\$/);
                    const expected = after ? Number(after[1]) * (data.length + 1) - total : (total + Number(extra[1])) / (data.length + 1) - mean(data);
                    assert.ok(approxEqual(Number(q.answer), expected), `${label} → ${q.answer}, expected ${expected}`);
                    seen.more++;
                    continue;
                }
                // Hard two-step item: "mode and range" has two answers, "m, r".
                if (/\bmode\b/i.test(q.clue) && /\brange\b/i.test(q.clue)) {
                    const [am, ar] = String(q.answer).split(',').map(Number);
                    assert.ok(approxEqual(am, mode(data)) && approxEqual(ar, range(data)),
                        `${diff}/seed${seed}: ${q.clue.slice(0, 70)}… → answer ${q.answer}, recomputed ${mode(data)}, ${range(data)}`);
                    checked++;
                    continue;
                }
                let expected = null;
                if (/interquartile|\bIQR\b/i.test(q.clue)) {
                    const [q1, q3] = quartiles(data);
                    expected = q3 - q1;
                }
                else if (/\bmean\b|\\overline\{x\}/i.test(q.clue) && !/missing/i.test(q.clue)) {
                    expected = mean(data);
                }
                else if (/\bmedian\b/i.test(q.clue)) expected = median(data);
                else if (/\bmode\b/i.test(q.clue)) expected = mode(data);
                else if (/\brange\b/i.test(q.clue)) expected = range(data);
                if (expected === null) continue;
                assert.ok(approxEqual(Number(q.answer), expected),
                    `${diff}/seed${seed}: ${q.clue.slice(0, 70)}… → answer ${q.answer}, recomputed ${expected}`);
                checked++;
            }
        }
    }
    assert.ok(checked > 80, `only ${checked} stat questions verified`);
    for (const [k, n] of Object.entries(seen)) assert.ok(n > 10, `only ${n} of the kind "${k}"`);
});

test('Statistics "missing value given mean": missing = mean·n − sum(known)', () => {
    let checked = 0;
    for (const diff of ['Medium', 'Hard']) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = gen({ topic: 'Statistics', difficulty: diff, count: 8, seed });
            for (const q of qs) {
                if (!/missing/i.test(q.clue)) continue;
                // List with "?" — find the inline span containing both digits and '?'.
                const span = [...q.clue.matchAll(/\$([^$]+)\$/g)]
                    .map(m => m[1])
                    .find(s => /\?/.test(s) && /,/.test(s));
                if (!span) continue;
                const items = span.split(',').map(t => t.trim());
                const known = items.filter(t => t !== '?').map(Number);
                if (known.length === 0 || known.some(n => !Number.isFinite(n))) continue;
                const n = items.length;
                // Find the stated mean: "mean of ... is $N$" or "mean ... $N$:"
                const mm = q.clue.match(/mean[^$]*\$([\d.]+)\$/i);
                if (!mm) continue;
                const meanV = Number(mm[1]);
                const expected = meanV * n - known.reduce((a, b) => a + b, 0);
                assert.ok(approxEqual(Number(q.answer), expected),
                    `${diff}/seed${seed}: missing-value answer ${q.answer} ≠ recomputed ${expected} | "${q.clue.slice(0, 80)}…"`);
                checked++;
            }
        }
    }
    assert.ok(checked > 10, `only ${checked} missing-value questions exercised`);
});

test('Statistics: x in a list is found from the mean, the range or both ends of the range', () => {
    const seen = { mean: 0, end: 0, both: 0 };
    for (let seed = 1; seed <= 250; seed++) {
        for (const q of gen({ topic: 'Statistics', difficulty: 'Hard', count: 8, seed, subOpsFilter: { Statistics: ['mean-median', 'mode-range'] } })) {
            const list = [...q.clue.matchAll(/\$([^$]*,[^$]*)\$/g)].map(m => m[1]).find(s => /x/.test(s));
            if (!list || q.diagram) continue;
            const at = (x) => list.split(',').map(t => { const m = t.trim().match(/^x(?: \+ (\d+))?$/); return m ? x + Number(m[1] ?? 0) : Number(t); });
            const given = Number(q.clue.match(/(?:mean|data range)[^$]*(?:\$[^$]*,[^$]*\$ is )?(?:of )?\$([\d.]+)\$/)[1]), xs = q.answer.split(',').map(Number);
            for (const x of xs) assert.ok(approxEqual(/mean/.test(q.clue) ? mean(at(x)) : range(at(x)), given), `${q.clue} → ${q.answer}`);
            if (/mean/.test(q.clue)) seen.mean++;
            else if (/two possible|both possible/.test(q.clue)) { assert.equal(new Set(xs).size, 2, q.clue); seen.both++; }
            else { assert.equal(xs[0], (/largest/.test(q.clue) ? Math.max : Math.min)(...at(xs[0])), q.clue); seen.end++; }
        }
    }
    for (const [k, n] of Object.entries(seen)) assert.ok(n > 15, `only ${n} of the kind "${k}"`);
});

test('Statistics: an answer has a unit only when the question names what was measured', () => {
    // The old generator picked a context for every list, so "Find the mean of: 3, 5, 7" could be keyed as $5.
    const UNIT = [[/\(°C\)/, /°C$/], [/\(mm\)/, / mm$/], [/\(s\)/, / s$/], [/\(kg\)/, / kg$/], [/\(cm\)/, / cm$/], [/\(km\/h\)/, / km\/h$/], [/\(m\)/, / m$/], [/\(in dollars\)/, /^\$\\\$/]];
    const LIMITS = [[/ages/, 5, 90], [/shoe sizes/, 3, 13], [/speeds/, 20, 75], [/temperatures \(°C\) at noon/, 6, 42]];
    const seen = new Map();
    let bare = 0;
    for (const diff of DIFFS) for (let seed = 1; seed <= 150; seed++) {
        for (const q of gen({ topic: 'Statistics', difficulty: diff, count: 8, seed, subOpsFilter: { Statistics: ['mean-median', 'mode-range'] } })) {
            const data = q.diagram ? null : parseDataList(q.clue);
            if (!data || /mode.*range|new value|Which is greater|two modes/.test(q.clue)) continue;
            if (diff !== 'Hard') assert.ok(data.every(v => v > 0), q.clue);
            const found = UNIT.find(([name]) => name.test(q.clue));
            if (found) { assert.match(q.answerDisplay, found[1], q.clue); seen.set(found[0], (seen.get(found[0]) || 0) + 1); }
            else if (!/minutes|cents/.test(q.clue)) { assert.match(q.answerDisplay, /^\$-?[\d.]+\$$/, q.clue); bare++; }
            for (const [name, lo, hi] of LIMITS) if (name.test(q.clue)) assert.ok(data.every(v => v >= lo && v <= hi), q.clue);
        }
    }
    assert.ok(bare > 100, `only ${bare} bare lists`);
    assert.equal(seen.size, UNIT.length, 'every unit appears');
});

test('Statistics (Stage 5) bivariate: predictions match the line of best fit', () => {
    let checked = 0;
    for (const diff of ['Medium', 'Hard']) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = genStage5({ topic: 'Statistics', difficulty: diff, count: 6, seed,
                subOpsFilter: { Statistics: ['bivariate'] } });
            for (const q of qs) {
                const eq = q.clue.match(/y = (-?\d+)x(?: ([+-]) (\d+))?/);
                if (!eq) continue;
                const m = Number(eq[1]);
                const c = eq[2] ? (eq[2] === '+' ? Number(eq[3]) : -Number(eq[3])) : 0;
                const a = Number(q.answer);
                const L = `${diff}/seed${seed}: "${q.clue.slice(0, 80)}…" → ${q.answer}`;
                let mm;
                if (/y-intercept|when \$x = 0\$/.test(q.clue)) {
                    assert.ok(approxEqual(a, c), L); checked++; continue;
                }
                if (/change for each|gradient/.test(q.clue)) {
                    assert.ok(approxEqual(a, m), L); checked++; continue;
                }
                if ((mm = q.clue.match(/find \$x\$ when \$y = (-?\d+)\$|value of \$x\$ gives \$y = (-?\d+)\$/i))) {
                    const y = Number(mm[1] ?? mm[2]);
                    assert.ok(approxEqual(a, (y - c) / m), L); checked++; continue;
                }
                if ((mm = q.clue.match(/when \$x = (\d+)\$|for \$x = (\d+)\$/))) {
                    const x = Number(mm[1] ?? mm[2]);
                    assert.ok(approxEqual(a, m * x + c), L); checked++; continue;
                }
            }
        }
    }
    assert.ok(checked > 150, `only ${checked} bivariate questions verified`);
});

test('Statistics (Stage 5) five-number-summary: every statistic matches', () => {
    // An odd number of values leaves the middle one out of both halves.
    function five(data) {
        const s = [...data].sort((a, b) => a - b), n = s.length, mid = Math.floor(n / 2);
        const lower = s.slice(0, mid), upper = s.slice(-mid);
        const half = (arr) => arr.length % 2
            ? arr[(arr.length - 1) / 2]
            : (arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2;
        const q1 = half(lower), q3 = half(upper);
        return { min: s[0], max: s[n - 1], med: half(s),
            q1, q3, range: s[n - 1] - s[0], iqr: q3 - q1 };
    }
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = genStage5({ topic: 'Statistics', difficulty: diff, count: 6, seed,
                subOpsFilter: { Statistics: ['five-number-summary'] } });
            for (const q of qs) {
                const data = parseDataList(q.clue);
                if (!data || q.diagram) continue;   // drawings: spread-pictures.test.mjs
                const more = q.clue.match(/One more value, \$(\d+)\$/);
                const f = five(more ? [...data, Number(more[1])] : data), a = Number(q.answer), c = q.clue;
                // The full five-number summary asks for all five values, in order.
                if (/five-number summary/.test(c)) {
                    assert.equal(q.answer, [f.min, f.q1, f.med, f.q3, f.max].join(', '), `${diff}/seed${seed}: "${c.slice(0, 70)}…"`);
                    checked++;
                    continue;
                }
                let exp = null;
                if (/interquartile|IQR/.test(c)) exp = f.iqr;
                else if (/Q1|lower quartile/.test(c)) exp = f.q1;
                else if (/Q3|upper quartile/.test(c)) exp = f.q3;
                else if (/median/.test(c)) exp = f.med;
                else if (/minimum/.test(c)) exp = f.min;
                else if (/maximum/.test(c)) exp = f.max;
                else if (/range/.test(c)) exp = f.range;
                if (exp === null) continue;
                assert.ok(approxEqual(a, exp),
                    `${diff}/seed${seed}: "${c.slice(0, 70)}…" → ${a} (expected ${exp})`);
                checked++;
            }
        }
    }
    assert.ok(checked > 250, `only ${checked} five-number-summary questions verified`);
});

test('Statistics stem-and-leaf: median/range/mode match the plotted data', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = gen({ topic: 'Statistics', difficulty: diff, count: 8, seed,
                subOpsFilter: { Statistics: ['stem-leaf'] } });
            for (const q of qs) {
                const wm = q.clue.match(/Find the \*(median|data range|mode)\*/);
                if (!wm) continue;
                assert.equal(q.diagram?.type, 'stem-leaf', `${diff}/seed${seed}: stem-and-leaf plot missing`);
                assert.ok(q.diagram.essential, 'stem-and-leaf data must survive the "show diagrams" toggle');
                const data = [];
                for (const r of q.diagram.rows) for (const leaf of r.leaves) data.push(r.stem * 10 + leaf);
                data.sort((a, b) => a - b);
                let exp;
                // an even count of scores has a median that is the average of the two middle values
                if (wm[1] === 'median') exp = data.length % 2 ? data[(data.length - 1) / 2] : (data[data.length / 2 - 1] + data[data.length / 2]) / 2;
                else if (wm[1] === 'data range') exp = data[data.length - 1] - data[0];
                else {
                    const c = {};
                    for (const v of data) c[v] = (c[v] || 0) + 1;
                    const mx = Math.max(...Object.values(c));
                    exp = Number(Object.keys(c).find(k => c[k] === mx));
                }
                assert.equal(Number(q.answer), exp,
                    `${diff}/seed${seed}: ${wm[1]} → ${q.answer} (expected ${exp})`);
                checked++;
            }
        }
    }
    assert.ok(checked > 30, `only ${checked} stem-leaf questions verified`);
});

test('Statistics IQR: now also generates at Medium and matches Q3 − Q1', () => {
    let checked = 0;
    for (let seed = 1; seed <= 250; seed++) {
        const qs = gen({ topic: 'Statistics', difficulty: 'Medium', count: 8, seed,
            subOpsFilter: { Statistics: ['iqr'] } });
        for (const q of qs) {
            if (!/interquartile|\bIQR\b/i.test(q.clue)) continue;
            const data = parseDataList(q.clue);
            if (!data) continue;
            const [q1, q3] = quartiles(data);
            assert.ok(approxEqual(Number(q.answer), q3 - q1),
                `Medium/seed${seed}: IQR → ${q.answer} (expected ${q3 - q1})`);
            checked++;
        }
    }
    assert.ok(checked > 20, `only ${checked} Medium IQR questions verified`);
});
