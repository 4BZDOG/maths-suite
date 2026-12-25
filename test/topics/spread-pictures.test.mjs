// =============================================================
// test/topics/spread-pictures.test.mjs — generators/exam/spreadPictures.js
// Reads the data off each drawing and works every quartile, summary, share and standard deviation out again.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { EXAM_OPS } from '../../generators/exam/spreadPictures.js';
import { renderDiagramSVG } from '../../renderers/diagramSVG.js';

const LEVELS = ['Easy', 'Medium', 'Hard'];
const cue = (s) => s.replace(/\{\{\w+:([^}]*)\}\}/g, '$1');
const sum = (v) => v.reduce((t, x) => t + x, 0);
const mean = (v) => sum(v) / v.length;
const sort = (v) => [...v].sort((a, b) => a - b);
const median = (v) => { const s = sort(v), h = Math.floor(s.length / 2); return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
/** Minimum, Q1, median, Q3 and maximum; the middle value of an odd number of values is in neither half. */
const five = (v) => { const s = sort(v), h = Math.floor(s.length / 2); return [s[0], median(s.slice(0, h)), median(s), median(s.slice(s.length - h)), s[s.length - 1]]; };
const iqr = (v) => five(v)[3] - five(v)[1];
const sd = (v) => Math.sqrt(sum(v.map(x => (x - mean(v)) ** 2)) / v.length);
const two = (x) => (Math.round((x + 1e-9) * 100) / 100).toFixed(2);
const close = (a, b) => Math.abs(a - b) < 1e-6;
const spread = (pairs) => pairs.flatMap(([x, f]) => Array(f).fill(x));
/** The numbers in the maths of a clue, with or without a dollar sign in front. */
const inClue = (c) => [...c.matchAll(/\$(?:\\\$)?(-?[\d.]+)\$/g)].map(m => Number(m[1]));

/** What a drawing shows: `v` the data, `f` a five-number summary, or `sets` of data by name. */
function read(g) {
    if (g.type === 'dot-plot') return { v: spread(Object.entries(g.counts).map(([x, n]) => [Number(x), n])) };
    if (g.type === 'stem-leaf') return { v: g.rows.flatMap(r => r.leaves.map(l => 10 * r.stem + l)) };
    if (g.type === 'data-graph') return { v: g.points.map(p => p.v) };
    if (g.type === 'box-plot') return { f: [g.min, g.q1, g.med, g.q3, g.max] };
    if (g.type === 'box-plots') return { sets: Object.fromEntries(g.plots.map(p => [p.label, [p.min, p.q1, p.med, p.q3, p.max]])) };
    if (g.type === 'table' && g.head?.[0] === 'Minimum') return { f: g.rows[0] };
    if (g.type === 'table' && g.head?.[0] === 'Student') return { v: g.rows[0].slice(1) };
    if (g.type === 'table' && g.head) return { v: spread(g.head.slice(1).map((x, i) => [x, g.rows[0][i + 1]])) };
    if (g.type === 'table') return { sets: Object.fromEntries(g.rows.map(([name, ...v]) => [name, v])) };
    throw new Error(`no reader for ${g.type}`);
}
/** How many quarters of the data lie in the part of a box plot that the clue names. */
function quarters(c, f, L) {
    const m = /(more than|less than|between) (.*?)(?: and (.*?))?[?.]/.exec(c.slice(c.search(/percentage|probability|how many/))), [a, b] = inClue(m[0]);
    const i = f.indexOf(a), j = f.indexOf(b);
    assert.ok(i > 0 && i < 4, `${L}: ${a} is not on the box`);
    if (m[1] === 'between') { assert.ok(j > i && j < 4, L); return j - i; }
    return m[1] === 'more than' ? 4 - i : i;
}

/** Works the answer out again and returns the kind of question, or fails. */
function check(q, L) {
    const c = cue(q.clue), g = q.diagram, D = read(g), said = inClue(c);
    const eq = (want, kind) => { const got = q.answer.split(', ').map(Number); assert.ok(got.length === [want].flat().length && got.every((x, i) => close(x, [want].flat()[i])), `${L}: ${q.answer}, expected ${want}`); return kind; };
    const isSd = (want, kind) => { assert.equal(q.answer, two(want), L); assert.match(c, /to 2 d\.p\./, L); return kind; };
    if (D.v) {
        assert.ok(D.v.every(Number.isInteger), `${L}: every value can be read exactly`);
        const n = /shows (?:the .*? of |the .*? in |the .*? by )?\$(\d+)\$/.exec(c);
        if (n && !/out of/.test(c)) assert.equal(D.v.length, Number(n[1]), `${L}: the number of values`);
    }
    if (g.type === 'box-plot' || (D.f && D.f.every(x => typeof x === 'number'))) assert.ok(D.f.every((x, i) => i === 0 || x > D.f[i - 1]), `${L}: the summary is in order`);

    if (/standard deviation/.test(c)) {
        if (/without calculating/i.test(c)) {
            const [a, b] = Object.entries(D.sets);
            assert.ok(mean(a[1]) === said[said.length - 1] && mean(b[1]) === mean(a[1]), `${L}: the means`);
            assert.equal(q.answer, sd(a[1]) > sd(b[1]) ? a[0] : b[0], L);
            return 'which is more spread';
        }
        if (/more consistent/.test(c)) {
            const [a, b] = Object.entries(D.sets), s = [sd(a[1]), sd(b[1])];
            assert.equal(q.answer, `${s[0] < s[1] ? a[0] : b[0]}, ${two(s[0])}, ${two(s[1])}`, L);
            return 'more consistent';
        }
        if (/within one/.test(c)) {
            const m = mean(D.v), s = sd(D.v), k = D.v.filter(x => Math.abs(x - m) < s).length;
            // rounding the mean or the standard deviation must not change the count
            assert.equal(D.v.filter(x => Math.abs(x - m) < s - 0.02).length, D.v.filter(x => Math.abs(x - m) < s + 0.02).length, L);
            return /percentage/.test(c) ? eq(100 * k / D.v.length, 'near the mean, percentage') : eq(k, 'near the mean');
        }
        if (/changed to a percentage/.test(c)) return isSd(sd(D.v.map(x => 100 * x / said[0])), 'marks as percentages');
        if (/fall if the largest value is removed/.test(c)) return isSd(sd(D.v) - sd(sort(D.v).slice(0, -1)), 'largest removed, SD');
        return isSd(sd(D.v), `SD, ${g.type}`);
    }
    if (/five-number summary/.test(c)) return eq(D.f ?? five(D.v), `summary, ${g.type}`);
    if (/one mistake/.test(c)) {
        const v = /\$(\d+(?:, \d+)+)\$/.exec(c)[1].split(', ').map(Number), f = five(v), bad = D.f.flatMap((x, i) => (x === f[i] ? [] : [i]));
        assert.equal(bad.length, 1, `${L}: one part of the plot is wrong`);
        assert.equal(q.answer, `${['', 'Q1', 'median', 'Q3'][bad[0]]}, ${f[bad[0]]}`, L);
        return 'mistake';
    }
    if (/does not show are/.test(c)) {
        const all = [...D.f, said[1], said[2]];
        assert.deepEqual(five(all), D.f, `${L}: the two values fit the plot`);
        return eq(mean(all), 'mean of seven');
    }
    if (/Find \$x\$/.test(c)) {
        const [x, md] = q.answer.split(', ').map(Number), at = (s) => (typeof s === 'number' ? s : (([, k, b]) => Number(k || 1) * x + Number(b || 0))(/^(\d*)x(?: \+ (\d+))?$/.exec(s))), f = D.f.map(at);
        assert.ok(f.every((v, i) => i === 0 || v > f[i - 1]), `${L}: ${f}`);
        assert.ok(f[3] - f[1] === said[0] && f[2] === md, `${L}: ${q.answer}`);
        return 'summary in x';
    }
    if (/missing quartile/.test(c)) {
        const gap = said[said.length - 1];
        return eq(typeof D.f[1] === 'number' ? D.f[1] + gap : D.f[3] - gap, 'quartile missing');
    }
    if (/How much greater is the interquartile range/.test(c)) {
        const [, a, b] = /range of (.*?) than that of (.*?)\?/.exec(c), w = (n) => D.sets[n][3] - D.sets[n][1];
        assert.ok(w(a) > w(b), L);
        return eq(w(a) - w(b), 'two boxes');
    }
    if (/is a mistake and is removed/.test(c)) return eq(iqr(sort(D.v).slice(0, -1)), 'largest removed, IQR');
    if (/interquartile range/.test(c)) return eq(D.f ? D.f[3] - D.f[1] : iqr(D.v), `IQR, ${g.type}`);
    if (/(greater|less) than the (upper|lower) quartile/.test(c)) {
        const f = five(D.v);
        return eq(100 * D.v.filter(x => (/greater/.test(c) ? x > f[3] : x < f[1])).length / D.v.length, 'share beyond a quartile');
    }
    if (/is the largest value an outlier/.test(c)) {
        const f = five(D.v), fence = f[3] + 1.5 * (f[3] - f[1]);
        assert.equal(q.answer, f[4] > fence ? 'Yes' : 'No', L);
        assert.ok(q.answerDisplay.includes(`$${fence}$`), `${L}: the fence is ${fence}`);
        return `largest is an outlier: ${q.answer}`;
    }
    if (/above the upper fence/.test(c)) {
        const fence = D.f[3] + 1.5 * (D.f[3] - D.f[1]);
        assert.ok(D.f[4] <= fence, `${L}: the whisker ends inside the fence`);
        assert.deepEqual(g.outliers, [said[1]], L);
        return eq(said[1] - fence, 'above the fence');
    }
    if (/percentage of the values/.test(c)) return eq(25 * quarters(c, D.f, L), 'share, percentage');
    if (/probability/.test(c)) { const [a, b] = q.answer.split('/').map(Number); assert.ok(close(a / b, quarters(c, D.f, L) / 4), L); return 'share, probability'; }
    if (/About how many/.test(c.replace('about how', 'About how'))) return eq(said[0] * quarters(c, D.f, L) / 4, 'share, number');
    const i = ['smallest', 'lower quartile', 'median', 'upper quartile', 'greatest'].findIndex(w => c.includes(w));
    assert.ok(i >= 0, `${L}: unknown question`);
    return eq(D.f[i], i % 4 ? 'part of the box' : 'end of a whisker');
}

const KINDS = {
    'iqr Easy': ['IQR, box-plot', 'IQR, table', 'IQR, dot-plot'],
    'iqr Medium': ['IQR, dot-plot', 'IQR, stem-leaf', 'two boxes', 'quartile missing'],
    'iqr Hard': ['IQR, table', 'summary in x', 'largest removed, IQR', 'share beyond a quartile'],
    'five-number-summary Easy': ['summary, box-plot', 'summary, dot-plot', 'summary, stem-leaf'],
    'five-number-summary Medium': ['summary, dot-plot', 'summary, stem-leaf', 'summary, data-graph'],
    'five-number-summary Hard': ['summary, table', 'mistake', 'mean of seven'],
    'box-plot Easy': ['part of the box', 'end of a whisker'],
    'box-plot Medium': ['share, percentage', 'share, probability'],
    'box-plot Hard': ['share, number', 'largest is an outlier: Yes', 'largest is an outlier: No', 'above the fence'],
    'std-dev Easy': ['which is more spread', 'SD, dot-plot', 'SD, data-graph'],
    'std-dev Medium': ['SD, table', 'more consistent', 'SD, stem-leaf'],
    'std-dev Hard': ['near the mean', 'near the mean, percentage', 'marks as percentages', 'largest removed, SD'],
};
for (const [op, { fn }] of Object.entries(EXAM_OPS.Statistics)) for (const diff of LEVELS) {
    test(`${op} (${diff}): every answer follows from the drawing, and every kind keeps its share`, () => {
        const seen = {};
        let made = 0;
        for (let seed = 1; seed <= 500; seed++) {
            const q = fn(mulberry32(seed * 7919), diff, { stage: 'Stage 5' });
            if (!q) continue;
            const L = `${op}/${diff}/seed${seed}: ${cue(q.clue)}`, kind = check(q, L);
            seen[kind] = (seen[kind] || 0) + 1;
            made++;
            assert.equal(q.diagram.essential, true, `${L}: the data is on the drawing`);
            assert.ok(q.worked && q.exact && !/undefined|NaN/.test(q.clue + q.worked + q.answerDisplay), L);
            assert.ok(renderDiagramSVG(q.diagram).includes('<svg'), L);
        }
        assert.ok(made > 450, `only ${made} questions of 500`);
        assert.deepEqual(Object.keys(seen).sort(), [...KINDS[`${op} ${diff}`]].sort());
        for (const [k, n] of Object.entries(seen)) assert.ok(n >= 40, `only ${n} of the kind "${k}"`);
    });
}
