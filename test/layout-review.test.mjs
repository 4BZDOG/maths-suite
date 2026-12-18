// Layout fixes from the Stage 4 and Stage 5 worksheet reviews: labels kept clear of the
// strokes near them, the right height drawn on pyramids and cones, clock hands that stand
// out in print, and a long title kept whole in the page footer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jsPDF } from 'jspdf';
import { buildPrims } from '../renderers/diagramPrims.js';
import { drawSetFooter } from '../pdf/pdfHelpers.js';
import { diagramLabelFindings } from './regression/checks.mjs';

// A label must keep a little space from the strokes around it, not just avoid sitting on one.
const CLEAR = { tol: -1 };

test('triangle area: "A = ?" keeps clear of the dashed height and both sides', () => {
    // On a flat triangle the label sat in the narrow corner by the height.
    for (const [base, height] of [[12, 5], [20, 4], [15, 3], [30, 2], [8, 9], [4, 20]]) {
        const d = { type: 'triangle-area', base, height, unit: 'cm' };
        assert.deepEqual(diagramLabelFindings(d, { tol: -4 }), [], JSON.stringify(d));
    }
});

test('angle labels keep clear of their arcs (parallel lines, straight line)', () => {
    for (const angleType of ['co-interior', 'corresponding', 'alternate']) {
        for (const a of [40, 55, 65, 70, 90, 110, 125, 140]) {
            const d = { type: 'parallel-transversal', a, angleType };
            assert.deepEqual(diagramLabelFindings(d, CLEAR), [], JSON.stringify(d));
        }
    }
    for (const a of [25, 41, 70, 110, 135, 155]) {
        const d = { type: 'straight-line-angles', a };
        assert.deepEqual(diagramLabelFindings(d, CLEAR), [], JSON.stringify(d));
    }
});

test('circle and sector labels keep clear of the outline and both radii', () => {
    for (const r of [2, 3, 6, 13]) for (const unit of ['mm', 'cm']) {
        const d = { type: 'circle', r, unit, missing: 'area' };
        assert.deepEqual(diagramLabelFindings(d, CLEAR), [], JSON.stringify(d));
    }
    for (const theta of [15, 30, 60, 90, 120, 200, 270, 300, 350]) for (const r of [3, 6, 12, 20]) {
        const d = { type: 'sector', r, theta, unit: 'mm', missing: theta % 60 ? 'arc' : 'area' };
        assert.deepEqual(diagramLabelFindings(d, CLEAR), [], JSON.stringify(d));
    }
});

const texts = (d) => buildPrims(d).items.filter(it => it.t === 'text').map(it => it.s);
// A vertical dashed segment: what the perpendicular height is drawn as.
const verticalDash = (d) => buildPrims(d).items.some(it => it.dash && it.pts?.length === 2
    && Math.abs(it.pts[0][0] - it.pts[1][0]) < 0.01 && Math.abs(it.pts[0][1] - it.pts[1][1]) > 20);

test('a pyramid or cone given a slant height shows l, not a vertical height', () => {
    const pyr = { type: 'solid', kind: 'pyramid', dims: { s: 6, sl: 9 }, find: 'SA' };
    assert.equal(verticalDash(pyr), false, 'no perpendicular height drawn');
    assert.ok(texts(pyr).includes('l = 9 cm'), texts(pyr).join(' | '));
    assert.ok(!texts(pyr).some(s => /^h\b/.test(s)));
    const cone = { type: 'solid', kind: 'cone', dims: { r: 5, sl: 12 } };
    assert.equal(verticalDash(cone), false);
    assert.ok(texts(cone).includes('l = 12 cm'));
    // A given perpendicular height is still drawn and labelled h.
    const pyrH = { type: 'solid', kind: 'pyramid', dims: { s: 6, h: 8 }, find: 'SA' };
    assert.equal(verticalDash(pyrH), true);
    assert.ok(texts(pyrH).includes('h = 8 cm'));
});

test('clock hands are filled shapes in the diagram ink, the hour hand the wider', () => {
    const items = buildPrims({ type: 'clock', essential: true, faces: [{ h: 9, m: 15 }] }).items;
    const hands = items.filter(it => it.t === 'poly' && it.fill === 'g');
    assert.equal(hands.length, 2);
    const width = (p) => {   // the widest the hand gets across its own axis
        const tail = [(p.pts[0][0] + p.pts[4][0]) / 2, (p.pts[0][1] + p.pts[4][1]) / 2], tip = p.pts[2];
        const ux = tip[0] - tail[0], uy = tip[1] - tail[1], L = Math.hypot(ux, uy);
        const across = p.pts.map(([x, y]) => ((x - tail[0]) * -uy + (y - tail[1]) * ux) / L);
        return Math.max(...across) - Math.min(...across);
    };
    const [hour, minute] = hands;
    assert.ok(width(hour) > width(minute) * 1.4, `hour ${width(hour)} vs minute ${width(minute)}`);
});

test('a long title in the page footer is kept whole on two lines', () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const drawn = [];
    const text = doc.text.bind(doc);
    doc.text = (s, ...rest) => { drawn.push(String(s)); return text(s, ...rest); };
    const title = 'Year 9 Stage 5 Mixed Review: Trigonometry, Properties of Geometrical Figures, Area and Surface Area';
    drawSetFooter({ doc, PAGE_WIDTH: 210, PAGE_HEIGHT: 297, MARGIN: 12, pdfFont: 'helvetica' }, { title, page: 1, pages: 3 });
    const all = drawn.join(' ').replace(/\s+/g, ' ');
    for (const w of title.toUpperCase().split(' ')) assert.ok(all.includes(w), `"${w}" missing from the footer: ${all}`);
    assert.ok(!all.includes('…'));
});

test('a cuboid given its base diagonal labels that diagonal, not the base edges', () => {
    const t = texts({ type: 'cuboid-diag', unit: 'cm', l: 3, w: 4, h: 7, baseDiag: 5 });
    assert.ok(t.includes('5 cm') && t.includes('7 cm'), t.join(' | '));
    assert.ok(!t.includes('3 cm') && !t.includes('4 cm'), t.join(' | '));
    const full = texts({ type: 'cuboid-diag', unit: 'cm', l: 8, w: 5, h: 6 });
    assert.ok(['8 cm', '5 cm', '6 cm'].every(s => full.includes(s)));
});

test('congruent triangles named in the clue carry their vertex letters', () => {
    for (const test of ['SSS', 'SAS', 'AAS', 'RHS']) {
        const t = texts({ type: 'congruent', test, names: ['CDE', 'HIJ'] });
        for (const ch of 'CDEHIJ') assert.ok(t.includes(ch), `${test}: ${ch} missing`);
        assert.deepEqual(diagramLabelFindings({ type: 'congruent', test, names: ['CDE', 'HIJ'] }, CLEAR), []);
    }
});
