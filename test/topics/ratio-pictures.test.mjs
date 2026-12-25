// =============================================================
// test/topics/ratio-pictures.test.mjs — ratios and rates read from a drawing (generators/exam/ratioPictures.js),
// bar models on sharing questions, and the everyday sizes and speeds of the rate questions. Answers are
// worked out again from the drawing and the wording.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS, checkStructure } from '../_helpers.mjs';
import { EXAM_OPS } from '../../generators/exam/ratioPictures.js';
import { mulberry32 } from '../../generators/genUtils.js';
import { buildPrims } from '../../renderers/diagramPrims.js';

const TOPIC = 'Ratios & Rates', OPS = EXAM_OPS[TOPIC];
const plain = (c) => c.replace(/\{\{\w+:([^}]*)\}\}/g, '$1').replace(/\\,/g, '').replace(/\$/g, '').replace(/\\/g, '$');
const collect = (op, difficulty, n = 400) => {
    const out = [];
    for (let s = 1; s <= n; s++) { const q = OPS[op].fn(mulberry32(s * 7919), difficulty, { stage: 'Stage 4' }); if (q) out.push({ ...q, c: plain(q.clue) }); }
    return out;
};
const gen4 = (op, difficulty, seeds = 60) => Array.from({ length: seeds }, (_, s) => gen({ topic: TOPIC, difficulty, count: 12, seed: s * 31 + 1, stage: 'Stage 4', subOpsFilter: { [TOPIC]: [op] } })).flat();
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lowest = (...list) => { const g = list.reduce(gcd); return list.map(v => v / g).join(' : '); };
const nums = (text) => [...text.matchAll(/\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
const parts = (c) => /(\d+(?: : \d+)+)/.exec(c)[1].split(' : ').map(Number);
const near = (a, b) => Math.abs(Number(a) - b) < 0.006;
// The sides of a drawn shape, from its corners.
const sides = (d) => d.pts.map((p, i) => { const q = d.pts[(i + 1) % d.pts.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
const area = (pts) => Math.abs(pts.reduce((t, [x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; return t + x * b - a * y; }, 0)) / 2;
const tried = (op, difficulty, answer) => {
    const list = collect(op, difficulty);
    assert.ok(list.length > 300, `${op}/${difficulty}: only ${list.length} questions`);
    for (const q of list) {
        const L = `${op}/${difficulty}: ${q.c} → ${q.answer}`, e = answer(q.c, q.diagram, q);
        checkStructure({ id: 'x', topic: TOPIC, difficulty, notes: '', ...q }, L, assert);
        if (typeof e === 'number') assert.ok(near(q.answer, e), `expected ${e}. ${L}`);
        else assert.equal(q.answer, e, L);
    }
};

test('simplify: ratios of sides, parts, columns, sectors, angles and areas', () => {
    tried('simplify', 'Easy', (c, d) => {
        if (d.type === 'compound') { const [a, b] = sides(d); return /shorter side of this|width : length/.test(c) ? lowest(b, a) : lowest(a, b); }
        if (d.type === 'fraction') { const off = d.parts - d.shaded; return /unshaded parts to|unshaded : /.test(c) ? lowest(off, d.shaded) : lowest(d.shaded, off); }
        const at = d.points.map(p => [c.lastIndexOf(p.x), p.v]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]);
        assert.equal(at.length, 2, c);
        return lowest(at[0][1], at[1][1]);
    });
    tried('simplify', 'Medium', (c, d) => {
        if (d.type === 'compound') { const [a, b] = sides(d); return lowest(/length|longer/.test(c) ? a : b, 2 * (a + b)); }
        if (d.type === 'sector-graph') { const at = d.parts.map(p => [c.indexOf(p.name), p.share]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]); return lowest(at[0][1], at[1][1]); }
        const v = d.points.find(p => c.includes(p.x)).v;
        return lowest(v, d.points.reduce((t, p) => t + p.v, 0) - v);
    });
    tried('simplify', 'Hard', (c, d) => {
        if (d.type === 'triangle-angles') return lowest(...[d.a1, d.a2, 180 - d.a1 - d.a2].sort((a, b) => a - b));
        if (d.type === 'compound') { const inner = area(d.holes[0].pts); return lowest(inner, area(d.pts) - inner); }
        return lowest(Math.max(...d.points.map(p => p.v)), d.points.reduce((t, p) => t + p.v, 0));
    });
});

test('equivalent: bar models, sides in a ratio and enlarged photos', () => {
    tried('equivalent', 'Easy', (c, d) => {
        const [known] = d.parts.filter(p => p.s !== '?'), [asked] = d.parts.filter(p => p.s === '?');
        assert.deepEqual(d.parts.map(p => p.share), parts(c), c);
        assert.ok(c.toLowerCase().includes(`${known.s}`), c);
        return known.s / known.share * asked.share;
    });
    tried('equivalent', 'Medium', (c, d) => { const [a, b] = parts(c), [long] = d.sides.filter(s => s.s !== '?'), v = nums(long.s)[0]; return long.i === 0 ? v / a * b : v / b * a; });
    tried('equivalent', 'Hard', (c, d) => {
        let [L, W] = sides(d);
        if (/enlarge|poster/.test(c)) { const k = nums(c)[0] / L; [L, W] = [L * k, W * k]; }
        else { const [a, b] = parts(c), s = d.sides[0], v = nums(s.s)[0]; [L, W] = s.i === 0 ? [v, v / a * b] : [v / b * a, v]; assert.equal(d.sides.length, 1, 'only one side is given'); }
        return /area/.test(c) ? L * W : 2 * (L + W);
    });
});

test('divide in a ratio: angles, sides, areas, volumes and amounts', () => {
    tried('divide-ratio', 'Medium', (c) => {
        const p = parts(c), n = p.reduce((t, v) => t + v);
        if (/triangle/.test(c)) return 180 / n * (/largest/.test(c) ? Math.max(...p) : Math.min(...p));
        const P = nums(c.replace(/\d+ : \d+/, ''))[0], u = /\d (cm|m)\b/.exec(c)[1];
        return p.map(v => `${P / 2 / n * v} ${u}`).join(' and ');
    });
    tried('divide-ratio', 'Hard', (c) => {
        const p = parts(c), n = p.reduce((t, v) => t + v), rest = nums(c.replace(/\d+(?: : \d+)+/, ''));
        if (/quadrilateral/.test(c)) return (Math.max(...p) - Math.min(...p)) * 360 / n;
        if (/12 edges/.test(c)) { const e = rest.find(v => v !== 12) ?? 12; return p.reduce((t, v) => t * v * (e / 4 / n), 1); }
        if (/more than/.test(c)) return rest[0] / Math.abs(p[0] - p[1]) * n;
        if (/%/.test(c)) return rest[0] / n * p[1] * (1 - rest[1] / 100);
        return p[0] * p[1] * (rest[0] / 2 / n) ** 2;
    });
});

test('plans of rooms: real lengths, perimeters, areas and costs', () => {
    tried('map-scale', 'Easy', (c, d) => sides(d)[/length/.test(c) ? 0 : 1] * /(\d) m\b/.exec(c)[1]);
    tried('map-scale', 'Medium', (c, d) => {
        const k = /1 : (\d+)/.exec(c)[1] / 100, [L, W] = sides(d).map(v => v * k);
        return /length and width/.test(c) ? `${L} m and ${W} m` : 2 * (L + W);
    });
    tried('map-scale', 'Hard', (c, d) => {
        const k = /1 : (\d+)/.exec(c)[1] / 100, A = area(d.pts) * k * k, cost = /\$(\d+)/.exec(c);
        return cost ? A * cost[1] : A;
    });
});

test('rates from a graph: prices, tanks and taps', () => {
    const slope = (pts) => Math.abs(pts.at(-1)[1] - pts[0][1]) / pts.at(-1)[0];
    tried('unit-rate', 'Easy', (c, d) => slope(d.pts) * (/per kilogram|price of/.test(c) ? 1 : nums(c)[0]));
    tried('unit-rate', 'Medium', (c, d) => slope(d.pts));
    tried('unit-rate', 'Hard', (c, d) => {
        const v = slope(d.pts);
        if (/Corner Store/.test(c)) { const [, kg, cost] = /(\d+) kg (?:costs|for) \$(\d+\.\d\d)/.exec(c), p = cost / kg; assert.notEqual(p, v); return `${p < v ? 'Corner Store' : 'Fresh Mart'}, $\\$${Math.abs(p - v).toFixed(2)}$ per kg`; }
        if (d.other) { const w = slope(d.other.pts); return /together\?/.test(c) || /fill it together/.test(c) ? nums(c)[0] / (v + w) : v - w; }
        if (/percentage/.test(c)) return (1 - nums(c)[0] / d.pts.at(-1)[0]) * 100;
        return nums(c)[0] / v;
    });
});

test('a sharing question can carry a bar model with one box for each part', () => {
    let drawn = 0;
    for (const difficulty of ['Easy', 'Medium']) for (const q of gen4('divide-ratio', difficulty)) {
        if (q.diagram?.type !== 'divided-bar') continue;
        const p = parts(plain(q.clue));
        assert.deepEqual(q.diagram.parts.map(x => x.share), p, q.clue);
        assert.ok(plain(q.clue).includes(String(nums(q.diagram.total)[0])), q.clue);
        for (const x of q.diagram.parts) if (x.name) assert.ok(q.clue.includes(x.name), q.clue);
        const items = buildPrims(q.diagram).items, dividers = items.filter(i => i.op === 0.7 && i.sw === 0.8);
        assert.equal(dividers.length, p.reduce((t, v) => t + v - 1, 0), q.clue);
        drawn++;
    }
    assert.ok(drawn > 100, `only ${drawn} bar models`);
    for (const q of gen4('divide-ratio', 'Hard', 20)) assert.notEqual(q.diagram?.type, 'divided-bar', 'Hard gives no bar model');
});

test('speeds are possible: nobody runs, rides or sails faster than they could', () => {
    const TOP = [[/\brun(s|ner)?\b|jogs?/, 27, 42.2], [/cyclist|cycles|\bride/, 45, 200], [/ferry/, 40, 400], [/truck|bus|\bcar\b|cars/, 110, 1000], [/motorbike/, 110, 1000], [/walks/, 8, 45]];
    for (const difficulty of DIFFS) for (const q of gen4('speed', difficulty, 80)) {
        const c = plain(q.clue), hit = TOP.find(([re]) => re.test(c));
        if (!hit || /Given that/.test(c)) continue;
        const kmh = [...c.matchAll(/(\d+(?:\.\d+)?) km\/h/g)].map(m => +m[1]), ms = [...c.matchAll(/(\d+(?:\.\d+)?) m\/s/g)].map(m => +m[1] * 3.6), km = [...c.matchAll(/(\d+) km\b(?!\/)/g)].map(m => +m[1]);
        const found = /km\/h/.test(q.answerDisplay) ? [Number(q.answer)] : [];
        for (const v of [...kmh, ...ms, ...found]) assert.ok(v <= hit[1], `${v} km/h: ${q.clue} → ${q.answer}`);
        for (const v of km) assert.ok(v <= hit[2], `${v} km: ${q.clue}`);
    }
});

test('Hard rates take more than one step', () => {
    for (const q of gen4('speed', 'Hard', 40)) assert.doesNotMatch(q.clue, /(Find its speed|Find the speed of a \w+ that covers)/, q.clue);
    for (const q of gen4('unit-rate', 'Hard', 40)) assert.doesNotMatch(q.clue, /Find the cost per|cost of one|How much is that per/, q.clue);
});

test('a ratio to simplify never has two equal parts', () => {
    for (const difficulty of DIFFS) for (const q of gen4('simplify', difficulty)) assert.notEqual(q.answer.replace(/\s/g, ''), '1:1', q.clue);
});

test('the working of a relative speed question has no stray semicolon', () => {
    for (const q of gen4('speed', 'Hard')) assert.doesNotMatch(q.worked, /[^\\];/, q.worked);
});
