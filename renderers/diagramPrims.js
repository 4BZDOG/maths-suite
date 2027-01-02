// renderers/diagramPrims.js
// Renderer-neutral diagram builders. Each builder turns a `diagram` object into
// a list of drawing primitives in a fixed pixel space ({ w, h, items }). The
// on-screen SVG (primsToSVG, below) and the PDF (pdf/pdfPrims.js) both consume
// the SAME primitives, so a diagram can never drift between preview and export.
//
// Primitive shapes (all coordinates in the diagram's own pixel space):
//   { t:'poly',   pts, fill, stroke, sw, dash }          closed polygon
//   { t:'path',   pts, stroke, sw, dash }                open polyline
//   { t:'circle', cx, cy, r, fill, stroke, sw }
//   { t:'text',   x, y, s, p?, anchor, size, color, bold, op }
//        `p` is the plain-text form the PDF draws (drawSup supplies π, θ, ×; ℓ and subscripts have no glyph, so use l and d1).
// Colour keys: g emerald (outline), m red (missing value), l label/ink, f faint.
// Fill keys:   none | tint | gtint | gshade | mtint | white | g | m | l, or a '#rrggbb' colour

import { trueMinus } from '../core/minus.js';
import {
    wrapWords, GC, MC, poly, path, line, circle, text, ellipsePts, bboxOf, fitPrims, angArc, lbl, sfx, rAng,
    arcAt, dimTicks, cornerMarks, dashG, LABEL_GAP, labelBox, labelHalf, centreBase, segNearBox,
    obstaclesOf, clearSpot, freeSpot, placeLabel, sideLabelAt, bisectorLabelAt, angleSpot, notToScale,
} from './diagramKit.js';
import { niceStep, fmtNum, clipSeg, isGridLine, strokeHitsRect, distRange, knockOutGrid } from './diagramGrid.js';
import { weightedNetworkPrims, activityNetworkPrims, ganttPrims } from './diagramNetwork.js';
import { normalCurvePrims, densityPrims, probBarsPrims, deepTreePrims } from './diagramStats.js';
import { arrowHead, hatch } from './diagramMarks.js';
import { piText } from './diagramPlane.js';
import { leastSquares } from '../core/distributions.js';
import { vectorsPrims, axes3dPrims, complexPlanePrims, unitCirclePrims } from './diagramVectors.js';
import { radialSurveyPrims, offsetSurveyPrims, floorPlanPrims, globePrims, tower3dPrims } from './diagramSurvey.js';
import { forcesPrims, revolutionPrims } from './diagramMechanics.js';
import { netPrims } from './diagramNets.js';
import { compoundPrims } from './diagramCompound.js';
import { cubesPrims } from './diagramCubes.js';
import { sectionPrims } from './diagramSections.js';
import { sectorGraphPrims, dividedBarPrims, dataGraphPrims, paretoPrims } from './diagramCharts.js';
import { numberLinePrims, baseTenPrims, arrayPrims, tenFramePrims, rulerPrims, barModelPrims, pictureGraphPrims, bagPrims, scaleDialPrims, calendarPrims, objectsPrims, jugsPrims, gridMapPrims, anglesPrims, protractorPrims, decimalGridPrims } from './diagramPrimary.js';
import { areaModelPrims, balancePrims, machinePrims, numberPyramidPrims } from './diagramAlgebra.js';
import { anglePartsPrims } from './diagramAngles.js';
import { patternPrims } from './diagramPattern.js';
import { blockRowsPrims, factorTreePrims, numberVennPrims } from './diagramFactors.js';
import { shapesPrims, gridShapePrims } from './diagramShapes.js';
import { figurePrims, similarPairPrims } from './diagramFigure.js';
import { curvesPrims, slopeFieldPrims } from './diagramPlane.js';
import { geometryPrims } from './diagramGeometry.js';
import { solidFigurePrims, roundSolidPrims } from './diagramSolids.js';
import { choicesPrims } from './diagramChoices.js';

export { GC, MC };

// Dimension line (vertical) with end ticks and a label to its left.
function dimV(x, y1, y2, label, o = {}) {
    return [
        line([x, y1], [x, y2], { stroke: 'l', sw: 1, op: 0.7 }),
        line([x - 3, y1], [x + 3, y1], { stroke: 'l', sw: 1, op: 0.7 }),
        line([x - 3, y2], [x + 3, y2], { stroke: 'l', sw: 1, op: 0.7 }),
        text(x - 6, (y1 + y2) / 2 + 3.5, label, { anchor: 'end', ...o }),
    ];
}

// Dimension label for a measurement; the unknown one shows a red "?".
const SHOWN = { ht: 'h', sl: 'l' };   // internal key → label shown on the diagram
const dimLabel = (key, val, unit, missing) => {
    const n = SHOWN[key] || key;
    // a string already carries its own unit (a height in metres on a drawing in centimetres)
    const v = typeof val === 'string' ? val : `${val} ${unit}`.trim();
    return key === missing ? { s: `${n} = ?`, color: 'm', bold: true } : { s: `${n} = ${v}` };
};

// ─── Solids ──────────────────────────────────────────────────────────────────
// diagram: { type:'solid', kind, dims, unit?, find?, given?, hint? }
//   kind : 'prism' | 'tri-prism' | 'cylinder' | 'cone' | 'sphere' | 'hemisphere' | 'pyramid'
//          or one drawn from its cross-section: see diagramSections.js
//   dims : prism {l,w,h}; tri-prism {b,ht,L}; cylinder {r|d|A,h} (A: the area of its base); cone {r|d,h?}; sphere {r|d};
//          hemisphere {r}; pyramid {s,h?}. A cone or pyramid may also take sl, its slant
//          height: drawn on a sloping face (pyramid) or edge (cone) and labelled l. The
//          vertical height is drawn only when h is given, so a slant height is never
//          shown where the perpendicular height belongs.
//   find : 'V' | 'SA' (shown as "V = ?") — or a dimension key to show as "?"
//   given: text for a known quantity, e.g. "V = 120 cm³"
//   open : a cylinder with no top
//   names: { l:'2x', w:'x', h:'5' } writes the measurements of a prism another way (drawn to `dims`)

const FORMULA = {
    prism:      { V: ['V = l × w × h', 'V = l × w × h'],  SA: ['SA = 2(lw + lh + wh)', 'SA = 2(lw + lh + wh)'] },
    'tri-prism': { V: ['V = ½bh × L', 'V = ½ × b × h × L'] },
    cylinder:   { V: ['V = πr²h', 'V = π × r² × h'],       SA: ['SA = 2πr² + 2πrh', 'SA = 2 × π × r² + 2 × π × r × h'] },
    cone:       { V: ['V = 1/3 πr²h', 'V = 1/3 × π × r² × h'] },
    sphere:     { V: ['V = 4/3 πr³', 'V = 4/3 × π × r³'], SA: ['SA = 4πr²', 'SA = 4 × π × r²'] },
    hemisphere: { SA: ['SA = 3πr²', 'SA = 3 × π × r²'] },
    pyramid:    { V: ['V = 1/3 × base area × h', 'V = 1/3 × base area × h'] },
};

function solidPrims({ kind, dims = {}, unit = 'cm', find, given, givenP, hint = true, open = false, names }) {
    const items = [];
    const u = unit;
    let slantNote = null;   // a pyramid's slant height, listed under the question block
    const lab = (key) => (names ? { s: names[key], ...(names[key] === '?' && { color: 'm', bold: true }) } : dimLabel(key, dims[key], u, find));
    const T = (x, y, key, o = {}) => { const l = lab(key); items.push(text(x, y, l.s, { size: 10, ...l, ...o })); };

    if (kind === 'prism') {
        const { l, w, h } = dims;
        const Lp = 84, Hp = Math.max(30, Math.min(72, Lp * (h / l))), k = Math.max(0.55, Math.min(1.1, w / l));
        const dx = 30 * k, dy = 19 * k;
        const x = 26, yb = 126;
        const FTL = [x, yb - Hp], FTR = [x + Lp, yb - Hp], FBR = [x + Lp, yb], FBL = [x, yb];
        const BTL = [x + dx, yb - Hp - dy], BTR = [x + Lp + dx, yb - Hp - dy];
        const BBR = [x + Lp + dx, yb - dy], BBL = [x + dx, yb - dy];
        items.push(line(BBL, BTL, { dash: true, op: 0.55 }), line(BBL, BBR, { dash: true, op: 0.55 }), line(BBL, FBL, { dash: true, op: 0.55 }));
        items.push(poly([FTL, FTR, FBR, FBL]), poly([FTL, FTR, BTR, BTL]), poly([FTR, FBR, BBR, BTR]));
        T((FBL[0] + FBR[0]) / 2, yb + 14, 'l');
        T(x - 6, yb - Hp / 2 + 3.5, 'h', { anchor: 'end' });
        T((FBR[0] + BBR[0]) / 2 + 6, (FBR[1] + BBR[1]) / 2 + 12, 'w', { anchor: 'start' });
    } else if (kind === 'tri-prism') {
        const { b, ht } = dims;
        const bp = 84, hp = Math.max(34, Math.min(66, bp * (ht / b))), dx = 34, dy = 20;
        const x = 46, yb = 126;
        const A = [x, yb], B = [x + bp, yb], C = [x + bp / 2, yb - hp];
        const A2 = [A[0] + dx, A[1] - dy], B2 = [B[0] + dx, B[1] - dy], C2 = [C[0] + dx, C[1] - dy];
        items.push(line(A2, B2, { dash: true, op: 0.55 }));
        items.push(poly([A, C, C2, A2]), poly([B, C, C2, B2]), poly([A, B, C]));
        const foot = [C[0], yb];
        items.push(line(C, foot, { dash: true, sw: 1.2, op: 0.8 }));
        items.push(path([[foot[0] + 6, yb], [foot[0] + 6, yb - 6], [foot[0], yb - 6]], { sw: 1.2 }));
        T((A[0] + B[0]) / 2, yb + 14, 'b');
        items.push(...dimV(A[0] - 16, C[1], yb, lab('ht').s, lab('ht')));
        const L = lab('L');
        items.push(text((B[0] + B2[0]) / 2 + 6, (B[1] + B2[1]) / 2 + 12, L.s, { anchor: 'start', size: 10, ...L }));
    } else if (kind === 'cylinder') {
        const r = dims.r ?? (dims.d != null ? dims.d / 2 : Math.sqrt(dims.A / Math.PI)), h = parseFloat(dims.h) * (String(dims.h).endsWith(' m') && unit === 'cm' ? 100 : 1) || 2 * r;
        const rx = 36, ry = 11, cx = 98, top = 34;
        const Hp = Math.max(46, Math.min(84, rx * 2 * (h / (2 * r)) * 0.9)), bot = top + Hp;
        items.push(poly([[cx - rx, top], [cx - rx, bot], ...ellipsePts(cx, bot, rx, ry, Math.PI, 0, 24), [cx + rx, top]], { stroke: 'none', sw: 0 }));
        items.push(path(ellipsePts(cx, bot, rx, ry, Math.PI, 2 * Math.PI, 24), { dash: true, op: 0.55 }));
        items.push(path(ellipsePts(cx, bot, rx, ry, 0, Math.PI, 24)));
        items.push(line([cx - rx, top], [cx - rx, bot]), line([cx + rx, top], [cx + rx, bot]));
        items.push(poly(ellipsePts(cx, top, rx, ry, 0, 2 * Math.PI, 40), { fill: open ? 'gshade' : 'gtint' }));
        if (dims.A != null) {
            items.push(text(cx + rx + 6, top + 3.5, `A = ${dims.A} ${u}²`, { anchor: 'start', size: 10 }));
        } else {
            const across = dims.r == null;
            items.push(line([across ? cx - rx : cx, top], [cx + rx, top], { dash: true, sw: 1.2, op: 0.9 }), circle(cx, top, 1.8, { fill: 'g', stroke: 'g', sw: 0 }));
            T(cx + rx + 6, top + 3.5, across ? 'd' : 'r', { anchor: 'start' });
        }
        if (open) items.push(text(cx, top - ry - 6, 'open top', { size: 9 }));
        items.push(...dimV(cx - rx - 14, top, bot, lab('h').s, lab('h')));
    } else if (kind === 'cone') {
        const { h } = dims, r = dims.r ?? dims.d / 2;
        const rx = 40, ry = 12, cx = 100, top = 22;
        const hDraw = h ?? (dims.sl != null ? Math.sqrt(Math.max(1, dims.sl ** 2 - r ** 2)) : 1.2 * r);
        const Hp = Math.max(56, Math.min(96, rx * 2 * (hDraw / (2 * r)) * 0.9)), bot = top + Hp;
        items.push(poly([[cx, top], [cx + rx, bot], ...ellipsePts(cx, bot, rx, ry, 0, Math.PI, 24).slice(1, -1), [cx - rx, bot]], { fill: 'tint', stroke: 'none', sw: 0 }));
        items.push(path(ellipsePts(cx, bot, rx, ry, Math.PI, 2 * Math.PI, 24), { dash: true, op: 0.55 }));
        items.push(path(ellipsePts(cx, bot, rx, ry, 0, Math.PI, 24)));
        items.push(line([cx, top], [cx - rx, bot]), line([cx, top], [cx + rx, bot]));
        if (h != null) {
            items.push(line([cx, top], [cx, bot], { dash: true, sw: 1.2, op: 0.8 }));
            items.push(path([[cx + 6, bot], [cx + 6, bot - 6], [cx, bot - 6]], { sw: 1.2 }));
        }
        items.push(line([dims.r == null ? cx - rx : cx, bot], [cx + rx, bot], { dash: true, sw: 1.2, op: 0.9 }));
        T(dims.r == null ? cx : cx + rx / 2 + 2, bot + ry + 14, dims.r == null ? 'd' : 'r');
        if (h != null) items.push(...dimV(cx - rx - 14, top, bot, lab('h').s, lab('h')));
        // The slant height is the right-hand edge itself: labelled just outside it.
        if (dims.sl != null) T(cx + rx / 2 + 8, (top + bot) / 2, 'sl', { anchor: 'start' });
    } else if (kind === 'sphere') {
        const R = 52, cx = 96, cy = 76;
        items.push(circle(cx, cy, R, { fill: 'tint' }));
        items.push(path(ellipsePts(cx, cy, R, 15, Math.PI, 2 * Math.PI, 30), { dash: true, op: 0.55, sw: 1.2 }));
        items.push(path(ellipsePts(cx, cy, R, 15, 0, Math.PI, 30), { op: 0.75, sw: 1.2 }));
        const across = dims.d != null;
        items.push(line([across ? cx - R : cx, cy], [cx + R, cy], { dash: true, sw: 1.3 }), circle(cx, cy, 2.2, { fill: 'g', stroke: 'g', sw: 0 }));
        T(across ? cx : cx + 14, cy + 30, across ? 'd' : 'r');
    } else if (kind === 'pyramid') {
        // square base (dims.s) or rectangular base (dims.l × dims.w)
        const bl = dims.l ?? dims.s, bd = dims.w ?? dims.s, rect = dims.l != null;
        const bw = 70, dx = 28 * Math.max(0.6, Math.min(1.1, bd / bl)), dy = 18, x = 30, yb = 128;
        const hDraw = dims.h ?? (dims.sl != null ? Math.sqrt(Math.max(1, dims.sl ** 2 - (bl / 2) ** 2)) : 0.9 * bl);
        const Hp = Math.max(52, Math.min(92, bw * (hDraw / bl) * 0.9));
        const A = [x, yb], B = [x + bw, yb], C = [x + bw + dx, yb - dy], D = [x + dx, yb - dy];
        const O = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2], P = [O[0], O[1] - Hp];
        items.push(line(P, D, { dash: true, op: 0.55 }), line(D, A, { dash: true, op: 0.55 }), line(D, C, { dash: true, op: 0.55 }));
        items.push(poly([P, A, B]), poly([P, B, C]));
        T((A[0] + B[0]) / 2, yb + 14, rect ? 'l' : 's');
        if (rect) T((B[0] + C[0]) / 2 + 6, (B[1] + C[1]) / 2 + 12, 'w', { anchor: 'start' });
        if (dims.h != null) {
            items.push(line(P, O, { dash: true, sw: 1.2, op: 0.8 }), circle(O[0], O[1], 1.6, { fill: 'g', stroke: 'g', sw: 0 }));
            items.push(line([A[0] - 14, P[1]], [P[0], P[1]], { stroke: 'f', sw: 1, dash: true }), line([A[0] - 14, O[1]], [O[0], O[1]], { stroke: 'f', sw: 1, dash: true }));
            items.push(...dimV(A[0] - 14, P[1], O[1], lab('h').s, lab('h')));
        }
        if (dims.sl != null) {
            // Slant height: apex to the midpoint of the front base edge, square to that edge. The
            // face is too narrow for the full label, so the face carries "l" and the value is
            // listed under the question block.
            const M = [(A[0] + B[0]) / 2, yb];
            items.push(line(P, M, { dash: true, sw: 1.2, op: 0.9 }), path([[M[0] + 5, yb], [M[0] + 5, yb - 5], [M[0], yb - 5]], { sw: 1.1 }));
            const t = 0.55, L = [P[0] + (M[0] - P[0]) * t + 5, P[1] + (M[1] - P[1]) * t + 4];
            items.push(text(L[0], L[1], 'sl' === find ? 'l = ?' : 'l', { anchor: 'start', size: 10, ...('sl' === find ? { color: 'm', bold: true } : {}) }));
            slantNote = dimLabel('sl', dims.sl, u, find);
        }
    } else if (kind === 'hemisphere') {
        // Solid dome on a flat base: the front rim solid, the back rim dashed.
        const R = 52, cx = 96, cy = 96;
        items.push(poly([...ellipsePts(cx, cy, R, R, Math.PI, 2 * Math.PI, 40), ...ellipsePts(cx, cy, R, 15, 0, Math.PI, 30)], { fill: 'tint', stroke: 'none', sw: 0 }));
        items.push(path(ellipsePts(cx, cy, R, R, Math.PI, 2 * Math.PI, 40), { sw: 1.8 }));
        items.push(path(ellipsePts(cx, cy, R, 15, Math.PI, 2 * Math.PI, 30), { dash: true, op: 0.55, sw: 1.2 }));
        items.push(path(ellipsePts(cx, cy, R, 15, 0, Math.PI, 30), { op: 0.75, sw: 1.2 }));
        items.push(line([cx, cy], [cx + R, cy], { dash: true, sw: 1.3 }), circle(cx, cy, 2.2, { fill: 'g', stroke: 'g', sw: 0 }));
        T(cx + 14, cy + 30, 'r');
    } else {
        const drawn = sectionPrims(kind, dims, u, find);
        if (!drawn) return null;
        items.push(...drawn);
    }

    // Right-hand block: the quantity being asked for (or the given one) + formula,
    // placed just clear of the drawn shape and centred on it vertically.
    const sb = bboxOf(items);
    const bx = sb.x1 + 15, my = (sb.y0 + sb.y1) / 2;
    const f = kind === 'cylinder' && dims.A != null ? ['V = A × h', 'V = A × h'] : open ? ['SA = πr² + 2πrh', 'SA = π × r² + 2 × π × r × h'] : (FORMULA[kind] || {})[find];
    if (find === 'V' || find === 'SA') {
        items.push(text(bx, my, `${find} = ?`, { anchor: 'start', size: 17, color: 'm', bold: true }));
        // A long plain-text formula (the PDF's p) is set smaller, so the block stays within the canvas budget.
        if (f && hint) items.push(text(bx, my + 19, f[0], { anchor: 'start', size: f[1].length > 22 ? 7 : 9, op: 0.75, p: f[1] }));
        if (slantNote) items.push(text(bx, my + (f && hint ? 36 : 20), slantNote.s, { anchor: 'start', size: 10, ...slantNote }));
    } else if (given) {
        items.push(text(bx, my + 4, given, { anchor: 'start', size: 12, p: givenP }));
        if (slantNote) items.push(text(bx, my + 22, slantNote.s, { anchor: 'start', size: 10, ...slantNote }));
    } else if (slantNote) {
        items.push(text(bx, my + 4, slantNote.s, { anchor: 'start', size: 10, ...slantNote }));
    }
    return fitPrims(items);

}

// ─── Statistics displays ─────────────────────────────────────────────────────

// Horizontal number line from lo→hi mapped across [x0, x1] at height y.
// Majors labelled every `step`; minors every `minor` (default: each whole number, or every 2 or 5 where that
// would crowd the marks), with a longer mark halfway between labels that are 10 apart.
function numberLine(lo, hi, x0, x1, y, { step, minor } = {}) {
    const X = (v) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
    const st = step || niceStep(hi - lo, 8);
    const px = (x1 - x0) / (hi - lo), mn = minor === null || st <= 1 ? null : minor ?? [1, 2, 5].find(v => v < st && st % v === 0 && v * px >= 3) ?? null;
    const items = [line([x0, y], [x1, y], { stroke: 'l', sw: 1.4, op: 0.85 })];
    if (mn) for (let v = Math.ceil(lo / mn) * mn; v <= hi + 1e-9; v += mn) items.push(line([X(v), y], [X(v), y + (st === 10 && v % 5 === 0 ? 5 : 3)], { stroke: 'l', sw: 0.8, op: 0.6 }));
    for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) {
        items.push(line([X(v), y - 1], [X(v), y + 6], { stroke: 'l', sw: 1.1, op: 0.85 }));
        items.push(text(X(v), y + 17, fmtNum(v), { size: 9 }));
    }
    return { items, X };
}

// Cartesian axes with light grid, tick labels and axis titles (first quadrant
// or wherever the supplied window sits). Returns drawing items + mappers.
function axesFrame({ xMin, xMax, yMin, yMax, W = 250, H = 160, xTitle, yTitle, left = 34, bottom = 30, top = 14, right = 14, xStep, yStep, xLabel = fmtNum }) {
    const px0 = left, px1 = W - right, py0 = top, py1 = H - bottom;
    const X = (v) => px0 + ((v - xMin) / (xMax - xMin)) * (px1 - px0);
    const Y = (v) => py1 - ((v - yMin) / (yMax - yMin)) * (py1 - py0);
    const items = [];
    const xs = xStep ?? niceStep(xMax - xMin, 8), ys = yStep ?? niceStep(yMax - yMin, 6);
    for (let v = Math.ceil(xMin / xs) * xs; v <= xMax + 1e-9; v += xs) {
        items.push(line([X(v), py0], [X(v), py1], { stroke: 'f', sw: 0.8 }));
        items.push(text(X(v), py1 + 12, xLabel(v), { size: 8.5, op: 0.8 }));
    }
    for (let v = Math.ceil(yMin / ys) * ys; v <= yMax + 1e-9; v += ys) {
        items.push(line([px0, Y(v)], [px1, Y(v)], { stroke: 'f', sw: 0.8 }));
        items.push(text(px0 - 5, Y(v) + 3, fmtNum(v), { size: 8.5, anchor: 'end', op: 0.8 }));
    }
    items.push(path([[px0, py0], [px0, py1], [px1, py1]], { stroke: 'l', sw: 1.4, op: 0.85 }));
    if (xTitle) items.push(text((px0 + px1) / 2, H - 4, xTitle, { size: 9.5 }));
    if (yTitle) items.push(text(px0 - 4, py0 - 5, yTitle, { size: 9.5, anchor: 'start' }));
    return { items, X, Y, px0, px1, py0, py1 };
}

// diagram: { type:'stem-leaf', rows:[{stem, leaves:[…]}], key:'2 | 1 = 21', essential:true }
function stemLeafPrims({ rows, key }) {
    const items = [];
    const rowH = 17, stemW = 30, leafGap = 13;
    const maxLeaves = Math.max(...rows.map(r => r.leaves.length));
    const x0 = 0, xDiv = x0 + stemW, xEnd = xDiv + Math.max(36, 12 + maxLeaves * leafGap + 6);
    items.push(text(x0 + stemW - 8, 12, 'Stem', { anchor: 'end', size: 10, bold: true }));
    items.push(text(xDiv + 10, 12, 'Leaf', { anchor: 'start', size: 10, bold: true }));
    items.push(line([x0 - 4, 18], [xEnd, 18], { stroke: 'l', sw: 1.2, op: 0.8 }));
    const yEnd = 18 + rows.length * rowH + 4;
    items.push(line([xDiv, 18], [xDiv, yEnd], { stroke: 'l', sw: 1.4, op: 0.85 }));
    rows.forEach((r, i) => {
        const y = 18 + (i + 1) * rowH - 4;
        items.push(text(x0 + stemW - 8, y, String(r.stem), { anchor: 'end', size: 12 }));
        r.leaves.forEach((lf, j) => items.push(text(xDiv + 10 + j * leafGap, y, String(lf), { anchor: 'start', size: 12 })));
    });
    if (key) items.push(text(x0, yEnd + 16, `Key: ${key}`, { anchor: 'start', size: 10, op: 0.85 }));
    return fitPrims(items);
}

// diagram: { type:'box-plot', min, q1, med, q3, max, outliers?:[…], lo?, hi?, title?, blank?:true, essential:true }
//   blank leaves the number line alone, with room above it for a student to draw the plot
function boxPlotPrims({ min, q1, med, q3, max, outliers = [], lo, hi, title, blank = false, W = 312, H = 112 }) {
    const all = [min, max, ...outliers];
    const span = Math.max(...all) - Math.min(...all);
    const st = niceStep(span || 10, 8);
    const a = lo != null ? lo : Math.floor((Math.min(...all) - st * 0.3) / st) * st;
    const b = hi != null ? hi : Math.ceil((Math.max(...all) + st * 0.3) / st) * st;
    const items = [], tall = Math.min(34, Math.max(12, H - 38)), base = tall + (H < 80 ? 35 : 44);
    const nl = numberLine(a, b, 16, W - 16, base, { step: W < 260 ? niceStep(b - a, Math.max(3, W / 34)) : st });
    const X = nl.X, cy = 27 + tall / 2, bh = tall;
    items.push(...nl.items);
    if (blank) {
        items.push(line([X(min), cy - bh / 2], [X(max), cy - bh / 2], { stroke: 'none' }));
        if (title) items.push(text(W / 2, base + 34, title, { size: 10 }));
        return fitPrims(items);
    }
    items.push(line([X(min), cy], [X(q1), cy], { sw: 1.8 }), line([X(q3), cy], [X(max), cy], { sw: 1.8 }));
    items.push(line([X(min), cy - 9], [X(min), cy + 9], { sw: 1.8 }), line([X(max), cy - 9], [X(max), cy + 9], { sw: 1.8 }));
    items.push(poly([[X(q1), cy - bh / 2], [X(q3), cy - bh / 2], [X(q3), cy + bh / 2], [X(q1), cy + bh / 2]], { fill: 'gtint' }));
    items.push(line([X(med), cy - bh / 2], [X(med), cy + bh / 2], { sw: 2.4 }));
    for (const o of outliers) items.push(text(X(o), cy + 4, '×', { size: 15, color: 'm', bold: true }));
    if (title) items.push(text(W / 2, base + 34, title, { size: 10 }));
    return fitPrims(items);
}

// diagram: { type:'stem-leaf-b2b', rows:[{ stem, left:[digits], right:[digits] }], leftTitle, rightTitle, key, essential:true }
//   left / right leaves are ascending: the smallest sits next to the stem. The left
//   leaves are drawn right-to-left from the stem, the right leaves left-to-right.
function stemLeafB2BPrims({ rows, leftTitle = 'Left', rightTitle = 'Right', key }) {
    const items = [];
    const rowH = 16, leafGap = 13, stemHalf = 13, gutter = 11;
    const maxL = Math.max(1, ...rows.map(r => r.left.length));
    const maxR = Math.max(1, ...rows.map(r => r.right.length));
    const xStem = maxL * leafGap + stemHalf + gutter + 6;           // centre of the stem column
    const xLeft = (j) => xStem - stemHalf - gutter - j * leafGap;   // j = 0 nearest the stem
    const xRight = (j) => xStem + stemHalf + gutter + j * leafGap;
    const leftSpan = [xLeft(maxL - 1) - 6, xLeft(0) + 6];
    const rightSpan = [xRight(0) - 6, xRight(maxR - 1) + 6];
    const yTop = 18, yHead = 12;
    const yEnd = yTop + rows.length * rowH + 5;
    items.push(text((leftSpan[0] + leftSpan[1]) / 2, yHead, leftTitle, { size: 10, bold: true }));
    items.push(text(xStem, yHead, 'Stem', { size: 10, bold: true }));
    items.push(text((rightSpan[0] + rightSpan[1]) / 2, yHead, rightTitle, { size: 10, bold: true }));
    items.push(line([leftSpan[0], yTop], [rightSpan[1], yTop], { stroke: 'l', sw: 1.2, op: 0.8 }));
    items.push(line([xStem - stemHalf - 2, yTop], [xStem - stemHalf - 2, yEnd], { stroke: 'l', sw: 1.4, op: 0.85 }));
    items.push(line([xStem + stemHalf + 2, yTop], [xStem + stemHalf + 2, yEnd], { stroke: 'l', sw: 1.4, op: 0.85 }));
    rows.forEach((r, i) => {
        const y = yTop + (i + 1) * rowH - 2;
        items.push(text(xStem, y, String(r.stem), { size: 12, bold: true }));
        r.left.forEach((d, j) => items.push(text(xLeft(j), y, String(d), { size: 12 })));
        r.right.forEach((d, j) => items.push(text(xRight(j), y, String(d), { size: 12 })));
    });
    if (key) items.push(text(xStem, yEnd + 16, `Key: ${key}`, { size: 10, op: 0.85 }));
    return fitPrims(items);
}

// diagram: { type:'box-plots', plots:[{ label, min, q1, med, q3, max }], lo?, hi?, essential:true }
//   Parallel box plots on one shared number line (each plot labelled on the left).
function boxPlotsPrims({ plots, lo, hi }) {
    const all = plots.flatMap(p => [p.min, p.max]);
    const span = Math.max(...all) - Math.min(...all);
    const st = niceStep(span || 10, 8);
    const a = lo != null ? lo : Math.floor((Math.min(...all) - st * 0.3) / st) * st;
    const b = hi != null ? hi : Math.ceil((Math.max(...all) + st * 0.3) / st) * st;
    const labelW = Math.max(...plots.map(p => String(p.label).length)) * 6.4;
    const x0 = 16 + labelW + 12, x1 = x0 + 250;
    const rowH = 40, top = 18, bh = 18;
    const axisY = top + plots.length * rowH + 4;
    const nl = numberLine(a, b, x0, x1, axisY, { step: st });
    const X = nl.X;
    const items = [...nl.items];
    plots.forEach((p, i) => {
        const cy = top + i * rowH + rowH / 2 - 4;
        items.push(text(x0 - 10, cy + 4, String(p.label), { anchor: 'end', size: 10.5, bold: true }));
        items.push(line([X(p.min), cy], [X(p.q1), cy], { sw: 1.6 }), line([X(p.q3), cy], [X(p.max), cy], { sw: 1.6 }));
        items.push(line([X(p.min), cy - 7], [X(p.min), cy + 7], { sw: 1.6 }), line([X(p.max), cy - 7], [X(p.max), cy + 7], { sw: 1.6 }));
        items.push(poly([[X(p.q1), cy - bh / 2], [X(p.q3), cy - bh / 2], [X(p.q3), cy + bh / 2], [X(p.q1), cy + bh / 2]], { fill: 'gtint' }));
        items.push(line([X(p.med), cy - bh / 2], [X(p.med), cy + bh / 2], { sw: 2.4 }));
    });
    return fitPrims(items);
}

// diagram: { type:'dot-plot', counts:{value:count,…}, lo, hi, title?, essential:true }
function dotPlotPrims({ counts, lo, hi, title, W, H = Infinity }) {
    const values = Object.keys(counts).map(Number);
    const a = lo != null ? lo : Math.min(...values), b = hi != null ? hi : Math.max(...values);
    const maxC = Math.max(...Object.values(counts));
    const long = W ? W - 32 : Math.max(160, (b - a) * 26), gap = Math.min(10.4, long / (b - a + 1), (H - 38) / maxC), r = gap < 10.4 ? gap * 0.44 : 4.6, base = 14 + maxC * gap;
    const nl = numberLine(a, b, 16, 16 + long, base, { step: 1, minor: null });
    const items = [...nl.items];
    for (const v of values) for (let i = 0; i < counts[v]; i++) items.push(circle(nl.X(v), base - 8 - i * gap, r, { fill: 'g', stroke: 'g', sw: 0 }));
    if (title) items.push(text(16 + long / 2, base + 34, title, { size: 10 }));
    return fitPrims(items);
}

// diagram: { type:'histogram', bins:[{label, freq}…], xTitle?, yTitle?, title?, gapped?, essential:true }
// Columns touch (a histogram of grouped or continuous data). Empty bins keep their
// slot and label, so gaps in the scores stay visible.
// gapped: true draws a column graph instead, with a gap between columns, for
// ungrouped discrete data such as counts of pets or whole-number scores.
// polygon: true adds the frequency polygon. cumulative: true adds the frequencies up as it goes and,
// with polygon, draws the ogive; bins then need `to` (the class's upper end) and the first needs `from`.
// blank: true leaves every column for a student to draw, and a list of numbers (0 is the first) leaves those.
// top makes the frequency axis reach that far, for charts that are compared.
// read: ['median', 12, …] marks those cumulative frequencies across to the ogive and down to the axis.
function histogramPrims({ bins: given, xTitle, yTitle, title, gapped = false, polygon = false, cumulative = false, read = [], blank = [], top, W, H = 132 }) {
    let sum = 0;
    const bins = cumulative ? given.map(b => ({ ...b, freq: sum += b.freq })) : given, n = bins.length;
    const maxF = Math.max(1, top ?? 0, ...bins.map(b => b.freq));
    const ys = niceStep(maxF, H < 100 ? 4 : 5);
    const yTop = Math.ceil(maxF / ys) * ys;
    const colW = W ? (W - 26) / (n + (polygon && !cumulative ? 1 : 0)) : Math.max(30, Math.min(44, 300 / n));
    const off = polygon && !cumulative ? colW / 2 : 0;   // the polygon comes down to the axis half a class either side
    const px0 = 40, px1 = px0 + n * colW + 2 * off, py0 = 14, py1 = H - 14;
    const Y = (v) => py1 - (v / yTop) * (py1 - py0);
    const items = [];
    for (let v = 0; v <= yTop + 1e-9; v += ys) {
        items.push(line([px0, Y(v)], [px1, Y(v)], { stroke: 'f', sw: 0.8 }));
        items.push(text(px0 - 5, Y(v) + 3, fmtNum(v), { size: 8.5, anchor: 'end', op: 0.8 }));
    }
    const edges = cumulative && given[0].from != null;   // an ogive is read against the ends of the classes
    const bw = gapped ? colW * 0.6 : colW, inset = (colW - bw) / 2;
    bins.forEach((b, i) => {
        const x = px0 + off + i * colW + inset;
        if (b.freq > 0 && blank !== true && !(blank || []).includes(i)) items.push(poly([[x, Y(b.freq)], [x + bw, Y(b.freq)], [x + bw, py1], [x, py1]], { fill: 'gtint', stroke: 'g', sw: 1.4 }));
        if (!edges) items.push(text(px0 + off + i * colW + colW / 2, py1 + 13, String(b.label), { size: 9 }));
        else for (const [v, k] of [...(i ? [] : [[b.from, 0]]), [b.to, i + 1]]) items.push(text(px0 + k * colW, py1 + 13, fmtNum(v), { size: 9 }));
    });
    items.push(path([[px0, py0], [px0, py1], [px1, py1]], { stroke: 'l', sw: 1.4, op: 0.85 }));
    if (polygon) {
        const mid = (i) => px0 + off + (i + 0.5) * colW, pts = cumulative ? [[px0, py1], ...bins.map((b, i) => [px0 + (i + 1) * colW, Y(b.freq)])]
            : [[px0, py1], ...bins.map((b, i) => [mid(i), Y(b.freq)]), [px1, py1]];
        items.push(path(pts, { stroke: 'm', sw: 2.2 }), ...pts.map(([x, y]) => circle(x, y, 2, { fill: 'm', stroke: 'm', sw: 0 })));
        for (const r of cumulative ? read : []) {
            const v = r === 'median' ? sum / 2 : r, i = bins.findIndex(b => b.freq >= v), low = i ? bins[i - 1].freq : 0, x = px0 + (i + (v - low) / (bins[i].freq - low)) * colW;
            items.push(path([[px0, Y(v)], [x, Y(v)], [x, py1]], { stroke: 'l', sw: 1.6, dash: true }));
        }
    }
    let below = py1 + 30;
    if (xTitle) { items.push(text((px0 + px1) / 2, below, xTitle, { size: 9.5 })); below += 16; }
    if (yTitle) items.push(text(px0 - 4, py0 - 5, yTitle, { size: 9.5, anchor: 'start' }));
    if (title) items.push(text((px0 + px1) / 2, below, title, { size: 10 }));
    return fitPrims(items);
}

// diagram: { type:'scatter', pts:[[x,y],…], line?:{m,c}, xMax, yMax, xStep?, yStep?, xTitle, yTitle }
//   xStep and yStep set the gridlines, for a graph that values are read from. xMin and yMin start an axis
//   above zero, fit:true draws the least-squares line worked out from the points. groups:[{ label, pts }] in
//   place of pts tells two or three kinds of point apart, with a key. No points at all gives axes to plot on.
function scatterPrims({ groups, pts = (groups || []).flatMap(g => g.pts), W, H, line: given, fit = false, xMin = 0, yMin = 0, xMax, yMax, xStep, yStep, xTitle, yTitle }) {
    const ln = fit ? leastSquares(pts) : given;
    const xm = xMax || niceStep(Math.max(...pts.map(p => p[0])) * 1.1, 1) * 1, ym = yMax || Math.ceil(Math.max(...pts.map(p => p[1])) * 1.1);
    const fr = axesFrame({ xMin, xMax: xm, yMin, yMax: ym, xStep, yStep, xTitle, yTitle, W, H });
    const items = [...fr.items];
    if (ln) {
        const y = (x) => fr.Y(ln.m * x + ln.c), seg = clipSeg(fr.X(xMin), y(xMin), fr.X(xm), y(xm), fr.px0, fr.py0, fr.px1, fr.py1);
        if (seg) items.push(line(...seg, { sw: 1.8 }));
    }
    const mark = ([x, y], i) => (i === 2 ? [line([x - 3, y - 3], [x + 3, y + 3], { stroke: 'l', sw: 1.6, op: 1 }), line([x - 3, y + 3], [x + 3, y - 3], { stroke: 'l', sw: 1.6, op: 1 })]
        : [i ? circle(x, y, 3.2, { fill: 'white', stroke: 'g', sw: 1.7 }) : circle(x, y, 3.4, { fill: 'm', stroke: 'm', sw: 0 })]);
    if (!groups) items.push(...pts.flatMap(([x, y]) => mark([fr.X(x), fr.Y(y)], 0)));
    let kx = fr.px0 + 4;
    (groups || []).forEach((g, i) => {
        items.push(...g.pts.flatMap(([x, y]) => mark([fr.X(x), fr.Y(y)], i)), ...mark([kx, fr.py1 + (xTitle ? 44 : 30)], i), text(kx + 8, fr.py1 + (xTitle ? 47 : 33), g.label, { size: 9.5, anchor: 'start' }));
        kx += g.label.length * 9.5 * 0.55 + 26;
    });
    return fitPrims(items);
}

// ─── Tables, Venn diagrams, spinners, tree diagrams ──────────────────────────
// Colour names usable in spinners etc. (fills accept any '#rrggbb' string).
export const PALETTE = {
    red: '#f87171', blue: '#60a5fa', green: '#4ade80', yellow: '#facc15',
    orange: '#fb923c', purple: '#c084fc', pink: '#f9a8d4', white: '#ffffff', grey: '#cbd5e1',
};

// diagram: { type:'table', head:[…], rows:[[cell,…]…], title?, essential?, rowHead?:true }
//   title: one line printed above the table (such as the year its figures are for)
//   cell: string | number | { q:true } (red "?") | { tally:n } (tally marks) | { b:true, s } | '' (left blank)
//   sheet:true shows it as a spreadsheet, with lettered columns and numbered rows; head is then row 1
// A column of dollars keeps the same decimal places all the way down: 1080.00 above 1144.80.
const PLAIN = /^-?\d+(?:\.\d+)?$/;
function evenCents(head, rows) {
    const dollars = (head || []).map((h, c) => /\(\$\)/.test(String(h?.s ?? h)) && rows.some(r => PLAIN.test(String(r[c])) && !Number.isInteger(Number(r[c]))));
    return dollars.some(Boolean) ? rows.map(r => r.map((v, c) => (dollars[c] && PLAIN.test(String(v)) ? Number(v).toFixed(2) : v))) : rows;
}
function tablePrims({ head, rows, title, sheet = false, rowHead = !sheet, titles = 0 }) {
    if (!titles) rows = evenCents(head, rows);
    if (sheet) {
        const all = [...(head ? [head.map(s => ({ b: true, s }))] : []), ...rows], n = Math.max(...all.map(r => r.length));
        return tablePrims({ head: ['', ...Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i))], rows: all.map((r, i) => [i + 1, ...r]), title, rowHead: true, titles: head ? 1 : 0 });
    }
    const items = [];
    const size = 11, padX = 10;
    const cellW = (c) => {
        if (c && typeof c === 'object') {
            if (c.tally != null) return Math.ceil(c.tally / 5) * 24 + 8;
            if (c.q) return 14;
            return String(c.s).length * size * 0.56;
        }
        return String(c).length * size * 0.56;
    };
    const nCols = Math.max(head ? head.length : 0, ...rows.map(r => r.length));
    const wordsIn = (c) => (c && typeof c === 'object' ? c.tally != null || c.q ? null : String(c.s) : String(c ?? '')), all = [...(head ? [head] : []), ...rows];
    const colW = Array.from({ length: nCols }, (_, c) => Math.max(titles && !c ? 24 : 38, Math.ceil(Math.max(...all.map(r => cellW(r[c] ?? '')))) + padX * 2));
    // Long headings go over two or three lines when the table would be too wide for a column of questions.
    const lines = new Map();
    const total = () => colW.reduce((p, q) => p + q, 0);
    if (total() > 330) for (const [least, pad] of [[38, 12], [34, 8]]) if (total() > 330) for (let c = 0; c < nCols; c++) {
        const s = (wordsIn(all[titles][c]) || '').replace(' (', '\u00a0('), rest = Math.max(titles && !c ? 24 : least, Math.ceil(Math.max(0, ...all.filter((_, r) => r !== titles).map(r => cellW(r[c] ?? '')))) + pad), fit = Math.max(rest, Math.ceil(Math.max(...s.split(' ').map(cellW))) + pad);
        const l = wrapWords(s, Math.floor((fit - 10) / (size * 0.56)));
        colW[c] = Math.max(rest, Math.ceil(Math.max(...l.map(cellW))) + pad); lines.set(c, l);
    }
    const rowH = 21, deep = Math.max(1, ...[...lines.values()].map(l => l.length)), headH = rowH + (deep - 1) * 12.5, top = (r) => r * rowH + (r > titles ? headH - rowH : 0);
    const W = colW.reduce((a, b) => a + b, 0);
    const nR = rows.length + (head ? 1 : 0), H = top(nR);
    const colX = [0]; colW.forEach((w, i) => colX.push(colX[i] + w));
    if (head) items.push(poly([[0, 0], [W, 0], [W, top(1)], [0, top(1)]], { fill: 'gtint', stroke: 'none', sw: 0 }));
    if (rowHead) items.push(poly([[0, head ? top(1) : 0], [colX[1], head ? top(1) : 0], [colX[1], H], [0, H]], { fill: 'tint', stroke: 'none', sw: 0 }));
    items.push(poly([[0, 0], [W, 0], [W, H], [0, H]], { fill: 'none', sw: 1.6 }));
    for (let r = 1; r < nR; r++) items.push(line([0, top(r)], [W, top(r)], { sw: 1, op: 0.7 }));
    for (let c = 1; c < nCols; c++) items.push(line([colX[c], 0], [colX[c], H], { sw: 1, op: 0.7 }));
    const put = (c, r, v, bold) => {
        const cx = (colX[c] + colX[c + 1]) / 2, cy = (top(r) + top(r + 1)) / 2;
        if (v && typeof v === 'object' && v.tally != null) {
            // tally marks: groups of four strokes crossed by a diagonal
            let gx = colX[c] + 14;
            for (let left = v.tally; left > 0; left -= 5) {
                const n = Math.min(5, left), strokes = Math.min(4, n);
                for (let i = 0; i < strokes; i++) items.push(line([gx + i * 4.5, cy - 8], [gx + i * 4.5, cy + 8], { stroke: 'l', sw: 1.6, op: 0.95 }));
                if (n === 5) items.push(line([gx - 3, cy + 5], [gx + 3 * 4.5 + 3, cy - 5], { stroke: 'l', sw: 1.6, op: 0.95 }));
                gx += 24;
            }
            return;
        }
        if (v && typeof v === 'object' && v.q) { items.push(text(cx, cy + 4.5, '?', { size: size + 3, color: 'm', bold: true })); return; }
        const str = v && typeof v === 'object' ? v.s : v;
        const l = r === titles && lines.get(c) || [String(str)];
        l.forEach((s, i) => s && items.push(text(cx, cy + 4 + (i - (l.length - 1) / 2) * 12.5, String(s).replace(/\u00a0/g, ' '), { size, bold: bold || (v && v.b) })));
    };
    if (title) items.push(text(W / 2, -7, title, { size, bold: true }));
    if (head) head.forEach((h, c) => put(c, 0, h, true));
    rows.forEach((row, r) => row.forEach((v, c) => put(c, r + (head ? 1 : 0), v, rowHead && c === 0)));
    return fitPrims(items, 4);
}

// diagram: { type:'venn', labels:[A,B], universe?:'ξ', total?, regions:{a,ab,b,out} }
//   shade: ['a','ab','b','out'], the regions to hatch (the rest are left white).
//   region values: number | '?' (red) | null (blank). `sets:{a,b}` print a set total beside its name.
function vennPrims({ labels, regions = {}, total, sets, shade }) {
    const items = [];
    const W = 270, H = 150;
    items.push(poly([[0, 0], [W, 0], [W, H], [0, H]], { fill: 'none', sw: 1.6 }));
    items.push(text(8, H - 8, total != null ? `Total = ${total}` : 'ξ', { anchor: 'start', size: 10, op: 0.9, p: total != null ? `Total = ${total}` : 'U' }));
    const R = 50, cy = 78, ax = 98, bx = 172;
    if (shade) items.push(...hatch((x, y) => { const a = Math.hypot(x - ax, y - cy) < R, b = Math.hypot(x - bx, y - cy) < R; return shade.includes(a && b ? 'ab' : a ? 'a' : b ? 'b' : 'out'); }, { x0: 0, y0: 0, x1: W, y1: H }));
    items.push(circle(ax, cy, R, { fill: shade ? 'none' : 'gtint', sw: 1.8 }), circle(bx, cy, R, { fill: shade ? 'none' : 'mtint', stroke: 'm', sw: 1.8 }));
    const nameA = sets && sets.a != null ? `${labels[0]} (${sets.a})` : labels[0];
    const nameB = sets && sets.b != null ? `${labels[1]} (${sets.b})` : labels[1];
    items.push(text(ax - 14, 20, nameA, { size: 10, bold: true }), text(bx + 14, 20, nameB, { size: 10, bold: true }));
    const reg = (x, y, v) => {
        if (v == null || v === '') return;
        if (v === '?') items.push(text(x, y, '?', { size: 15, color: 'm', bold: true }));
        else items.push(text(x, y, String(v), { size: 14 }));
    };
    reg(ax - 26, cy + 5, regions.a); reg((ax + bx) / 2, cy + 5, regions.ab); reg(bx + 26, cy + 5, regions.b);
    reg(W - 24, H - 12, regions.out);
    return fitPrims(shade ? knockOutGrid(items, obstaclesOf(items.filter(it => it.t === 'text')).boxes) : items, 4);
}

// diagram: { type:'spinner', sectors:[{label, color, share?, s?}], essential:true }
//   `share` is any weight (default 1, so the sectors are equal) and `s` a second line under the label,
//   such as the sector's angle ('?' in the missing-value colour).
// Words sit where they are furthest from the edges of their sector, half of which is `half` (radians) wide.
const roomiest = (R, am, half, hw, hh) => {
    const gap = (d) => Math.min(...[[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([u, v]) => {
        const x = d * Math.cos(am) + u, y = d * Math.sin(am) + v, r = Math.hypot(x, y), off = Math.abs(Math.atan2(Math.sin(Math.atan2(y, x) - am), Math.cos(Math.atan2(y, x) - am)));
        return Math.min(R - r, half >= Math.PI / 2 && off < half - Math.PI / 2 ? r : r * Math.sin(half - off));
    }));
    let best = 0.5;
    for (let f = 0.4; f <= 0.8; f += 0.02) if (gap(f * R) > gap(best * R) + 0.01) best = f;
    return best * R;
};
function spinnerPrims({ sectors }) {
    const n = sectors.length, wide = sectors.some(sec => sec.s || String(sec.label ?? '').length > 2), R = wide ? 64 : 52, cx = R + 8, cy = R + 16;
    const total = sectors.reduce((t, sec) => t + (sec.share ?? 1), 0), items = [], names = [];
    let a0 = -Math.PI / 2;
    sectors.forEach((sec, i) => {
        const a1 = a0 + (sec.share ?? 1) / total * 2 * Math.PI, am = (a0 + a1) / 2;
        items.push(poly([[cx, cy], ...ellipsePts(cx, cy, R, R, a0, a1, Math.max(16, Math.round((a1 - a0) * 14)))], { fill: PALETTE[sec.color] || (i % 2 ? 'tint' : 'gtint'), sw: 1.6 }));
        const size = wide ? 11 : n > 6 ? 11 : 14, has = sec.label != null && sec.label !== '';
        const d = wide ? roomiest(R, am, (a1 - a0) / 2, String(sec.label ?? '').length * size * 0.29 + 2, sec.s ? 12 : 6) : R * 0.62, [x, y] = [cx + d * Math.cos(am), cy + d * Math.sin(am) + 4];
        if (has) names.push(text(x, sec.s ? y - 6 : y, String(sec.label), { size, bold: true }));
        if (sec.s) names.push(lbl(x, has ? y + 7 : y, sec.s, { missing: sec.s === '?', size: 10.5 }));
        a0 = a1;
    });
    // pointer, over a small hub
    return fitPrims([...items, ...names, circle(cx, cy, 3, { fill: 'white', stroke: 'l', sw: 1 }), poly([[cx - 6, 2], [cx + 6, 2], [cx, 14]], { fill: 'l', stroke: 'l', sw: 1 })], 5);
}

// diagram: { type:'tree', first:[{l,p}], second:[[{l,p}…] per first branch], essential? }
// Three stages or more: { type:'tree', stages:[{ l, p, next:[…] }], products? } (renderers/diagramStats.js).
//   p: string like '1/2' or '?'  (rendered red when '?'). Leaves show combined outcome.
function treePrims({ first, second, stages, products }) {
    if (stages) return deepTreePrims({ stages, products });
    const items = [];
    const R = 11, x0 = 10, x1 = 130, x2 = 250, dy = 26;
    const leaves = second.flat().length;
    let leafIdx = 0;
    const rootY = (leaves - 1) * dy / 2 + 12;
    const edge = (ax, ay, bx, by, p) => {
        const dxx = bx - ax, dyy = by - ay, len = Math.hypot(dxx, dyy), ux = dxx / len, uy = dyy / len;
        const sx = ax + ux * (ax === x0 ? 4 : R), sy = ay + uy * (ax === x0 ? 4 : R);
        const ex = bx - ux * R, ey = by - uy * R;
        items.push(line([sx, sy], [ex, ey], { sw: 1.6 }));
        const mx = (sx + ex) / 2, my = (sy + ey) / 2;
        const isQ = p === '?';
        items.push(text(mx - 2, my + (uy < -0.05 ? -5 : uy > 0.05 ? 13 : -5), String(p), { size: 10, color: isQ ? 'm' : 'l', bold: isQ }));
    };
    items.push(circle(x0, rootY, 3.2, { fill: 'g', stroke: 'g', sw: 0 }));
    first.forEach((b1, i) => {
        const kids = second[i];
        const ys = kids.map(() => 12 + (leafIdx++) * dy);
        const y1 = (ys[0] + ys[ys.length - 1]) / 2;
        edge(x0, rootY, x1, y1, b1.p);
        items.push(circle(x1, y1, R, { fill: 'gtint', sw: 1.6 }), text(x1, y1 + 4, b1.l, { size: 11, bold: true }));
        kids.forEach((b2, j) => {
            edge(x1, y1, x2, ys[j], b2.p);
            items.push(circle(x2, ys[j], R, { fill: 'gtint', sw: 1.6 }), text(x2, ys[j] + 4, b2.l, { size: 11, bold: true }));
            items.push(text(x2 + R + 8, ys[j] + 4, `${b1.l}${b2.l}`, { anchor: 'start', size: 10, op: 0.8 }));
        });
    });
    return fitPrims(items, 6);
}

const rightMark = (vx, vy, ax, ay, bx, by, s = 7) =>
    path([[vx + ax * s, vy + ay * s], [vx + (ax + bx) * s, vy + (ay + by) * s], [vx + bx * s, vy + by * s]], { sw: 1.2 });

// diagram: { type:'scene', kind:'elevation'|'depression'|'drone'|'ladder'|'wire'|'ramp',
//            height, dist, angle?, missing:'angle'|'height'|'dist', unit? }
function scenePrims({ kind, height, dist, angle, missing, unit = 'm' }) {
    const items = [];
    const gy = 118, x0 = 44;
    // Drawn at its own angle, within the range that leaves room for the angle's label.
    const { theta, exact } = drawnAngle(Math.atan2(height, dist) * DEG, 15, 64);
    const { adj: W, opp: Hp } = fitRightTriangle(theta, 150, 100);
    const hLab = missing === 'height' ? { s: 'h = ?', color: 'm', bold: true } : { s: `h = ${height} ${unit}` };
    const dLab = missing === 'dist' ? { s: 'd = ?', color: 'm', bold: true } : { s: `d = ${dist} ${unit}` };
    const aLab = missing === 'angle' ? { s: '?', color: 'm', bold: true, size: 14 } : { s: `${angle}°` };
    const ground = (xa, xb) => items.push(line([xa, gy], [xb, gy], { stroke: 'l', sw: 1.4, op: 0.8 }));
    // Free-spot placement: each label takes the first candidate that clears every
    // stroke and every label already drawn (see freeSpot).
    const spotLabel = (s, o, cands) => {
        const at = freeSpot(cands, s, o.size, o.anchor || 'middle', obstaclesOf(items), 3);
        items.push(text(at.x, at.y, s, { anchor: 'middle', ...o, size: o.size }));
    };
    const angle_at = (vx, vy, dirA, dirB, r = Math.min(26, W * 0.4)) => {
        const arc = angArc(vx, vy, r, dirA, dirB);
        items.push(path(arc.pts, { sw: 1.5 }));
        const asz = aLab.size || 11;
        const cands = [];
        // inside the angle, on its bisector, outward from the arc (further out for a narrow angle)
        for (const d of [10, 14, 18, 24, 32, 42, 54, 68, 82, 96]) cands.push({ x: vx + (r + d) * Math.cos(arc.mid), y: vy + (r + d) * Math.sin(arc.mid) + centreBase(asz) });
        // narrow angle: beside the reference line, on either side of it
        const ux = dirA[0] / Math.hypot(...dirA);
        for (const dy of [14, -6]) for (const dd of [16, 26]) cands.push({ x: vx + ux * (r + dd), y: vy + dy });
        spotLabel(aLab.s, { size: asz, ...aLab }, cands);
    };
    const distLabel = (xa, xb) => spotLabel(dLab.s, { size: 10, ...dLab }, [16, 20, 24].map(d => ({ x: (xa + xb) / 2, y: gy + d })));
    // Height label beside the vertical side at x = ax (anchor start/end), nudged if needed.
    const hSide = (ax, anchor) => {
        const my = (gy + gy - Hp) / 2;
        const cands = [];
        for (const dx of [0, 6, 12]) for (const dy of [0, 10, -10]) cands.push({ x: ax + (anchor === 'end' ? -dx : dx), y: my + 4 + dy });
        spotLabel(hLab.s, { size: 10, anchor, ...hLab }, cands);
    };

    if (kind === 'elevation' || kind === 'ladder' || kind === 'ramp') {
        const O = [x0, gy], B = [x0 + W, gy], T = [x0 + W, gy - Hp];
        if (kind === 'ramp') items.push(poly([O, B, T], { fill: 'gtint' }));
        if (kind === 'elevation') items.push(poly([[B[0], gy], [B[0] + 18, gy], [B[0] + 18, T[1]], [B[0], T[1]]], { fill: 'tint' }));
        if (kind === 'ladder') items.push(poly([[B[0], gy], [B[0] + 12, gy], [B[0] + 12, T[1] - 8], [B[0], T[1] - 8]], { fill: 'tint' }));
        ground(x0 - 14, B[0] + (kind === 'ramp' ? 14 : 34));
        items.push(line(O, T, { sw: kind === 'ladder' ? 3 : 2.2 }));
        if (kind === 'ladder') for (const f of [0.25, 0.5, 0.75]) {
            const px = O[0] + (T[0] - O[0]) * f, py = O[1] + (T[1] - O[1]) * f, L = Math.hypot(T[0] - O[0], T[1] - O[1]);
            const nx = -(T[1] - O[1]) / L * 5, ny = (T[0] - O[0]) / L * 5;
            items.push(line([px - nx, py - ny], [px + nx, py + ny], { sw: 1.2 }));
        }
        if (kind === 'elevation') {   // observer
            items.push(circle(x0 - 9, gy - 17, 3.2, { fill: 'tint', sw: 1.4 }), line([x0 - 9, gy - 13.6], [x0 - 9, gy - 4], { sw: 1.5 }), line([x0 - 9, gy - 4], [x0 - 13, gy], { sw: 1.5 }), line([x0 - 9, gy - 4], [x0 - 5, gy], { sw: 1.5 }));
        }
        items.push(rightMark(B[0], gy, -1, 0, 0, -1));
        angle_at(O[0], O[1], [1, 0], [T[0] - O[0], T[1] - O[1]]);
        distLabel(O[0], B[0]);
        hSide(B[0] + (kind === 'ladder' ? 18 : kind === 'ramp' ? 8 : 24), 'start');
    } else if (kind === 'wire') {
        const T = [x0, gy - Hp], A = [x0 + W, gy];
        items.push(poly([[x0 - 4, gy], [x0 + 4, gy], [x0 + 4, T[1]], [x0 - 4, T[1]]], { fill: 'tint' }));
        ground(x0 - 20, A[0] + 16);
        items.push(line(T, A, { sw: 1.8 }), circle(A[0], A[1], 2.6, { fill: 'g', stroke: 'g', sw: 0 }));
        items.push(rightMark(x0 + 4, gy, 1, 0, 0, -1));
        angle_at(A[0], A[1], [-1, 0], [T[0] - A[0], T[1] - A[1]]);
        distLabel(x0, A[0]);
        hSide(x0 - 12, 'end');
    } else {   // depression / drone
        const T = [x0, gy - Hp], P = [x0 + W, gy];
        if (kind === 'depression') {
            items.push(poly([[x0 - 20, gy], [x0, gy], [x0, T[1]], [x0 - 20, T[1]]], { fill: 'tint' }));
        } else {
            items.push(line(T, [x0, gy], { dash: true, sw: 1.2, op: 0.8 }));
            items.push(line([T[0] - 9, T[1] - 4], [T[0] + 9, T[1] - 4], { sw: 1.8 }), circle(T[0], T[1], 4, { fill: 'tint', sw: 1.6 }), line([T[0] - 9, T[1] - 4], [T[0] - 9, T[1] - 8], { sw: 1.4 }), line([T[0] + 9, T[1] - 4], [T[0] + 9, T[1] - 8], { sw: 1.4 }));
        }
        ground(x0 - (kind === 'depression' ? 20 : 14), P[0] + 26);
        items.push(line([T[0], T[1]], [P[0] + 24, T[1]], { dash: true, sw: 1.2, op: 0.8 }));
        items.push(line(T, P, { sw: 2.2 }));
        if (kind === 'depression') {   // boat
            items.push(poly([[P[0] - 10, gy - 6], [P[0] + 10, gy - 6], [P[0] + 6, gy], [P[0] - 6, gy]], { fill: 'gtint' }), line([P[0], gy - 6], [P[0], gy - 15], { sw: 1.4 }));
        } else {
            items.push(circle(P[0], gy, 2.8, { fill: 'm', stroke: 'm', sw: 0 }));
        }
        items.push(rightMark(x0, gy, 1, 0, 0, -1));
        angle_at(T[0], T[1], [1, 0], [P[0] - T[0], P[1] - T[1]]);
        distLabel(x0, P[0]);
        hSide(x0 - (kind === 'depression' ? 26 : 8), 'end');
    }
    if (!exact) items.push(notToScale(x0 - 14, gy + 32));
    return fitPrims(items, 6);
}

const arrowUp = (x, y, len = 26) => [
    line([x, y], [x, y - len], { stroke: 'l', sw: 1.6, op: 0.9 }),
    poly([[x - 3.5, y - len + 6], [x + 3.5, y - len + 6], [x, y - len - 1]], { fill: 'l', stroke: 'l', sw: 1 }),
    text(x, y - len - 6, 'N', { size: 10, bold: true }),
];

// diagram: { type:'bearing', legs:[{bearing, dist?, missingBearing?, missingDist?}], names?:['A','B',…],
//            unit?:'km', ask?:'east'|'west'|'north'|'south' (single leg: draw & label that component's axis),
//            closing?:true (dashed return leg with "?" distance), back?:true (mark bearing of start from last point) }
function bearingPrims({ legs, names = ['A', 'B', 'C', 'D'], unit = 'km', ask, closing, back }) {
    const items = [];
    const rad = (b) => (b * Math.PI) / 180;
    const P = [[0, 0]];
    for (const l of legs) {
        const d = l.dist || 60;
        const q = P[P.length - 1];
        P.push([q[0] + d * Math.sin(rad(l.bearing)), q[1] - d * Math.cos(rad(l.bearing))]);
    }
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    const sc = Math.min(w > 1e-6 ? 150 / w : Infinity, h > 1e-6 ? 76 / h : Infinity, 3);
    const ox = -Math.min(...xs) * sc + 50, oy = -Math.min(...ys) * sc + 56;
    const Q = P.map(([x, y]) => [x * sc + ox, y * sc + oy]);
    const nm = (i) => names[i] || String.fromCharCode(65 + i);
    const cen = [Q.reduce((a, q) => a + q[0], 0) / Q.length, Q.reduce((a, q) => a + q[1], 0) / Q.length];

    let askLabel = null;
    if (ask) {   // right-triangle components of a single leg: east/west is the horizontal part, north/south the vertical
        const [a, b] = [Q[0], Q[1]];
        const corner = [a[0], b[1]];
        items.push(line(a, corner, { dash: true, sw: 1.3, op: 0.8 }), line(corner, b, { dash: true, sw: 1.3, op: 0.8 }));
        // the "?" label is placed after the legs and north arrows are drawn (see below)
        const cands = [];
        if (ask === 'east' || ask === 'west') {
            const y0 = a[1] < b[1] ? corner[1] + 14 : corner[1] - 6;
            for (const dy of [0, 8, -8, 16, -16]) cands.push({ x: (corner[0] + b[0]) / 2, y: y0 + dy, anchor: 'middle' });
        } else {
            const anc = b[0] < a[0] ? 'start' : 'end', x0 = b[0] < a[0] ? a[0] + 6 : a[0] - 6;
            for (const dx of [0, 8, 16]) for (const dy of [0, 10, -10]) cands.push({ x: x0 + (anc === 'start' ? dx : -dx), y: (a[1] + corner[1]) / 2 + 4 + dy, anchor: anc });
        }
        askLabel = { cands };
    }
    // A North arrow that would lie along a line is nudged 9 units to the left, so it
    // does not merge with the stroke: a leg leaving the vertex due north (bearing 0),
    // a leg arriving from due north (bearing 180), or the dashed "north" component
    // of a north ask at the first vertex. The left side keeps the names clear.
    const nearBearing = (b, t) => { const d = Math.abs(b - t) % 360; return Math.min(d, 360 - d) <= 4; };
    const northDx = (v) => {
        if (v < legs.length && nearBearing(legs[v].bearing, 0)) return -9;
        if (v > 0 && nearBearing(legs[v - 1].bearing, 180)) return -9;
        if (v === 0 && ask === 'north') return -9;
        return 0;
    };
    // Pass 1: the strokes. Every leg, North arrow and bearing arc is drawn before
    // any label, so each label below is placed against the whole drawing.
    for (let i = 0; i < legs.length; i++) {
        const a = Q[i], b = Q[i + 1];
        items.push(line(a, b, { sw: 2.2 }));
        items.push(...arrowUp(a[0] + northDx(i), a[1], 28));
        const arc = ellipsePts(a[0], a[1], 17, 17, -Math.PI / 2, -Math.PI / 2 + rad(legs[i].bearing), 22);
        items.push(path(arc, { sw: 1.4 }));
    }
    if (closing) items.push(line(Q[Q.length - 1], Q[0], { dash: true, sw: 1.6, op: 0.9 }));
    let backArc = null;
    if (back) {   // "bearing of the start from the end": North arrow + unknown arc at the last point
        const a = Q[Q.length - 1], b = Q[0];
        items.push(...arrowUp(a[0] + northDx(legs.length), a[1], 28));
        items.push(line(a, b, { dash: true, sw: 1.6, op: 0.9 }));
        const ang = Math.atan2(b[0] - a[0], -(b[1] - a[1]));   // clockwise from north
        const bt = ((ang % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        items.push(path(ellipsePts(a[0], a[1], 17, 17, -Math.PI / 2, -Math.PI / 2 + bt, 26), { sw: 1.4, stroke: 'm' }));
        backArc = { a, am: -Math.PI / 2 + bt / 2 };
    }

    // Spots beside the segment P→Q: at fractions `ts` along it, on either side,
    // pushed out by each offset. The first fraction is the middle, as before.
    const sideSpots = (P, Q2, offs, ts) => {
        const dx = Q2[0] - P[0], dy = Q2[1] - P[1];
        const L = Math.hypot(dx, dy) || 1;
        const nx = dy / L, ny = -dx / L;     // left normal
        const out = [];
        for (const t of ts) for (const off of offs) for (const sd of [1, -1]) {
            out.push({ x: P[0] + dx * t + nx * off * sd, y: P[1] + dy * t + ny * off * sd + centreBase(10), anchor: 'middle' });
        }
        return out;
    };
    // Pass 2: the labels. Each takes the first clear spot (freeSpot): not on a
    // stroke, an arrow or an arc, and not on another label. The author's usual
    // spot is tried first, so a clear diagram is drawn as before.
    // Spots on rings round `c` at angle `ang`, each with the anchor that keeps the text off the stroke.
    const spotsAround = (c, ang, radii, dy) => {
        const out = [];
        for (const r of radii) for (const da of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6]) {
            const t = ang + da, cx = Math.cos(t);
            const anchor = cx > 0.35 ? 'start' : cx < -0.35 ? 'end' : 'middle';
            const dx = anchor === 'start' ? 3 : anchor === 'end' ? -3 : 0;
            out.push({ x: c[0] + r * cx + dx, y: c[1] + r * Math.sin(t) + dy, anchor });
        }
        return out;
    };
    for (let i = 0; i < legs.length; i++) {
        const a = Q[i];
        const am = -Math.PI / 2 + rad(legs[i].bearing) / 2;
        const bl = legs[i].missingBearing ? { s: '?', color: 'm', bold: true } : { s: `${String(legs[i].bearing).padStart(3, '0')}°` };
        // Small bearings put the label right beside the North arrow's "N": start it clear of the arrow.
        const bAnchor = legs[i].bearing < 70 ? 'start' : legs[i].bearing > 290 ? 'end' : 'middle';
        const usual = { x: a[0] + 33 * Math.cos(am) + (bAnchor === 'start' ? 3 : bAnchor === 'end' ? -3 : 0), y: a[1] + 33 * Math.sin(am) + 4, anchor: bAnchor };
        // Between North and the leg first; when the wedge is too narrow for the text
        // (a bearing near North or near the leg), the far side of the leg or of North.
        const legAng = -Math.PI / 2 + rad(legs[i].bearing);
        const beyond = [legAng + 0.45, legAng + 0.9, -Math.PI / 2 - 0.45].flatMap(t => spotsAround(a, t, [34, 42], 4));
        const at = freeSpot([usual, ...spotsAround(a, am, [33, 38, 29, 44, 50], 4), ...beyond], bl.s, 10, bAnchor, obstaclesOf(items));
        items.push(text(at.x, at.y, bl.s, { size: 10, ...bl, anchor: at.anchor ?? bAnchor }));
    }
    for (let i = 0; i < legs.length; i++) {
        if (!(legs[i].dist != null || legs[i].missingDist)) continue;
        const a = Q[i], b = Q[i + 1];
        const dl = legs[i].missingDist ? { s: '? ' + unit, color: 'm', bold: true } : { s: `${legs[i].dist} ${unit}` };
        // The distance goes on whichever side of the leg is clear of strokes and
        // labels, pushed out until its text clears the leg (LABEL_GAP); the middle
        // of the leg first, then nearer its ends.
        const cands = sideSpots(a, b, [14, 18, 22, 26, 30, 36, 42, 48, 56, 64], [0.5, 0.35, 0.65, 0.2, 0.8]);
        const at = freeSpot(cands, dl.s, 10, 'middle', obstaclesOf(items));
        items.push(text(at.x, at.y, dl.s, { size: 10, ...dl }));
    }
    if (closing) {
        const a = Q[Q.length - 1], b = Q[0];
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        const cands = [{ x: mx, y: my + (my >= cen[1] ? 14 : -6), anchor: 'middle' }, ...sideSpots(a, b, [10, 14, 18, 22, 26, 30], [0.5, 0.35, 0.65, 0.2, 0.8])];
        const at = freeSpot(cands, '? ' + unit, 10, 'middle', obstaclesOf(items));
        items.push(text(at.x, at.y, '? ' + unit, { size: 10, color: 'm', bold: true, anchor: 'middle' }));
    }
    if (backArc) {
        const { a, am } = backArc;
        const usual = { x: a[0] + 33 * Math.cos(am), y: a[1] + 33 * Math.sin(am) + 4, anchor: 'middle' };
        const at = freeSpot([usual, ...spotsAround(a, am, [33, 38, 29, 44], 4)], '?', 12, 'middle', obstaclesOf(items));
        items.push(text(at.x, at.y, '?', { size: 12, color: 'm', bold: true, anchor: at.anchor ?? 'middle' }));
    }
    if (askLabel) {
        const at = freeSpot(askLabel.cands, '? ' + unit, 10, askLabel.cands[0].anchor, obstaclesOf(items));
        items.push(text(at.x, at.y, '? ' + unit, { size: 10, color: 'm', bold: true, anchor: askLabel.cands[0].anchor }));
    }
    // Vertex dots and names; each name takes the free spot (of 8) furthest from lines, arrows and labels.
    // Each name goes to the first clear spot on rings round its vertex, tried in
    // order of how far it lies from the direction away from the vertex's legs.
    const ring = [];
    for (let k = 0; k < 16; k++) for (const r of [18, 24, 30, 36, 42, 48]) ring.push({ k, r, d: [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)] });
    const segsAt = (i) => {
        const out = [];
        if (i > 0) out.push([Q[i - 1], Q[i]]);
        if (i < Q.length - 1) out.push([Q[i], Q[i + 1]]);
        if ((back || closing) && (i === 0 || i === Q.length - 1)) out.push([Q[Q.length - 1], Q[0]]);
        return out;
    };
    Q.forEach((q, i) => {
        items.push(circle(q[0], q[1], 3.2, { fill: 'g', stroke: 'g', sw: 0 }));
        let sx = 0, sy = 0;
        for (const [a, b] of segsAt(i)) {
            const o = a === q ? b : a;
            const L = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1;
            sx += (o[0] - q[0]) / L; sy += (o[1] - q[1]) / L;
        }
        const away = Math.hypot(sx, sy) < 1e-6 ? [0, 1] : [-sx / Math.hypot(sx, sy), -sy / Math.hypot(sx, sy)];
        const order = ring.map(c => ({ ...c, pref: c.d[0] * away[0] + c.d[1] * away[1] }))
            .sort((p, r) => r.pref - p.pref || p.r - r.r);
        const cands = order.map(c => ({ x: q[0] + c.d[0] * c.r, y: q[1] + c.d[1] * c.r + centreBase(12) }));
        const at = freeSpot(cands, nm(i), 12, 'middle', obstaclesOf(items));
        items.push(text(at.x, at.y, nm(i), { size: 12, bold: true }));
    });
    return fitPrims(items, 6);
}

// diagram: { type:'cuboid-diag', l, w, h, unit?, find:'angle', angle? }
// baseDiag: when the clue gives the base diagonal (not the base edges), that diagonal is
// labelled and the two base edges are left unlabelled, so the figure matches the question.
function cuboidDiagPrims({ l, w, h, unit = 'cm', angle, baseDiag }) {
    const items = [];
    const Lp = 96, Hp = Math.max(40, Math.min(80, Lp * (h / l))), k = Math.max(0.6, Math.min(1.1, w / l));
    const dx = 36 * k, dy = 22 * k, x = 16, yb = 128;
    const FTL = [x, yb - Hp], FTR = [x + Lp, yb - Hp], FBR = [x + Lp, yb], FBL = [x, yb];
    const BTL = [x + dx, yb - Hp - dy], BTR = [x + Lp + dx, yb - Hp - dy];
    const BBR = [x + Lp + dx, yb - dy], BBL = [x + dx, yb - dy];
    items.push(line(BBL, BTL, { dash: true, op: 0.5 }), line(BBL, BBR, { dash: true, op: 0.5 }), line(BBL, FBL, { dash: true, op: 0.5 }));
    items.push(poly([FTL, FTR, FBR, FBL]), poly([FTL, FTR, BTR, BTL]), poly([FTR, FBR, BBR, BTR]));
    // base diagonal and body diagonal from the front-bottom-left corner
    items.push(line(FBL, BBR, { dash: true, sw: 1.6, stroke: 'l', op: 0.8 }));
    items.push(line(BBR, BTR, { dash: true, sw: 1.6, stroke: 'l', op: 0.8 }));
    items.push(line(FBL, BTR, { sw: 2.4, stroke: 'm' }));
    const arc = angArc(FBL[0], FBL[1], 26, [BBR[0] - FBL[0], BBR[1] - FBL[1]], [BTR[0] - FBL[0], BTR[1] - FBL[1]]);
    items.push(path(arc.pts, { sw: 1.6, stroke: 'm' }));
    const al = angle != null ? { s: `${angle}°` } : { s: '?', color: 'm', bold: true };
    // angle label on the bisector, pushed outward until it clears the diagonals
    const acands = [];
    for (const r of [36, 42, 48, 56, 64]) acands.push({ x: FBL[0] + r * Math.cos(arc.mid), y: FBL[1] + r * Math.sin(arc.mid) + centreBase(11) });
    const aAt = freeSpot(acands, al.s, 11, 'middle', obstaclesOf(items));
    items.push(text(aAt.x, aAt.y, al.s, { size: 11, ...al }));
    items.push(text(x - 6, yb - Hp / 2 + 4, `${h} ${unit}`, { anchor: 'end', size: 10 }));
    if (baseDiag != null) {
        // Just above the base diagonal (between it and the body diagonal), clear of the angle label;
        // below it the gap to the front edge is too thin.
        const s = `${baseDiag} ${unit}`;
        const L = Math.hypot(BBR[0] - FBL[0], BBR[1] - FBL[1]), nx = (BBR[1] - FBL[1]) / L, ny = -(BBR[0] - FBL[0]) / L;
        const cands = [];
        for (const t of [0.55, 0.65, 0.45, 0.75]) for (const d of [9, 12, 16]) {
            const mx = FBL[0] + (BBR[0] - FBL[0]) * t, my = FBL[1] + (BBR[1] - FBL[1]) * t;
            cands.push({ x: mx + nx * d, y: my + ny * d + centreBase(10) });
        }
        const at = freeSpot(cands, s, 10, 'middle', obstaclesOf(items));
        items.push(text(at.x, at.y, s, { size: 10 }));
    } else {
        items.push(text((FBL[0] + FBR[0]) / 2, yb + 14, `${l} ${unit}`, { size: 10 }));
        items.push(text((FBR[0] + BBR[0]) / 2 + 8, (FBR[1] + BBR[1]) / 2 + 14, `${w} ${unit}`, { anchor: 'start', size: 10 }));
    }
    return fitPrims(items, 6);
}

// ─── Graphs, similar / congruent figures, clocks, fraction models ────────────

// Equal-scale Cartesian plane with a unit grid, axes through the origin and
// integer tick labels. Returns items + mappers.
function cartesian({ xMin, xMax, yMin, yMax, W = 250, H = 200, labelEvery, lines = [] }) {
    const m = 14;
    // 8 px are kept free above and below the plot for the edge numbers.
    const sc = Math.min((W - 2 * m) / (xMax - xMin), (H - 2 * m - 8) / (yMax - yMin));
    const dw = (xMax - xMin) * sc, dh = (yMax - yMin) * sc;
    const px0 = m + (W - 2 * m - dw) / 2, py0 = m + 4 + (H - 2 * m - 8 - dh) / 2;
    const px1 = px0 + dw, py1 = py0 + dh;
    const X = (v) => px0 + (v - xMin) * sc, Y = (v) => py1 - (v - yMin) * sc;
    const span = Math.max(xMax - xMin, yMax - yMin);
    const lab = labelEvery || (span <= 14 ? 1 : span <= 28 ? 2 : 5);
    // An axis is drawn (with its arrow and name) only where it really passes through 0.
    // When (0, 0) is off the grid, the plot's border is not an axis: it stays a plain frame,
    // so it is never mistaken for one.
    const hasXAxis = yMin <= 0 && yMax >= 0, hasYAxis = xMin <= 0 && xMax >= 0;
    const ax = hasYAxis ? X(0) : px0, ay = hasXAxis ? Y(0) : py1;

    // Number labels first. A grid line must not run through a number, so each grid
    // line is cut where a number sits. A number on a window edge moves just inside
    // (x) or just outside (y) the frame, so no frame edge runs through it.
    const ink = (s, size, x, y, anchor) => {
        const w = String(s).length * size * 0.56;
        const x0 = anchor === 'end' ? x - w : anchor === 'start' ? x : x - w / 2;
        return { x0, x1: x0 + w, y0: y - size * 0.72, y1: y };
    };
    // The plotted lines, sampled finely, so a number is never placed where a line crosses it.
    const plotted = [];
    for (const ln of lines) for (let i = 0; i <= 240; i++) {
        const x = xMin + (xMax - xMin) * (i / 240);
        plotted.push([X(x), Y(ln.m * x + ln.c)]);
    }
    const crossesLine = (b) => plotted.some(([px, py]) => px > b.x0 - 2 && px < b.x1 + 2 && py > b.y0 - 2 && py < b.y1 + 2);
    // The first candidate spot that no plotted line crosses; the first one when none is clear.
    const pickSpot = (cands) => cands.find(c => !crossesLine(c.box)) || cands[0];
    const xTicks = [], yTicks = [];
    for (let v = Math.ceil(xMin); v <= xMax; v++) if (v !== 0 && v % lab === 0) {
        const anchor = Math.abs(v - xMin) < 1e-9 ? 'start' : Math.abs(v - xMax) < 1e-9 ? 'end' : 'middle';
        const at = (y) => {
            const x = anchor === 'start' ? X(v) + 2 : anchor === 'end' ? X(v) - 2 : X(v);
            return { s: String(v), x, y, anchor, box: ink(String(v), 8.5, x, y, anchor) };
        };
        xTicks.push(pickSpot([at(ay + 11), at(ay - 5)]));   // below the x-axis, else above it
    }
    for (let v = Math.ceil(yMin); v <= yMax; v++) if (v !== 0 && v % lab === 0) {
        const y = Math.abs(v - yMax) < 1e-9 ? Y(v) - 1.5 : Math.abs(v - yMin) < 1e-9 ? Y(v) + 8 : Y(v) + 3;
        const at = (x, anchor) => ({ s: String(v), x, y, anchor, box: ink(String(v), 8.5, x, y, anchor) });
        yTicks.push(pickSpot([at(ax - 4, 'end'), at(ax + 4, 'start')]));   // left of the y-axis, else right of it
    }
    // A number on the window's edge has been moved inside the frame: where the scale is tight it
    // meets the next number ("-6" ran into "-5"), so the edge number is left out.
    const meets = (a, b) => a.x0 < b.x1 + 1.5 && b.x0 < a.x1 + 1.5 && a.y0 < b.y1 + 1 && b.y0 < a.y1 + 1;
    const edgeCheck = (ticks, lo, hi) => ticks.filter(t =>
        !(Math.abs(+t.s - lo) < 1e-9 || Math.abs(+t.s - hi) < 1e-9) || !ticks.some(o => o !== t && meets(o.box, t.box)));
    const xNums = edgeCheck(xTicks, xMin, xMax), yNums = edgeCheck(yTicks, yMin, yMax).filter(t => !xNums.some(o => meets(o.box, t.box)));
    // The parts of [a0, a1] that no cut covers.
    const keepOutside = (a0, a1, cuts) => {
        const out = []; let from = a0;
        for (const [c0, c1] of cuts.sort((p, q) => p[0] - q[0])) {
            if (c0 > from) out.push([from, Math.min(c0, a1)]);
            from = Math.max(from, c1);
        }
        if (from < a1) out.push([from, a1]);
        return out.filter(([p, q]) => q - p > 0.01);
    };

    // Every number's box, for both kinds of grid line.
    const numbers = [...xNums, ...yNums].map(t => t.box);
    const items = [poly([[px0, py0], [px1, py0], [px1, py1], [px0, py1]], { fill: 'none', stroke: 'f', sw: 1 })];
    for (let v = Math.ceil(xMin); v <= xMax; v++) if (v !== 0) {
        const cuts = numbers.filter(b => b.x0 < X(v) && X(v) < b.x1).map(b => [b.y0 - 1, b.y1 + 1]);
        for (const [y0, y1] of keepOutside(py0, py1, cuts)) items.push(line([X(v), y0], [X(v), y1], { stroke: 'f', sw: v % lab === 0 ? 0.9 : 0.5 }));
    }
    for (let v = Math.ceil(yMin); v <= yMax; v++) if (v !== 0) {
        const cuts = numbers.filter(b => b.y0 < Y(v) && Y(v) < b.y1).map(b => [b.x0 - 1, b.x1 + 1]);
        for (const [x0, x1] of keepOutside(px0, px1, cuts)) items.push(line([x0, Y(v)], [x1, Y(v)], { stroke: 'f', sw: v % lab === 0 ? 0.9 : 0.5 }));
    }
    if (hasXAxis) {
        items.push(line([px0, ay], [px1, ay], { stroke: 'l', sw: 1.4, op: 0.85 }));
        items.push(poly([[px1 + 1, ay], [px1 - 5, ay - 3], [px1 - 5, ay + 3]], { fill: 'l', stroke: 'l', sw: 0.5 }));
        items.push(text(px1 + 6, ay + 4, 'x', { size: 10, anchor: 'start' }));   // past the arrow tip
    }
    if (hasYAxis) {
        items.push(line([ax, py0], [ax, py1], { stroke: 'l', sw: 1.4, op: 0.85 }));
        items.push(poly([[ax, py0 - 1], [ax - 3, py0 + 5], [ax + 3, py0 + 5]], { fill: 'l', stroke: 'l', sw: 0.5 }));
        items.push(text(ax, py0 - 9, 'y', { size: 10, anchor: 'middle' }));      // above the top arrow and its number
    }
    for (const t of xNums) items.push(text(t.x, t.y, t.s, { size: 8.5, op: 0.85, anchor: t.anchor }));
    for (const t of yNums) items.push(text(t.x, t.y, t.s, { size: 8.5, op: 0.85, anchor: t.anchor }));
    return { items, X, Y, px0, px1, py0, py1, sc };
}

// diagram: { type:'line-graph', xMin,xMax,yMin,yMax, lines:[{m,c,label?,color?}], points:[[x,y,label?]], essential? }
//   point label: undefined → none; '?' → red question mark; 'coords' → "(x, y)"; any other string as is.
const toward = (p, q, d) => { const k = d / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
function lineGraphPrims({ xMin = -6, xMax = 6, yMin = -6, yMax = 6, lines = [], points = [] }) {
    const f = cartesian({ xMin, xMax, yMin, yMax, lines });
    const items = [...f.items];
    // Every line is drawn before any label is placed, so a label is kept clear of all of them.
    const drawn = lines.map(ln => {
        const seg = clipSeg(f.X(xMin), f.Y(ln.m * xMin + ln.c), f.X(xMax), f.Y(ln.m * xMax + ln.c), f.px0, f.py0, f.px1, f.py1);
        // Each end has an arrow, since the line goes on. A second line is dashed, so that two lines are told apart.
        const color = ln.color === 'm' ? 'm' : 'g', dash = ln.dash ?? (lines.length > 1 && lines.indexOf(ln) === 1 && lines.every(l => l.dash == null));
        if (seg) { const [p, q] = seg; items.push(path([toward(p, q, 5), toward(q, p, 5)], { stroke: color, sw: 2.2, dash }), arrowHead(q, p, { size: 6.5, color }), arrowHead(p, q, { size: 6.5, color })); }
        return { ln, seg };
    });
    // Labels cut the grid where they sit (knockOutGrid, as on the number plane), so grid lines are
    // not obstacles: a label is kept clear of the drawn lines, axes and points only.
    const labelBoxes = [];
    const lineDist = (seg, x, y) => {
        const dx = seg[1][0] - seg[0][0], dy = seg[1][1] - seg[0][1];
        const t = Math.max(0, Math.min(1, ((x - seg[0][0]) * dx + (y - seg[0][1]) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(x - seg[0][0] - t * dx, y - seg[0][1] - t * dy);
    };
    // A label belongs to the line it is nearest to: true when that is its own line, clearly.
    const byOwnLine = (seg, s, c) => {
        const b = labelBox(s, 10, c.x, c.y, c.anchor), mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
        const own = lineDist(seg, mx, my);
        return drawn.every(o => !o.seg || o.seg === seg || lineDist(o.seg, mx, my) > own * 1.4);
    };
    const strokeObstacles = () => obstaclesOf(items.filter(it => !isGridLine(it)));
    drawn.forEach(({ ln, seg }) => {
        if (!seg || !ln.label) return;
        // Spots along the clipped line, from its top end inwards and from its bottom end: each
        // above the stroke first, then below. A spot must stay inside the frame's margin so the
        // canvas does not grow; the first one that clears the strokes and labels is used.
        const cands = [];
        for (const t of [1, 0.85, 0.7, 0.55, 0.4, 0.15, 0]) {
            const px = seg[0][0] + (seg[1][0] - seg[0][0]) * t, py = seg[0][1] + (seg[1][1] - seg[0][1]) * t;
            const r = px > (f.px0 + f.px1) / 2, an = r ? 'end' : 'start', ddx = r ? -4 : 4;
            cands.push({ x: px + ddx, y: py - 6, anchor: an }, { x: px + ddx, y: py + (ln.m > 0 ? 14 : 16), anchor: an });
        }
        const inFrame = cands.filter(c => c.y >= f.py0 - 12 && c.y <= f.py1 + 2 && byOwnLine(seg, ln.label, c));
        const ob = strokeObstacles();
        let at = freeSpot(inFrame.length ? inFrame : [cands[0]], ln.label, 10, cands[0].anchor, ob);
        if (!clearSpot(at, ln.label, 10, ob, labelBoxes)) {
            // No spot beside the line is clear (a steep line among others): the nearest clear spot in
            // the frame, with a 2-unit clearance from strokes, so the label still names its line.
            const along = [];
            for (let t = 0; t <= 1; t += 0.02) along.push([seg[0][0] + (seg[1][0] - seg[0][0]) * t, seg[0][1] + (seg[1][1] - seg[0][1]) * t]);
            const grid = [];
            for (let x = f.px0 + 4; x <= f.px1 - 4; x += 3) for (let y = f.py0 + 10; y <= f.py1 - 2; y += 3) {
                for (const anchor of ['start', 'end']) {
                    const d = Math.min(...along.map(([qx, qy]) => Math.hypot(qx - x, qy - y)));
                    grid.push({ x, y, anchor, d });
                }
            }
            grid.sort((a, b) => a.d - b.d);
            const clear = grid.filter(c => clearSpot(c, ln.label, 10, ob, labelBoxes, 1));
            let found = clear.find(c => byOwnLine(seg, ln.label, c)) || clear[0];
            if (!found) {
                // Still none: the label may reach just outside the frame, and the canvas grows to take it.
                const outside = [];
                for (let x = f.px0 - 60; x <= f.px1 + 8; x += 3) for (let y = f.py0 - 8; y <= f.py1 + 8; y += 3) {
                    for (const anchor of ['start', 'end']) outside.push({ x, y, anchor, d: Math.min(...along.map(([qx, qy]) => Math.hypot(qx - x, qy - y))) });
                }
                outside.sort((a, b) => a.d - b.d);
                found = outside.find(c => clearSpot(c, ln.label, 10, ob, labelBoxes, 1));
            }
            if (found) at = found;
        }
        labelBoxes.push(labelBox(ln.label, 10, at.x, at.y, at.anchor));
        items.push(text(at.x, at.y, ln.label, { anchor: at.anchor, size: 10, bold: true, color: ln.color === 'm' ? 'm' : 'g' }));
    });
    for (const [x, y, lb] of points) {
        items.push(circle(f.X(x), f.Y(y), 3.6, { fill: 'm', stroke: 'm', sw: 0 }));
        if (lb == null) continue;
        const s = lb === 'coords' ? `(${x}, ${y})` : lb;
        const isQ = lb === '?';
        const rising = lines.length ? lines[0].m > 0 : true;
        const sz = isQ ? 13 : 10, px = f.X(x), py = f.Y(y);
        const around = [];                               // nearest first
        for (let dx = -40; dx <= 40; dx += 4) for (let dy = -36; dy <= 44; dy += 4) around.push({ x: px + dx, y: py + dy, anchor: 'middle', d: Math.hypot(dx / 2, dy - 3) });
        around.sort((a, b) => a.d - b.d);
        // default spot first (right of the point), then the other three quadrants, then anywhere clear beside it
        const cands = [
            { x: px + 8, y: py + (isQ || !rising ? -7 : 15), anchor: 'start' },
            { x: px - 8, y: py + (isQ || !rising ? -7 : 15), anchor: 'end' },
            { x: px + 8, y: py + 15, anchor: 'start' },
            { x: px - 8, y: py - 7, anchor: 'end' },
            ...around,
        ];
        const ob = strokeObstacles();
        const pick = cands.find(c => {
            const box = labelBox(s, sz, c.x, c.y, c.anchor);
            return !ob.segs.some(([a, b]) => segNearBox(box, a, b, 2)) && !ob.boxes.some(o => o.x0 < box.x1 + 2 && o.x1 > box.x0 - 2 && o.y0 < box.y1 + 2 && o.y1 > box.y0 - 2);
        }) || cands[0];
        labelBoxes.push(labelBox(s, sz, pick.x, pick.y, pick.anchor));
        items.push(text(pick.x, pick.y, s, { anchor: pick.anchor, size: sz, bold: true, color: 'm' }));
    }
    return fitPrims(knockOutGrid(items, labelBoxes), 4);
}

// Triangle vertices from side lengths (base AB, then BC, CA), scaled so the base is `base` px.
function triPts(sa, sb, sc, base, x0, yBase) {
    const k = base / sa;
    const cx = (sa * sa + sc * sc - sb * sb) / (2 * sa), cy = Math.sqrt(Math.max(1e-6, sc * sc - cx * cx));
    return [[x0, yBase], [x0 + base, yBase], [x0 + cx * k, yBase - cy * k]];
}
const tick = (a, b, n, size = 4) => {   // n tick marks across the midpoint of segment ab
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = -uy, ny = ux, out = [];
    for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * 4;
        out.push(line([mx + ux * o - nx * size, my + uy * o - ny * size], [mx + ux * o + nx * size, my + uy * o + ny * size], { sw: 1.5 }));
    }
    return out;
};
function angleMarks(P, vi, n, r = 12) {   // n concentric arcs at vertex vi of triangle P
    const v = P[vi], p = P[(vi + 1) % 3], q = P[(vi + 2) % 3], out = [];
    for (let i = 0; i < n; i++) out.push(path(angArc(v[0], v[1], r + i * 4, [p[0] - v[0], p[1] - v[1]], [q[0] - v[0], q[1] - v[1]]).pts, { sw: 1.4 }));
    return out;
}
// diagram: { type:'similar', small:['6 cm','8 cm',''], big:['12 cm','?',''] , essential? }
//   Corresponding vertices carry matching 1/2/3 angle arcs; side labels are for AB, BC, CA.
//   The triangles take their shape and relative size from the lengths given.
function similarPrims({ small = [], big = [] }) {
    const items = [];
    const len = (s) => { const v = parseFloat(s); return v > 0 ? v : null; };
    const pair = [0, 1, 2].find(i => len(small[i]) && len(big[i]));
    const k = pair === undefined ? 1.9 : len(big[pair]) / len(small[pair]);
    const given = [0, 1, 2].map(i => len(small[i]) ?? (len(big[i]) && len(big[i]) / k));
    const [c, a, b] = given.map(v => v || null);          // AB, BC, CA
    const angs = solveAngles({ a, b, c }, {});
    const shape = angs && Math.min(...angs) >= 28 && given.filter(Boolean).length > 1 ? angs : [57, 44, 79];
    const yB = 130, r = Math.max(0.5, Math.min(0.78, 1 / k));       // the smaller one's drawn size
    const T1 = trianglePts(shape, 130 * r, 100 * r, 10, yB);
    const T2 = trianglePts(shape, 130, 100, Math.max(...T1.map(p => p[0])) + 44, yB);
    for (const [T, labels] of [[T1, small], [T2, big]]) {
        items.push(poly(T, { fill: T === T1 ? 'gtint' : 'tint' }));
        const cen = centroid(T);
        for (let v = 0; v < 3; v++) items.push(...angleMarks(T, v, v + 1, T === T1 ? 9 : 12));
        for (let i = 0; i < 3; i++) if (labels[i]) {
            const isQ = /^\?/.test(labels[i]), at = sideLabelAt(T[i], T[(i + 1) % 3], cen, labels[i], 10);
            items.push(text(at.x, at.y, labels[i], { size: 10, bold: isQ, color: isQ ? 'm' : 'l' }));
        }
    }
    return fitPrims(items, 6);
}

// diagram: { type:'congruent', test:'SSS'|'SAS'|'AAS'|'RHS', names?:['ABC','DEF'] }
// names: the clue's triangle names, lettered at corresponding vertices (letter i of each name
// on vertex i), so a clue that names CDE and HIJ shows those letters.
function congruentPrims({ test, names }) {
    const items = [];
    const shape = test === 'RHS' ? [3, 5, 4] : [6, 5, 4];   // RHS: right angle at B (3² + 4² = 5²)
    const make = (x0, mirror) => {
        // RHS: legs along the axes, right angle at vertex 0 (3-4-5 proportions)
        let T = test === 'RHS' ? [[x0 + 104, 128], [x0 + 104, 128 - 78], [x0, 128]] : triPts(shape[0], shape[1], shape[2], 112, x0, 128);
        if (mirror) { const cx = x0 + 56; T = T.map(([x, y]) => [2 * cx - x, y]); }
        return T;
    };
    for (const [x0, mirror] of [[8, false], [names ? 180 : 150, true]]) {   // room for the letters between them
        const T = make(x0, mirror);
        items.push(poly(T, { fill: mirror ? 'tint' : 'gtint' }));
        if (test === 'SSS') { items.push(...tick(T[0], T[1], 1), ...tick(T[1], T[2], 2), ...tick(T[2], T[0], 3)); }
        if (test === 'SAS') { items.push(...tick(T[0], T[1], 1), ...tick(T[1], T[2], 2), ...angleMarks(T, 1, 1, 13)); }
        if (test === 'AAS') { items.push(...angleMarks(T, 0, 1, 13), ...angleMarks(T, 1, 2, 11), ...tick(T[1], T[2], 1)); }
        if (test === 'RHS') {
            const v = T[0], a = T[1], b = T[2];
            const la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
            items.push(rightMark(v[0], v[1], (a[0] - v[0]) / la, (a[1] - v[1]) / la, (b[0] - v[0]) / lb, (b[1] - v[1]) / lb, 9),
                ...tick(T[1], T[2], 1), ...tick(T[0], T[2], 2));
        }
        const name = names?.[mirror ? 1 : 0];
        if (name) {
            const gx = (T[0][0] + T[1][0] + T[2][0]) / 3, gy = (T[0][1] + T[1][1] + T[2][1]) / 3;
            T.forEach(([vx, vy], i) => {
                const L = Math.hypot(vx - gx, vy - gy) || 1;
                items.push(text(vx + (vx - gx) / L * 11, vy + (vy - gy) / L * 11 + centreBase(11), name[i], { size: 11, bold: true }));
            });
        }
    }
    return fitPrims(items, 6);
}

// diagram: { type:'quad-angles', angles:[a,b,c,d|'?'], labels? } — a generic quadrilateral with its interior angles labelled.
// `labels` writes the angles another way, such as '(2x + 10)'; null leaves one out.
// "Not to scale" under a static figure: its drawn angles and sides are not measured from the question.
function quadAnglesPrims({ angles, labels = angles }) {
    const known = angles.filter(a => a !== '?').reduce((t, a) => t + Number(a), 0);
    const long = labels.some(s => String(s).length > 4);
    const V = quadPts(angles.map(a => (a === '?' ? 360 - known : Number(a))), long ? [215, 128] : undefined) || [[14, 118], [150, 128], [188, 36], [52, 14]];
    const items = [poly(V, { fill: 'gtint' }), ...angleItems(V, labels, 10.5, { arcR: 15, bigQ: 14, sw: 1.4, apart: labels !== angles })];
    items.push(notToScale(Math.min(...V.map(v => v[0])), Math.max(...V.map(v => v[1])) + 20));
    return fitPrims(items, 6);
}
// A quadrilateral with the four interior angles given, in order from the bottom left. The base is
// 1 long; the left side's length is chosen so that the shortest side is as long as it can be.
function quadPts([a, b, c, d], [maxW, maxH] = [176, 108]) {
    if ([a, b, c, d].some(v => !(v >= 30 && v <= 165))) return null;
    const A = [0, 0], B = [1, 0], ra = a / DEG, rb = b / DEG;
    const uB = [-Math.cos(rb), Math.sin(rb)];             // from B towards C
    let best = null;
    for (let s = 0.4; s <= 1.6; s += 0.05) {
        const D = [s * Math.cos(ra), s * Math.sin(ra)];
        const dir = ra - Math.PI + d / DEG;               // from D towards C: the ray D → A turned by the angle at D
        const uD = [Math.cos(dir), Math.sin(dir)];
        const det = uD[0] * -uB[1] + uB[0] * uD[1];
        if (Math.abs(det) < 1e-6) continue;
        const bx = B[0] - D[0], by = B[1] - D[1];
        const t = (bx * -uB[1] + uB[0] * by) / det, r = (uD[0] * by - uD[1] * bx) / det;
        if (t <= 0 || r <= 0) continue;
        const sides = [1, r, t, s], q = Math.min(...sides) / Math.max(...sides);
        if (!best || q > best.q) best = { q, pts: [A, B, [B[0] + r * uB[0], B[1] + r * uB[1]], D] };
    }
    return best && best.q > 0.22 ? fitPts(best.pts, maxW, maxH, 14, 128) : null;
}

// diagram: { type:'clock', faces:[{h,m,label?}], essential:true }   analogue clock(s), numerals 1–12.
function clockPrims({ faces }) {
    const items = [];
    const R = 46, gap = 34;
    faces.forEach((f, idx) => {
        const cx = R + 6 + idx * (2 * R + gap), cy = R + 6;
        items.push(circle(cx, cy, R, { fill: 'tint', sw: 2 }));
        for (let t = 0; t < 60; t++) {
            const a = (t * Math.PI) / 30, big = t % 5 === 0, r0 = R - (big ? 6 : 3);
            items.push(line([cx + r0 * Math.sin(a), cy - r0 * Math.cos(a)], [cx + (R - 1) * Math.sin(a), cy - (R - 1) * Math.cos(a)], { stroke: 'l', sw: big ? 1.4 : 0.7, op: 0.8 }));
        }
        for (let n = 1; n <= 12; n++) {
            const a = (n * Math.PI) / 6;
            items.push(text(cx + 34 * Math.sin(a), cy - 34 * Math.cos(a) + 3.6, String(n), { size: 10, bold: true }));
        }
        const am = (f.m * Math.PI) / 30, ah = (((f.h % 12) + f.m / 60) * Math.PI) / 6;
        // Hands are filled shapes in the diagram ink, not grey strokes: the PDF caps a stroke's width,
        // which drew both hands the same thickness and the same grey as the ticks and numerals.
        const hand = (a, len, w) => {
            const ux = Math.sin(a), uy = -Math.cos(a), px = -uy * w / 2, py = ux * w / 2;
            return poly([[cx - ux * 5 + px * 0.6, cy - uy * 5 + py * 0.6], [cx + px, cy + py], [cx + ux * len, cy + uy * len],
                [cx - px, cy - py], [cx - ux * 5 - px * 0.6, cy - uy * 5 - py * 0.6]], { fill: 'g', stroke: 'g', sw: 0.6 });
        };
        items.push(hand(ah, 21, 6), hand(am, 30, 3.4));
        items.push(circle(cx, cy, 2.6, { fill: 'g', stroke: 'g', sw: 0 }));
        if (f.label) items.push(text(cx, cy + R + 16, f.label, { size: 11, bold: true }));
    });
    return fitPrims(items, 6);
}

// diagram: { type:'fraction', kind, … , essential:true }
// kind 'bar' or 'pie' : `parts` equal parts with `shaded` of them shaded; 'grid' : a hundred square
// kind 'strips'       : bars of one length, one above the other: rows:[{ parts, shaded, s? }]
// kind 'area'         : a square cut into cols by rows, with `across` columns and `down` rows shaded, so
//                       that the part shaded twice is their product
function fractionPrims({ kind, parts, shaded, rows, cols, across, down }) {
    const items = [], fillOn = '#34d399';
    if (kind === 'strips') {
        const W = 216, h = 24;
        rows.forEach((r, k) => {
            const y = k * (h + 10), w = W / r.parts;
            for (let i = 0; i < r.parts; i++) items.push(poly([[i * w, y], [(i + 1) * w, y], [(i + 1) * w, y + h], [i * w, y + h]], { fill: i < r.shaded ? fillOn : 'tint', sw: 1.4 }));
            if (r.s) items.push(lbl(W + 8, y + h / 2 + 4, r.s, { anchor: 'start', missing: r.s.includes('?') }));
        });
        return fitPrims(items, 5);
    }
    if (kind === 'area') {
        const S = 112, w = S / cols, h = S / rows;
        for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) {
            const n = (k < across) + (i < down);
            items.push(poly([[k * w, i * h], [(k + 1) * w, i * h], [(k + 1) * w, (i + 1) * h], [k * w, (i + 1) * h]], { fill: n === 2 ? fillOn : n ? 'gtint' : 'none', sw: 1 }));
        }
        items.push(poly([[0, 0], [S, 0], [S, S], [0, S]], { fill: 'none', sw: 1.8 }));
        return fitPrims(items, 5);
    }
    if (kind === 'bar') {
        const w = Math.min(34, 240 / parts), x0 = 0, y0 = 0, h = 34;
        for (let i = 0; i < parts; i++) items.push(poly([[x0 + i * w, y0], [x0 + (i + 1) * w, y0], [x0 + (i + 1) * w, y0 + h], [x0 + i * w, y0 + h]], { fill: i < shaded ? fillOn : 'tint', sw: 1.6 }));
    } else if (kind === 'pie') {
        const R = 46, cx = R + 4, cy = R + 4;
        for (let i = 0; i < parts; i++) {
            const a0 = -Math.PI / 2 + (2 * Math.PI * i) / parts, a1 = -Math.PI / 2 + (2 * Math.PI * (i + 1)) / parts;
            items.push(poly([[cx, cy], ...ellipsePts(cx, cy, R, R, a0, a1, 14)], { fill: i < shaded ? fillOn : 'tint', sw: 1.6 }));
        }
    } else {
        const c = 12;
        for (let r = 0; r < 10; r++) for (let k = 0; k < 10; k++) {
            const idx = r * 10 + k;
            items.push(poly([[k * c, r * c], [(k + 1) * c, r * c], [(k + 1) * c, (r + 1) * c], [k * c, (r + 1) * c]], { fill: idx < shaded ? fillOn : 'none', stroke: 'l', sw: 0.8 }));
        }
        items.push(poly([[0, 0], [10 * c, 0], [10 * c, 10 * c], [0, 10 * c]], { fill: 'none', sw: 1.8 }));
    }
    return fitPrims(items, 5);
}

// ─── Plane geometry, angles and graphs (shared by the SVG preview and the PDF) ─
// These were once hand-written twice (an SVG string and a jsPDF drawer each);
// they are now builders like every other diagram so the two back-ends cannot drift.

// diagram: { type:'rectangle', l, w, missing:'area'|'perimeter'|'l'|'w', area?, perimeter?, hide?:'l'|'w' }
// A reverse question gives `area` or `perimeter`, which is written inside; `hide` leaves out the label of a
// side the student has to find on the way to something else.
function rectanglePrims({ l, w: wv, missing, unit, area, perimeter, hide }) {
    const VW = 210, VH = 112, boxW = 122, boxH = 64;
    const aspect = l / wv;
    let dw = aspect >= boxW / boxH ? boxW : boxH * aspect;
    let dh = aspect >= boxW / boxH ? boxW / aspect : boxH;
    dw = Math.max(50, Math.min(boxW, dw)); dh = Math.max(28, Math.min(boxH, dh));
    const x0 = (VW - dw) / 2, y0 = (VH - dh) / 2 - 4;
    const items = [poly([[x0, y0], [x0 + dw, y0], [x0 + dw, y0 + dh], [x0, y0 + dh]]), ...cornerMarks(x0, y0, dw, dh)];
    const side = (k, v) => (missing === k ? `${k} = ?` : `${k} = ${v}${sfx(unit)}`);
    if (hide !== 'l') {
        items.push(...dimTicks([x0 + 4, y0 + dh + 10], [x0 + dw - 4, y0 + dh + 10], 3),
            lbl(x0 + dw / 2, y0 + dh + 22, side('l', l), { missing: missing === 'l' }));
    }
    if (hide !== 'w') {
        items.push(...dimTicks([x0 - 10, y0 + 4], [x0 - 10, y0 + dh - 4], 3),
            lbl(x0 - 16, y0 + dh / 2 + 4, side('w', wv), { anchor: 'end', missing: missing === 'w' }));
    }
    const given = area != null ? `A = ${area}${sfx(unit)}²` : perimeter != null ? `P = ${perimeter}${sfx(unit)}` : null;
    const asked = missing === 'area' ? 'A = ?' : missing === 'perimeter' ? 'P = ?' : null;
    // A long measurement doesn't fit in a narrow rectangle: it goes beside it instead.
    const wide = given ? labelHalf(given, 11).hw * 2 + 14 < dw : true;
    const gx = wide ? x0 + dw / 2 : x0 + dw + 12, o = { anchor: wide ? 'middle' : 'start' };
    if (given) items.push(text(gx, y0 + dh / 2 + (asked ? -3 : 4), given, { size: 11, ...o }));
    if (asked) items.push(lbl(gx, y0 + dh / 2 + (given ? 14 : 5), asked, { missing: true, size: given ? 12 : 14, ...o }));
    return fitPrims(items, 5);
}

// diagram: { type:'right-triangle', a, b, c, missing:'a'|'b'|'c' } — right angle bottom-left
function rightTrianglePrims({ a, b, c, missing, unit }) {
    const VH = 130, maxW = 110, maxH = 86;
    const sc = Math.min(maxW / a, maxH / b);
    const aPx = Math.max(46, Math.min(maxW, a * sc)), bPx = Math.max(32, Math.min(maxH, b * sc));
    const A = [50, VH - 18], B = [50 + aPx, A[1]], C = [50, A[1] - bPx];
    const hl = Math.hypot(B[0] - C[0], B[1] - C[1]);
    const nx = (B[1] - C[1]) / hl, ny = -(B[0] - C[0]) / hl;
    const v = (k, val) => (missing === k ? '?' : `${val}${sfx(unit)}`);
    return fitPrims([
        poly([A, B, C]),
        rAng(A[0], A[1], 1, 0, 0, -1, 10, 1.5),
        lbl((A[0] + B[0]) / 2, A[1] + 18, `a = ${v('a', a)}`, { missing: missing === 'a' }),
        lbl(A[0] - 10, (A[1] + C[1]) / 2 + 4, `b = ${v('b', b)}`, { anchor: 'end', missing: missing === 'b' }),
        lbl((B[0] + C[0]) / 2 + nx * 30, (B[1] + C[1]) / 2 + ny * 30 + 5, `c = ${v('c', c)}`, { missing: missing === 'c' }),
    ], 5);
}

// diagram: { type:'joined-right-triangles', AD, DC, AB, AC, unit } — quadrilateral ABCD with
// right angles at B and D and the diagonal AC they share; ∠BAC is marked as the unknown.
// Drawn to the given lengths (A left, C right on the diagonal, B above it, D below).
function joinedRightTrianglesPrims({ AD, DC, AB, AC, unit = 'cm' }) {
    const L = 150, k = L / AC;
    const A = [20, 74], C = [20 + L, 74];
    const alpha = Math.atan2(DC, AD);                 // ∠DAC: tan = DC / AD
    const theta = Math.acos(Math.min(1, AB / AC));    // ∠BAC: cos = AB / AC
    const D = [A[0] + AD * k * Math.cos(alpha), A[1] + AD * k * Math.sin(alpha)];
    const B = [A[0] + AB * k * Math.cos(theta), A[1] - AB * k * Math.sin(theta)];
    const unitV = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; };
    const [bax, bay] = unitV(B, A), [bcx, bcy] = unitV(B, C);
    const [dax, day] = unitV(D, A), [dcx, dcy] = unitV(D, C);
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const mAB = mid(A, B), mAD = mid(A, D), mDC = mid(D, C);
    return fitPrims([
        poly([A, B, C, D]),
        line(A, C, { dash: true, sw: 1.2, op: 0.8 }),
        rAng(B[0], B[1], bax, bay, bcx, bcy, 7, 1.3),
        rAng(D[0], D[1], dax, day, dcx, dcy, 7, 1.3),
        ...arcAt(A, B, C, 20, { stroke: 'm' }),
        lbl(A[0] - 6, A[1] + 4, 'A', { anchor: 'end' }), lbl(B[0], B[1] - 7, 'B'),
        lbl(C[0] + 6, C[1] + 4, 'C', { anchor: 'start' }), lbl(D[0], D[1] + 15, 'D'),
        lbl(mAB[0] - 6, mAB[1] - 4, `${AB}${sfx(unit)}`, { anchor: 'end', size: 10 }),
        lbl(mAD[0] - 6, mAD[1] + 12, `${AD}${sfx(unit)}`, { anchor: 'end', size: 10 }),
        lbl(mDC[0] + 6, mDC[1] + 12, `${DC}${sfx(unit)}`, { anchor: 'start', size: 10 }),
        lbl(A[0] + 30, A[1] - 6, '?', { anchor: 'start', missing: true, size: 11 }),
    ], 5);
}

const DEG = 180 / Math.PI;
const centroid = (T) => [(T[0][0] + T[1][0] + T[2][0]) / 3, (T[0][1] + T[1][1] + T[2][1]) / 3];
// Points given y-up, scaled to fit maxW × maxH with the left edge at x0 and the lowest point at yB.
function fitPts(pts, maxW, maxH, x0, yB) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const lx = Math.min(...xs), ly = Math.min(...ys);
    const k = Math.min(maxW / (Math.max(...xs) - lx), maxH / (Math.max(...ys) - ly));
    return pts.map(([x, y]) => [x0 + (x - lx) * k, yB - (y - ly) * k]);
}
// The angles [A, B, C] in degrees of the triangle that a question's numbers describe, or null when
// they fix no triangle. `obtuse` names the angle to take as obtuse when two triangles fit. Two sides
// alone are drawn with 60° between them.
function solveAngles(sides, angles, obtuse) {
    const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
    const K = ['A', 'B', 'C'], S = K.map(k => num(sides[k.toLowerCase()])), G = K.map(k => num(angles[k]));
    const ok = (t) => (t.every(v => v > 0 && v < 180) ? t : null);
    const known = [0, 1, 2].filter(i => G[i] != null), has = [0, 1, 2].filter(i => S[i] != null);
    if (known.length >= 2) {
        const free = [0, 1, 2].find(i => !known.slice(0, 2).includes(i));
        const out = [...G]; out[free] = 180 - G[known[0]] - G[known[1]];
        return ok(out);
    }
    const fromSides = (t) => ok([0, 1, 2].map(i => {
        const [p, q] = [t[(i + 1) % 3], t[(i + 2) % 3]];
        return Math.acos((p * p + q * q - t[i] * t[i]) / (2 * p * q)) * DEG;
    }));
    if (has.length === 3) return fromSides(S);
    if (has.length < 2) return null;
    const free = [0, 1, 2].find(i => !has.includes(i)), at = known[0];
    if (at === undefined || at === free) {                 // the angle between the two sides
        const [p, q] = has.map(i => S[i]), C = (at === undefined ? 60 : G[at]) / DEG;
        const t = [...S]; t[free] = Math.sqrt(p * p + q * q - 2 * p * q * Math.cos(C));
        return fromSides(t);
    }
    const other = has.find(i => i !== at), sin = S[other] * Math.sin(G[at] / DEG) / S[at];
    if (sin > 1) return null;
    const out = [...G];
    out[other] = obtuse === K[other] ? 180 - Math.asin(sin) * DEG : Math.asin(sin) * DEG;
    out[free] = 180 - out[at] - out[other];
    return ok(out);
}
// Vertices [A, B, C] of a triangle with those angles: A bottom left, B bottom right, C above.
// An angle too thin to hold its label is drawn at 28°, the difference taken from the largest.
function trianglePts(angs, maxW, maxH, x0, yB, least = 28) {
    const t = angs.map(v => Math.max(least, v));
    t[t.indexOf(Math.max(...t))] -= t[0] + t[1] + t[2] - 180;
    const [A, B, C] = t.map(v => v / DEG), b = Math.sin(B) / Math.sin(C);
    return fitPts([[0, 0], [1, 0], [b * Math.cos(A), b * Math.sin(A)]], maxW, maxH, x0, yB);
}
// The triangle turned so that its widest angle is at the top when its base would be too short for
// the labels at both ends. at[k] is the index (into angs) of the angle drawn at T[k].
function placedTriangle(angs, maxW, maxH, least = 50) {
    let at = [0, 1, 2];
    if (angs[2] < least) { const top = angs.indexOf(Math.max(...angs)); at = [(top + 1) % 3, (top + 2) % 3, top]; }
    return { T: trianglePts(at.map(i => angs[i]), maxW, maxH, 20, 104), at };
}
// A right-angled triangle's drawn angle, kept between lo and hi; `exact` when it did not have to move.
function drawnAngle(theta, lo, hi) {
    const t = Math.max(lo, Math.min(hi, theta));
    return { theta: t, exact: Math.abs(t - theta) < 0.5 };
}
const fitRightTriangle = (theta, maxAdj, maxOpp) => {
    const h = Math.min(maxAdj / Math.cos(theta / DEG), maxOpp / Math.sin(theta / DEG));
    return { adj: h * Math.cos(theta / DEG), opp: h * Math.sin(theta / DEG) };
};
// The angle arcs and labels of a polygon: `labels` has one entry per vertex, in degrees, '?' or null.
function angleItems(V, labels, size, { arcR = 14, bigQ = size + 1, sw = 1.3, apart = false } = {}) {
    const n = V.length, side = (i) => [V[i], V[(i + 1) % n]], arcs = [], out = [];
    labels.forEach((v, i) => { if (v != null) arcs.push(...arcAt(V[i], V[(i + 1) % n], V[(i + n - 1) % n], arcR, { sw })); });
    const strokes = [...V.map((_, i) => path(side(i))), ...arcs];
    labels.forEach((v, i) => {
        if (v == null) return;
        const p = V[(i + 1) % n], q = V[(i + n - 1) % n], isQ = v === '?', s = isQ ? '?' : `${v}°`, big = isQ ? bigQ : size;
        const at = angleSpot(V[i], p, q, s, { sizes: [big, big - 1, big - 2], arcR, ob: obstaclesOf([...strokes, ...out]), reach: 90, ...(apart && { others: V.filter((_, k) => k !== i) }) })
            || { ...bisectorLabelAt(V[i], p, q, s, big, arcR, V.map((_, k) => side(k)), 2.5), size: big };
        out.push(lbl(at.x, at.y, s, { missing: isQ, size: at.size }));
    });
    return [...arcs, ...out];
}

// diagram: { type:'triangle-angles', a1, a2, a3, missing:'a3', labels? }
//   `labels` writes the three angles another way, such as ['x', '(2x + 10)', '?']. Those are longer than a
//   number, so the triangle is drawn larger and each label stays nearest to its own corner.
function triangleAnglesPrims({ a1, a2, a3, missing, labels = [a1, a2, missing === 'a3' ? '?' : a3] }) {
    const long = labels.some(s => String(s).length > 4), size = long ? [225, 132, 65] : [150, 92];
    const { T, at } = placedTriangle(solveAngles({}, { A: a1, B: a2 }) || [55, 52, 73], ...size);
    return fitPrims([
        poly(T),
        ...angleItems(T, at.map(i => labels[i]), 11, { apart: long }),
        notToScale(T[0][0], T[0][1] + 16),
    ], 5);
}

// diagram: { type:'general-triangle', sides:{a,b,c}, angles:{A,B,C}, missing:'b'|'c', obtuse?:'B' }
//   An angle of '?' marks the one asked for. The triangle takes its shape from the numbers given
//   (`obtuse` picks the obtuse solution of the ambiguous case), but a thin angle is widened to hold
//   its label, so it is always captioned "Not to scale".
function generalTrianglePrims({ sides = {}, angles = {}, missing, unit, obtuse }) {
    const { T, at } = placedTriangle(solveAngles(sides, angles, obtuse) || [63, 41, 76], 160, 96);
    const cen = centroid(T), names = at.map(i => 'ABC'[i]);
    const items = [poly(T), ...angleItems(T, names.map(k => angles[k]), 10)];
    let low = T[0][1] + 16;
    names.forEach((n, v) => {
        // the vertex letter, outwards from the vertex
        const dx = T[v][0] - cen[0], dy = T[v][1] - cen[1], d = Math.hypot(dx, dy);
        items.push(text(T[v][0] + dx / d * 11, T[v][1] + dy / d * 10 + centreBase(11), n, { size: 11 }));
        // and the side opposite it
        const k = n.toLowerCase(), P = T[(v + 1) % 3], Q = T[(v + 2) % 3];
        const val = k === missing ? '?' : (sides[k] != null ? `${sides[k]}${sfx(unit)}` : null);
        if (val == null) return;
        const p = sideLabelAt(P, Q, cen, `${k} = ${val}`, 11);
        items.push(lbl(p.x, p.y, `${k} = ${val}`, { missing: k === missing }));
        if (v === 2) low = p.y + 15;
    });
    items.push(notToScale(T[0][0], Math.max(low, T[0][1] + 24)));
    return fitPrims(items, 5);
}

// Oblique (cabinet) box with l/w/h labels; hidden edges dashed.
function obliqueBox(x, y, wPx, hPx, d, e, dims, unit) {
    const FTL = [x, y], FTR = [x + wPx, y], FBR = [x + wPx, y + hPx], FBL = [x, y + hPx];
    const BTL = [x + d, y - e], BTR = [x + wPx + d, y - e], BBR = [x + wPx + d, y + hPx - e], BBL = [x + d, y + hPx - e];
    return [line(BBL, BTL, { dash: true, op: 0.55 }), line(BBL, BBR, { dash: true, op: 0.55 }), line(BBL, FBL, { dash: true, op: 0.55 }),
        poly([FTL, FTR, FBR, FBL]), poly([FTL, FTR, BTR, BTL]), poly([FTR, FBR, BBR, BTR]),
        text((FBL[0] + FBR[0]) / 2, FBL[1] + 13, `${dims.l}${sfx(unit)}`, { size: 10 }),
        text(FTL[0] - 6, (FTL[1] + FBL[1]) / 2 + 3, `${dims.h}${sfx(unit)}`, { anchor: 'end', size: 10 }),
        text((FBR[0] + BBR[0]) / 2 + 6, (FBR[1] + BBR[1]) / 2 + 9, `${dims.w}${sfx(unit)}`, { anchor: 'start', size: 10 })];
}
// diagram: { type:'composite-prism', a:{l,w,h}, b:{l,w,h} } (not to scale)
function compositePrismPrims({ a, b, unit }) {
    // Both boxes share one scale and one floor; each has its own caption under its length label.
    const yb = 104, sc = Math.max(3, Math.min(16, ...[a, b].map(d => Math.min(88 / (d.l + 0.35 * d.w), 84 / (d.h + 0.25 * d.w)))));
    const items = [];
    let x = 40;
    for (const [d, name] of [[a, 'A'], [b, 'B']]) {
        const wPx = d.l * sc, hPx = d.h * sc, dx = 0.35 * d.w * sc, dy = 0.25 * d.w * sc;
        items.push(...obliqueBox(x, yb - hPx, wPx, hPx, dx, dy, d, unit));
        items.push(text(x + wPx / 2, yb + 28, `Prism ${name}`, { size: 10, bold: true }));
        x += wPx + dx + 62;
    }
    items.push(notToScale(40, yb + 44));
    return fitPrims(items, 5);
}

// diagram: { type:'triangle-area', base, height }
function triangleAreaPrims({ base, height, unit, missing, area, ratio = height / base }) {
    const VW = 220, VH = 124, bPx = 128;
    const hPx = Math.max(38, Math.min(76, bPx * ratio * 0.68));
    const cx = VW / 2 - 16, y0 = VH - 18;
    const bl = [cx - bPx / 2, y0], br = [cx + bPx / 2, y0], ap = [cx, y0 - hPx];
    const lx = br[0] + 18;
    return fitPrims([
        poly([bl, br, ap]),
        line(ap, [ap[0], y0], { ...dashG, op: 0.8 }),
        rAng(ap[0], y0, 1, 0, 0, -1, 7),
        ...dimTicks([lx, ap[1]], [lx, y0], 4),
        text(cx, y0 + 17, `b = ${base}${sfx(unit)}`, { size: 11 }),
        lbl(lx + 6, (ap[1] + y0) / 2 + 4, missing === 'height' ? 'h = ?' : `h = ${height}${sfx(unit)}`, { anchor: 'start', missing: missing === 'height' }),
        // Beside the apex, clear of the dashed height and both sloping sides (it sat in the
        // narrow corner by the height on flat triangles)
        area != null ? text(cx + 14, ap[1] - 2, `A = ${area}${sfx(unit)}²`, { anchor: 'start', size: 11 })
            : lbl(cx + 14, ap[1] - 2, 'A = ?', { anchor: 'start', missing: true, size: 13 }),
    ], 5);
}

// diagram: { type:'circle', r | d | C | A, missing:'area'|'circumference'|'r'|'d', size? }
// The circle shows the measurement it is given: the radius r, the diameter d, the circumference C or the
// area A. `size` is the radius to draw when the given measurement is not a plain number (18π).
// Only the radius form prints its formula, because the others ask the student to choose the step.
function circlePrims({ r, d, C, A, missing, unit, size }) {
    const radius = size ?? r ?? (A != null ? Math.sqrt(A / Math.PI) : (d ?? C / Math.PI) / 2);
    const cx = 74, cy = 66, rPx = Math.min(56, Math.max(38, radius * 4.5));
    const across = d != null || missing === 'd', side = cx + rPx + 18;
    const items = [circle(cx, cy, rPx, { fill: 'tint', sw: 2 })];
    if (d != null || r != null || missing === 'd' || missing === 'r') {
        const name = across ? 'd' : 'r', unknown = missing === name;
        const s = unknown ? `${name} = ?` : `${name} = ${across ? d : r}${sfx(unit)}`;
        // Centred over its line, but pulled left when the text is wider than the radius so it
        // never crosses the circle ("r = 3 mm" ran into the outline on a small circle)
        const x = across ? cx : Math.min(cx + rPx / 2, cx + rPx - 10 - labelHalf(s, 11).hw);
        items.push(line([across ? cx - rPx : cx, cy], [cx + rPx, cy], { dash: true }), lbl(x, cy - 8, s, { size: 11, missing: unknown }));
    }
    items.push(circle(cx, cy, 2.8, { fill: 'g', stroke: 'g', sw: 0 }), text(cx - 7, cy + 13, 'O', { size: 10 }));
    if (C != null) items.push(text(side, cy - 18, `C = ${C}${sfx(unit)}`, { anchor: 'start', size: 11 }));
    if (A != null) items.push(text(side, cy - 18, `A = ${A}${sfx(unit)}²`, { anchor: 'start', size: 11 }));
    if (missing === 'area' || missing === 'circumference') {
        const area = missing === 'area';
        items.push(lbl(side, C != null ? cy + 6 : cy - 7, area ? 'A = ?' : 'C = ?', { anchor: 'start', missing: true, size: 14 }));
        if (r != null) items.push(text(side, cy + 11, area ? 'A = πr²' : 'C = 2πr', { anchor: 'start', size: 9, op: 0.7, p: area ? 'A = π × r²' : 'C = 2 × π × r' }));
    }
    return fitPrims(items, 5);
}

// diagram: { type:'right-triangle-trig', opp, adj, hyp, angle, missing:'opp'|'adj'|'hyp'|'angle' }
function rightTriangleTrigPrims({ opp, adj, hyp, angle, missing, unit }) {
    // Drawn at the angle its numbers give (36° when the sides are only letters).
    const n = (v) => (typeof v === 'number' ? v : NaN);
    const given = [n(angle), Math.atan2(n(opp), n(adj)) * DEG, Math.asin(n(opp) / n(hyp)) * DEG, Math.acos(n(adj) / n(hyp)) * DEG];
    const { theta, exact } = drawnAngle(given.find(Number.isFinite) ?? 36, 24, 62);
    const { adj: adjPx, opp: oppPx } = fitRightTriangle(theta, 118, 86);
    const A = [52, 122], B = [A[0] + adjPx, A[1]], C = [A[0], A[1] - oppPx];
    const v = (k, val) => (missing === k ? '?' : (val == null ? null : `${val}${sfx(unit)}`));
    const arcR = 16;
    // The angle label sits on the bisector at B, clear of the arc and both legs.
    const angTxt = missing === 'angle' ? '?' : `${angle}°`;
    const ap = bisectorLabelAt(B, A, C, angTxt, 11, arcR, [[A, B], [B, C], [C, A]], 3);
    const items = [poly([A, B, C]), rAng(A[0], A[1], 1, 0, 0, -1, 10, 1.5), ...arcAt(B, A, C, arcR),
        lbl(ap.x, ap.y, angTxt, { missing: missing === 'angle' })];
    const al = v('adj', adj), ol = v('opp', opp), hl2 = v('hyp', hyp);
    if (al != null) items.push(lbl((A[0] + B[0]) / 2, A[1] + 17, `adj = ${al}`, { size: 10, missing: missing === 'adj' }));
    if (ol != null) items.push(lbl(A[0] - 8, (A[1] + C[1]) / 2 + 4, `opp = ${ol}`, { anchor: 'end', size: 10, missing: missing === 'opp' }));
    if (hl2 != null) {
        // The hypotenuse label sits off its outer side (away from the right angle at A).
        const hp = sideLabelAt(B, C, A, `hyp = ${hl2}`, 10);
        items.push(lbl(hp.x, hp.y, `hyp = ${hl2}`, { size: 10, missing: missing === 'hyp' }));
    }
    if (!exact) items.push(notToScale(A[0], A[1] + (al != null ? 32 : 17)));
    return fitPrims(items, 5);
}

// Faint frame + grid + tick labels shared by the auto-framing graphs.
const gridLine = (a, b, sw, op) => line(a, b, { stroke: 'l', sw, op });
function frameBG(L, T, R, Bm) {
    return [poly([[L, T], [R, T], [R, Bm], [L, Bm]], { fill: 'none', stroke: 'l', sw: 0.8, op: 0.18 })];
}
function framedWindow({ xMin, xMax, yMin, yMax, mapX, mapY, L, T, R, Bm, xStep, yStep, xs, ys, minGx, maxGx, minGy, maxGy, hideZero }) {
    const items = frameBG(L, T, R, Bm);
    for (let xv = Math.ceil(xMin / xStep) * xStep; xv <= xMax; xv += xStep) {
        const gx = mapX(xv);
        if (gx < minGx || gx > maxGx) continue;
        items.push(gridLine([gx, T], [gx, Bm], 0.5, xs.gridOp));
        if (!(hideZero && Math.round(xv) === 0)) items.push(text(gx, Bm + xs.off, String(Math.round(xv)), { size: xs.size, op: 0.6 }));
    }
    for (let yv = Math.ceil(yMin / yStep) * yStep; yv <= yMax; yv += yStep) {
        const gy = mapY(yv);
        if (gy < minGy || gy > maxGy) continue;
        items.push(gridLine([L, gy], [R, gy], 0.5, ys.gridOp));
        if (!(hideZero && Math.round(yv) === 0)) items.push(text(L - 4, gy + ys.off, String(Math.round(yv)), { anchor: 'end', size: ys.size, op: 0.6 }));
    }
    if (xMin < 0 && xMax > 0) items.push(gridLine([mapX(0), T], [mapX(0), Bm], 1.2, 0.5));
    if (yMin < 0 && yMax > 0) items.push(gridLine([L, mapY(0)], [R, mapY(0)], 1.2, 0.5));
    return items;
}
// Axis titles sit outside the plot: "x" just past the right end of the x-axis (y = 0),
// "y" just above the top of the y-axis (x = 0), so they never sit on the curve.
// A title is drawn only where its axis really crosses the window; a frame edge that
// is not at 0 is not an axis and must not be named.
const axisTitles = ({ L, T, R, Bm, mapX, mapY, xMin, xMax, yMin, yMax }) => {
    const out = [];
    if (yMin <= 0 && yMax >= 0) out.push(text(R + 5, mapY(0) + 3, 'x', { anchor: 'start', size: 9, op: 0.7 }));
    if (xMin <= 0 && xMax >= 0) out.push(text(mapX(0), T - 5, 'y', { anchor: 'middle', size: 9, op: 0.7 }));
    return out;
};

// diagram: { type:'parabola', h, k, a, hideVertexLabel? } — window auto-frames the vertex.
// hideVertexLabel: draw the turning point but not its coordinates (when the question asks for them).
function parabolaPrims({ h, k, a, hideVertexLabel }) {
    a = a || 1;
    const VW = 196, VH = 150, pl = 20, pr = VW - 10, pt = 12, pb = VH - 20;
    const aAbs = Math.abs(a), V = 7;
    const xHalf = Math.min(6, Math.sqrt(V / aAbs)), arm = aAbs * xHalf * xHalf;
    const padX = xHalf * 0.14, xMin = h - xHalf - padX, xMax = h + xHalf + padX;
    const padY = arm * 0.14 + 0.6;
    const yMin = a > 0 ? k - padY : k - arm - padY, yMax = a > 0 ? k + arm + padY : k + padY;
    const mapX = x => pl + ((x - xMin) / (xMax - xMin)) * (pr - pl);
    const mapY = y => pb - ((y - yMin) / (yMax - yMin)) * (pb - pt);
    const N = 72, pts = [];
    for (let i = 0; i <= N; i++) {
        const xc = xMin + (xMax - xMin) * (i / N), yc = a * (xc - h) * (xc - h) + k;
        if (yc < yMin || yc > yMax) continue;
        pts.push([mapX(xc), mapY(yc)]);
    }
    const items = framedWindow({
        xMin, xMax, yMin, yMax, mapX, mapY, L: pl, T: pt, R: pr, Bm: pb,
        xStep: niceStep(xMax - xMin, 6), yStep: niceStep(yMax - yMin, 6),
        xs: { gridOp: 0.12, off: 10, size: 8 }, ys: { gridOp: 0.12, off: 2.6, size: 8 },
        minGx: pl + 4, maxGx: pr - 2, minGy: pt + 2, maxGy: pb - 2,
    });
    items.push(...axisTitles({ L: pl, T: pt, R: pr, Bm: pb, mapX, mapY, xMin, xMax, yMin, yMax }));
    if (pts.length > 1) items.push(path(pts, { sw: 2.2 }));
    const vx = mapX(h), vy = mapY(k), right = vx < pr - 44;
    items.push(circle(vx, vy, 3.6, { fill: 'm', stroke: 'm', sw: 0 }));
    if (!hideVertexLabel) items.push(lbl(right ? vx + 8 : vx - 8, a > 0 ? vy + 12 : vy - 7, `(${h}, ${k})`, { anchor: right ? 'start' : 'end', missing: true, size: 9 }));
    return fitPrims(items, 4);
}

// diagram: { type:'parallelogram', base, height, missing:'area'|'perimeter' }
function parallelogramPrims({ base, height, missing, unit, area }) {
    const VW = 220, VH = 120, skew = 20;
    // a reverse question writes its area inside, which needs the room
    const bPx = Math.max(area != null ? 118 : 70, Math.min(130, base * 7)), hPx = Math.max(30, Math.min(65, height * 6));
    const x0 = (VW - bPx - skew - 28) / 2, y0 = (VH - hPx) / 2 - 4;
    const intX = x0 + skew, hx = x0 + bPx + skew + 12;
    return fitPrims([
        poly([[x0, y0 + hPx], [x0 + bPx, y0 + hPx], [x0 + bPx + skew, y0], [x0 + skew, y0]]),
        line([intX, y0], [intX, y0 + hPx], dashG), rAng(intX, y0 + hPx, 1, 0, 0, -1, 7),
        line([x0 + 4, y0 + hPx + 10], [x0 + bPx - 4, y0 + hPx + 10], { stroke: 'g', sw: 1, op: 0.5 }),
        lbl(x0 + bPx / 2, y0 + hPx + 22, missing === 'base' ? 'b = ?' : `b = ${base}${sfx(unit)}`, { missing: missing === 'base' }),
        line([hx, y0], [hx, y0 + hPx], dashG),
        line([hx - 4, y0], [hx + 4, y0], { stroke: 'g', sw: 1.2, op: 0.85 }), line([hx - 4, y0 + hPx], [hx + 4, y0 + hPx], { stroke: 'g', sw: 1.2, op: 0.85 }),
        text(hx + 6, y0 + hPx / 2 + 4, `h = ${height}${sfx(unit)}`, { anchor: 'start', size: 10 }),
        area != null ? text(x0 + bPx / 2 + skew, y0 + hPx / 2 + 5, `A = ${area}${sfx(unit)}²`, { size: 10 })
            : lbl(x0 + bPx / 2 + skew / 2, y0 + hPx / 2 + 5, missing === 'area' ? 'A = ?' : 'P = ?', { missing: true, size: 13 }),
    ], 5);
}

// diagram: { type:'trapezium', a, b, height, missing:'area' }
function trapeziumPrims({ a, b, height, missing, unit }) {
    const VW = 220, VH = 120;
    const bPx = Math.max(80, Math.min(130, b * 7)), hPx = Math.max(32, Math.min(62, height * 6));
    const aPx = Math.max(30, Math.min(bPx - 10, a * 7));
    const x0 = (VW - bPx - 28) / 2, y0 = (VH - hPx) / 2 - 2, off = (bPx - aPx) / 2;
    const intX = x0 + off, hx = x0 + bPx + 12, cx = x0 + bPx / 2;
    return fitPrims([
        poly([[x0, y0 + hPx], [x0 + bPx, y0 + hPx], [x0 + bPx - off, y0], [x0 + off, y0]]),
        line([intX, y0], [intX, y0 + hPx], dashG), rAng(intX, y0 + hPx, 1, 0, 0, -1, 7),
        line([x0 + 4, y0 + hPx + 10], [x0 + bPx - 4, y0 + hPx + 10], { stroke: 'g', sw: 1, op: 0.5 }),
        text(cx, y0 + hPx + 22, `b = ${b}${sfx(unit)}`, { size: 11 }),
        text(cx, y0 - 6, `a = ${a}${sfx(unit)}`, { size: 11 }),
        line([hx, y0], [hx, y0 + hPx], dashG),
        line([hx - 4, y0], [hx + 4, y0], { stroke: 'g', sw: 1.2, op: 0.85 }), line([hx - 4, y0 + hPx], [hx + 4, y0 + hPx], { stroke: 'g', sw: 1.2, op: 0.85 }),
        text(hx + 6, y0 + hPx / 2 + 4, `h = ${height}${sfx(unit)}`, { anchor: 'start', size: 10 }),
        lbl(cx, y0 + hPx / 2 + 5, missing === 'area' ? 'A = ?' : '?', { missing: true, size: 13 }),
    ], 5);
}

// diagram: { type:'parallel-transversal', a, angleType:'co-interior'|'corresponding'|'alternate', labels? }
// labels (optional, [top, bottom]) replace the angle values with expressions such as "(7y + 19)°";
// no '?' is drawn then, because both angles are given.
// The transversal's slope is set by the given angle, so every arc sits in the sector it names: an
// obtuse a is drawn as an obtuse sector, an acute a as an acute one. Each label sits on the bisector
// of its own sector. (A fixed-slope transversal put 145° inside an acute sector.)
function parallelTransversalPrims({ a, angleType, labels, unknown }) {
    const y1 = 40, y2 = 112, xL = 15, xR = 205, r = 17, rad = Math.PI / 180;
    // Angle between the rightward ray and the downward transversal, measured at the top line.
    const theta = angleType === 'co-interior' ? a : 180 - a;
    const dx = (y2 - y1) / Math.tan(theta * rad);     // horizontal run between the lines
    const P1 = [110 - dx / 2, y1], P2 = [110 + dx / 2, y2];
    const along = (t) => [P1[0] + (P2[0] - P1[0]) * t, P1[1] + (P2[1] - P1[1]) * t];
    const up = along(-0.36), down = along(1.36);     // the transversal runs past both lines, and past an arc
    const tk = (x, y) => [line([x - 5, y - 6], [x + 1, y], { stroke: 'g', sw: 1.3, op: 0.85 }), line([x - 5, y + 6], [x + 1, y], { stroke: 'g', sw: 1.3, op: 0.85 })];
    const rightP1 = [xR, y1], leftP1 = [xL, y1], rightP2 = [xR, y2];
    const items = [line([xL, y1], [xR, y1], { sw: 1.8 }), line([xL, y2], [xR, y2], { sw: 1.8 }),
        line(down, up, { stroke: 'l', sw: 1.6, op: 0.75 })];
    // The given angle (S1, on the top line) and the unknown (S2, on the bottom line), as arcs and label sites.
    let S1, S2;
    if (angleType === 'co-interior') {            // below-right at the top, above-right at the bottom
        S1 = { arc: [P1, rightP1, down] };
        S2 = { arc: [P2, rightP2, P1] };
    } else if (angleType === 'corresponding') {   // above-right at both lines
        S1 = { arc: [P1, rightP1, up] };
        S2 = { arc: [P2, rightP2, P1] };
    } else {                                      // alternate: below-left at the top, above-right at the bottom
        S1 = { arc: [P1, leftP1, down] };
        S2 = { arc: [P2, rightP2, P1] };
    }
    items.push(...arcAt(...S1.arc, r), ...arcAt(...S2.arc, r));
    // Each label sits inside its own sector, the second clear of the first.
    const strokes = [[[xL, y1], [xR, y1]], [[xL, y2], [xR, y2]], [down, up]];
    const place = (arc, s, size, other) => angleSpot(...arc, s, { sizes: [size, size - 1], arcR: r, gap: 4, reach: 70, ob: obstaclesOf(items), others: [other] })
        || { ...bisectorLabelAt(...arc, s, size, r, strokes), size };
    const top = labels ? labels[0] : `${a}°`, low = labels ? labels[1] : (unknown || '?');
    const pos1 = place(S1.arc, top, 11, P2);
    items.push(lbl(pos1.x, pos1.y, top, { size: pos1.size }));
    const pos2 = place(S2.arc, low, labels ? 11 : 13, P1);
    items.push(lbl(pos2.x, pos2.y, low, { missing: !labels, size: pos2.size }));
    // The parallel-line ticks sit on either pair of x-positions that keeps clear of both labels:
    // a label beside a ray can run into ticks at 48 and 54 (the left) when it sits to the left.
    const tickSets = [[48, 54], [170, 176], [84, 90], [28, 34], [190, 196], [132, 138], [110, 116]];
    const ob = obstaclesOf(items.slice(2));          // everything but the two parallel lines
    const tickClear = (set) => set.every(x => [y1, y2].every(y => {
        const box = { x0: x - 5, x1: x + 1, y0: y - 6, y1: y + 6 };
        return !ob.segs.some(([u, v]) => segNearBox(box, u, v, 3))
            && !ob.boxes.some(b => b.x0 < box.x1 + LABEL_GAP && box.x0 < b.x1 + LABEL_GAP && b.y0 < box.y1 + 2 && box.y0 < b.y1 + 2);
    }));
    const tickX = tickSets.find(tickClear) || tickSets[0];
    items.push(...tk(tickX[0], y1), ...tk(tickX[1], y1), ...tk(tickX[0], y2), ...tk(tickX[1], y2));
    return fitPrims(items, 5);
}

// diagram: { type:'straight-line-angles', a, labels? } — known a°, other is (180−a)°. `labels` writes the two
//   angles another way, such as ['3x', '?']; they are still drawn at a° and (180−a)°.
function straightLineAnglesPrims({ a, labels = [a, '?'] }) {
    const lx = 16, rx = 168, py = 68, px = 84, r = 22, len = 52;
    const rad = (180 - a) * Math.PI / 180;
    const ray = [px + len * Math.cos(rad), py - len * Math.sin(rad)];
    const sides = [[[lx, py], [rx, py]], [[px, py], ray]];
    const lblAt = (p, s, o) => lbl(p.x, p.y, s, o);
    return fitPrims([
        line([lx, py], [rx, py], { sw: 1.8 }),
        line([px, py], ray, { stroke: 'l', sw: 1.6, op: 0.8 }),
        ...arcAt([px, py], [lx, py], ray, r), ...arcAt([px, py], ray, [rx, py], r),
        // Each label is centred on its sector's bisector, clear of the arc and both lines
        // (a fixed offset let a wide label touch the arc).
        ...[[[lx, py], ray], [ray, [rx, py]]].map(([p, q], i) => {
            const isQ = labels[i] === '?', s = isQ ? '?' : `${labels[i]}°`, size = isQ ? 13 : 11;
            return lblAt(bisectorLabelAt([px, py], p, q, s, size, r, sides), s, { missing: isQ, size });
        }),
    ], 5);
}

// diagram: { type:'vertically-opposite', a, labels? } — a° and '?', or the two angles written another way
function verticallyOppositePrims({ a, labels = [a, '?'] }) {
    const cx = 92, cy = 60, r = 20, len = 70, ang = a * Math.PI / 180;
    const p1 = [cx + len, cy], p2 = [cx - len, cy];
    const p3 = [cx + len * Math.cos(ang), cy - len * Math.sin(ang)], p4 = [cx - len * Math.cos(ang), cy + len * Math.sin(ang)];
    const mid = (a / 2) * Math.PI / 180;
    // A narrow angle leaves little room between its arms: move the label out along
    // the bisector until it is ~14 px clear of both lines (so "33°" doesn't sit on one).
    const lr = Math.min(len + 8, Math.max(r + 12, 14 / Math.sin(mid)));
    const strokes = [line(p2, p1, { sw: 1.8 }), line(p4, p3, { sw: 1.8 }), ...arcAt([cx, cy], p1, p3, r), ...arcAt([cx, cy], p2, p4, r)];
    if (labels[1] !== '?') {
        // expressions are wide: each goes on its own bisector, clear of both lines
        const sides = [[p2, p1], [p4, p3]];
        return fitPrims([...strokes, ...[[p1, p3], [p2, p4]].map(([p, q], i) => {
            const at = bisectorLabelAt([cx, cy], p, q, `${labels[i]}°`, 11, r, sides);
            return lbl(at.x, at.y, `${labels[i]}°`);
        })], 5);
    }
    return fitPrims([
        ...strokes,
        lbl(cx + lr * Math.cos(mid), cy - lr * Math.sin(mid), `${a}°`),
        lbl(cx - lr * Math.cos(mid), cy + lr * Math.sin(mid), '?', { missing: true, size: 13 }),
    ], 5);
}

// Equal-scale coordinate window (number plane, coordinate circle, semicircle, hyperbola).
function eqFrame(xMin, xMax, yMin, yMax, VW, VH, m = 16) {
    const availW = VW - 2 * m, availH = VH - 2 * m;
    const unit = Math.min(availW / (xMax - xMin), availH / (yMax - yMin));
    const drawW = (xMax - xMin) * unit, drawH = (yMax - yMin) * unit;
    const L = m + (availW - drawW) / 2, T = m + (availH - drawH) / 2, R = L + drawW, Bm = T + drawH;
    const mapX = x => L + (x - xMin) * unit, mapY = y => Bm - (y - yMin) * unit;
    const items = framedWindow({
        xMin, xMax, yMin, yMax, mapX, mapY, L, T, R, Bm,
        xStep: Math.max(1, Math.round(niceStep(xMax - xMin, 6))), yStep: Math.max(1, Math.round(niceStep(yMax - yMin, 6))),
        xs: { gridOp: 0.1, off: 10, size: 8 }, ys: { gridOp: 0.1, off: 2.8, size: 8 },
        minGx: L + 3, maxGx: R - 1, minGy: T + 1, maxGy: Bm - 3, hideZero: true,
    });
    items.push(...axisTitles({ L, T, R, Bm, mapX, mapY, xMin, xMax, yMin, yMax }));
    return { items, mapX, mapY, L, T, R, Bm, unit };
}

// diagram: { type:'number-plane', pts:[[x1,y1],[x2,y2]], line?, mid?, tri? }
// A point's label has no clear place in the window: the window grows by a little more
// padding and the plot is drawn again.
function numberPlanePrims(d) {
    for (let grow = 0.18; ; grow += 0.12) {
        const r = plotNumberPlane(d, grow);
        if (r.clear || grow > 0.8) return r.prims;
    }
}
function plotNumberPlane({ pts, line: showLine, mid, tri }, grow) {
    const VW = 178, VH = 150;
    let xMin = Math.min(...pts.map(p => p[0])), xMax = Math.max(...pts.map(p => p[0]));
    let yMin = Math.min(...pts.map(p => p[1])), yMax = Math.max(...pts.map(p => p[1]));
    const padX = Math.max(1, (xMax - xMin) * grow), padY = Math.max(1, (yMax - yMin) * grow);
    xMin -= padX; xMax += padX; yMin -= padY; yMax += padY;
    // A very narrow (or very flat) window leaves no room for the point labels
    // inside the frame, so they collide with the axis titles. Widen the short
    // dimension (equal scale is kept, so the plot just gains empty grid) until
    // the window is at least roughly square / no flatter than 1 : 1.6.
    const growTo = (lo, hi, span) => { const c = (lo + hi) / 2; return [c - span / 2, c + span / 2]; };
    const xr = xMax - xMin, yr = yMax - yMin;
    if (xr < yr) [xMin, xMax] = growTo(xMin, xMax, yr);
    else if (xr > yr * 1.6) [yMin, yMax] = growTo(yMin, yMax, xr / 1.6);
    const f = eqFrame(xMin, xMax, yMin, yMax, VW, VH);
    const { mapX, mapY, L, T, R, Bm } = f;
    const items = [...f.items];
    const two = pts.length >= 2;
    if (tri && two) items.push(poly([[mapX(0), mapY(0)], [mapX(pts[0][0]), mapY(pts[0][1])], [mapX(pts[1][0]), mapY(pts[1][1])]], { fill: 'gtint', stroke: 'none', sw: 0 }));
    if (showLine && two) items.push(line([mapX(pts[0][0]), mapY(pts[0][1])], [mapX(pts[1][0]), mapY(pts[1][1])], { sw: 2 }));
    if (mid && two) items.push(circle(mapX((pts[0][0] + pts[1][0]) / 2), mapY((pts[0][1] + pts[1][1]) / 2), 3, { fill: 'white', sw: 1.6 }));
    // Axes, the frame, the drawn line and every point's dot are obstacles for a label.
    // Grid lines are not: each label cuts them instead (knockOutGrid), so the grid stays
    // whole apart from a gap where a label sits.
    const obstacles = items.filter(it => !isGridLine(it));
    const dotCentres = pts.map(([px, py]) => [mapX(px), mapY(py)]);
    const labelBoxes = [];
    let clear = true;
    const overlaps = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    pts.forEach(([px, py], i) => {
        const dx = mapX(px), dy = mapY(py), other = pts[1 - i] || pts[0];
        const ox = mapX(other[0]), oy = mapY(other[1]);
        const label = `(${px}, ${py})`, wPx = label.length * 5.2;
        const awayX = dx >= ox ? 1 : -1, awayY = dy <= oy ? -1 : 1;
        // A label at (x, y) with its box: one px of margin round the text, which is an
        // estimate of its ink (the detector's box is the same size or smaller).
        const at = (x, y, anchor) => {
            const x0 = (anchor === 'start' ? x : anchor === 'end' ? x - wPx : x - wPx / 2) - 1;
            return { x, y, anchor, box: { x0, x1: x0 + wPx + 2, y0: y - 10, y1: y + 2 } };
        };
        const diag = (sx, sy) => at(dx + (sx > 0 ? 6 : -6), dy + (sy < 0 ? -6 : 13), sx > 0 ? 'start' : 'end');
        // Diagonal corners first, as before; then beside the point, and above or below it.
        const options = [
            diag(awayX, awayY), diag(-awayX, awayY), diag(awayX, -awayY), diag(-awayX, -awayY),
            at(dx + 6, dy + 4, 'start'), at(dx - 6, dy + 4, 'end'), at(dx, dy - 7, 'middle'), at(dx, dy + 14, 'middle'),
        ];
        let best = null;
        for (const o of options) {
            const b = o.box;
            if (b.x0 < L + 1 || b.x1 > R - 1 || b.y0 < T || b.y1 > Bm) continue;
            if (obstacles.some(it => strokeHitsRect(it, b))) continue;
            if (dotCentres.some(([x, y]) => distRange(x, y, b).near < 3.9)) continue;   // a point's dot is solid
            if (labelBoxes.some(c => overlaps(c, b))) continue;
            // keep clear of the "x" / "y" axis titles in the plot corners
            if (b.x1 > R - 14 && b.y1 > Bm - 12) continue;
            if (b.x0 < L + 12 && b.y0 < T + 11) continue;
            best = o; break;
        }
        if (!best) { best = options[0]; clear = false; }
        labelBoxes.push(best.box);
        items.push(circle(dx, dy, 3.4, { fill: 'm', stroke: 'm', sw: 0 }),
            lbl(best.x, best.y, label, { anchor: best.anchor, missing: true, size: 9 }));
    });
    return { prims: fitPrims(knockOutGrid(items, labelBoxes), 4), clear };
}

// diagram: { type:'rhombus'|'kite', d1, d2, missing:'area'|'d1'|'d2', area? }, drawn to the lengths of its diagonals
function quadDiagonalsPrims({ type, d1, d2, unit, missing, area }) {
    const kite = type === 'kite', k = Math.min(124 / d1, 92 / d2), cx = 104;
    const hw = d1 * k / 2, topY = 18, h = d2 * k, crossY = topY + h * (kite ? 0.36 : 0.5);
    const top = [cx, topY], bot = [cx, topY + h], left = [cx - hw, crossY], right = [cx + hw, crossY];
    const ask = (n, v) => (missing === n ? '?' : `${v}${sfx(unit)}`);
    return fitPrims([
        poly([top, right, bot, left]),
        line(left, right, dashG), line(top, bot, dashG),
        rAng(cx, crossY, 1, 0, 0, -1, 5),
        lbl(left[0] - 6, crossY + 3.5, `d₁ = ${ask('d1', d1)}`, { anchor: 'end', size: 10, p: `d_(1) = ${ask('d1', d1)}`, missing: missing === 'd1' }),
        lbl(top[0], top[1] - 6, `d₂ = ${ask('d2', d2)}`, { size: 10, p: `d_(2) = ${ask('d2', d2)}`, missing: missing === 'd2' }),
        ...(area != null ? [text(right[0] + 16, crossY + 4, `A = ${area}${sfx(unit)}²`, { anchor: 'start', size: 11 })] : [
            lbl(right[0] + 16, crossY - 6, 'A = ?', { anchor: 'start', missing: true, size: 14 }),
            text(right[0] + 16, crossY + 12, 'A = ½d₁d₂', { anchor: 'start', size: 9, op: 0.7, p: 'A = ½ × d_(1) × d_(2)' }),
        ]),
    ], 5);
}

// diagram: { type:'sector', r, theta, missing:'area'|'arc'|'segment', rad? }
//   theta is in degrees; rad: true prints it as a multiple of π, with the radian formulas (Stage 6).
//   'segment' shades the part cut off by the chord.
function sectorPrims({ r, theta, missing, unit, rad = false }) {
    const cx = 78, cy = 78, rPx = Math.min(62, Math.max(50, r * 4));
    const arc = [];
    for (let i = 0; i <= 40; i++) { const a = (theta * Math.PI / 180) * (i / 40); arc.push([cx + rPx * Math.cos(a), cy - rPx * Math.sin(a)]); }
    const isArc = missing === 'arc';
    // Every label takes the first spot clear of both radii, the arc and the labels before it: fixed
    // spots put "r = 6 mm" on the closing radius of a 270° sector and "30°" on a thin one's edge.
    // (The centre dot is drawn last: as an obstacle it crowded the angle out of a small sector.)
    const cut = missing === 'segment', items = [...(cut ? [poly(arc, { fill: 'gshade', stroke: 'none', sw: 0 })] : []), poly([[cx, cy], ...arc], cut ? { fill: 'none', sw: 2 } : { sw: 2 }), ...(cut ? [line(arc[0], arc[40], { sw: 1.6 })] : [])];
    const spot = (s, size, cands, anchor = 'middle') => freeSpot(cands, s, size, anchor, obstaclesOf(items));
    const rS = `r = ${r}${sfx(unit)}`;
    const rHw = labelHalf(rS, 10).hw;
    const rAt = spot(rS, 10, [
        ...[[0.5, 13], [0.55, -13], [0.7, 13], [0.65, -13], [0.8, 22]].map(([f, dy]) => ({ x: cx + rPx * f, y: cy + dy })),
        { x: cx - rPx - LABEL_GAP - 2 - rHw, y: cy + 4 },   // a nearly full circle: beside it, on the left
    ]);
    items.push(text(rAt.x, rAt.y, rS, { size: 10 }));
    // The angle sits on the sector's bisector: inside it where there is room, else just outside the arc.
    const half = (theta / 2) * Math.PI / 180, bx = Math.cos(half), by = -Math.sin(half);
    const tS = rad ? piText(theta * Math.PI / 180) : `${theta}°`, { hw, hh } = labelHalf(tS, 10), ext = hw * Math.abs(bx) + hh * Math.abs(by);
    const tCands = [];
    for (let t = ext + 4; t <= rPx - ext; t += 1) tCands.push({ x: cx + bx * t, y: cy + by * t + centreBase(10) });
    for (const g of [LABEL_GAP, LABEL_GAP + 8]) tCands.push({ x: cx + bx * (rPx + ext + g), y: cy + by * (rPx + ext + g) + centreBase(10) });
    const tAt = spot(tS, 10, tCands);
    items.push(text(tAt.x, tAt.y, tS, { size: 10 }));
    // The unknown and its formula go to the right of the sector, below an angle label that sits there.
    const aS = isArc ? 'ℓ = ?' : 'A = ?';
    const aAt = spot(aS, 14, [-6, 22, 38].map(dy => ({ x: cx + rPx + 18, y: cy + dy })), 'start');
    items.push(lbl(aAt.x, aAt.y, aS, { anchor: 'start', missing: true, size: 14, p: isArc ? 'l = ?' : 'A = ?' }),
        cut ? null : rad ? text(aAt.x, aAt.y + 18, isArc ? 'ℓ = rθ' : 'A = ½r²θ', { anchor: 'start', size: 8, op: 0.7, p: isArc ? 'l = r × θ' : 'A = 1/2 × r² × θ' })
            : text(aAt.x, aAt.y + 18, isArc ? 'ℓ = θ/360·2πr' : 'A = θ/360·πr²', { anchor: 'start', size: 8, op: 0.7, p: isArc ? 'l = θ/360 × 2 × π × r' : 'A = θ/360 × π × r²' }),
        circle(cx, cy, 2.6, { fill: 'g', stroke: 'g', sw: 0 }));
    return fitPrims(items.filter(Boolean), 5);
}

// diagram: { type:'coord-circle', h, k, r }
function coordCirclePrims({ h, k, r }) {
    const f = eqFrame(h - r - 1, h + r + 1, k - r - 1, k + r + 1, 178, 150);
    const cx = f.mapX(h), cy = f.mapY(k);
    return fitPrims([...f.items, circle(cx, cy, r * f.unit, { fill: 'gtint', sw: 2 }), circle(cx, cy, 2.4, { fill: 'm', stroke: 'm', sw: 0 }),
        lbl(cx + 5, cy - 5, `(${h}, ${k})`, { anchor: 'start', missing: true, size: 9 })], 4);
}

// diagram: { type:'semicircle', a } — upper half of x² + y² = a²
function semicirclePrims({ a }) {
    const f = eqFrame(-a - 1, a + 1, -1, a + 1, 178, 150);
    const arc = [];
    for (let i = 0; i <= 48; i++) { const t = Math.PI * (i / 48); arc.push([f.mapX(a * Math.cos(t)), f.mapY(a * Math.sin(t))]); }
    return fitPrims([...f.items, poly(arc, { fill: 'gtint', sw: 2 }),
        circle(f.mapX(-a), f.mapY(0), 2.6, { fill: 'm', stroke: 'm', sw: 0 }), circle(f.mapX(a), f.mapY(0), 2.6, { fill: 'm', stroke: 'm', sw: 0 }),
        // Beside the y-axis, which runs through the centre x: a centred label sat on it.
        text(f.mapX(0) + 4, f.mapY(a) - 7, `r = ${a}`, { size: 9, op: 0.8, anchor: 'start' })], 4);
}

// diagram: { type:'hyperbola', a, h, k } — y = a/(x − h) + k with dashed asymptotes
function hyperbolaPrims({ a, h, k }) {
    const span = 6;
    const f = eqFrame(h - span, h + span, k - span, k + span, 178, 150);
    const axV = f.mapX(h), ayH = f.mapY(k);
    const items = [...f.items,
        line([axV, f.T], [axV, f.Bm], { stroke: 'm', sw: 1.2, dash: true, op: 0.8 }),
        line([f.L, ayH], [f.R, ayH], { stroke: 'm', sw: 1.2, dash: true, op: 0.8 })];
    for (const dir of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= 120; i++) {
            const dx = dir * 0.03 * Math.pow(span / 0.03, i / 120), y = a / dx + k;
            if (Math.abs(y - k) > span * 1.6) continue;
            pts.push([f.mapX(h + dx), f.mapY(y)]);
        }
        // clip each segment to the plot window so the curve runs to the frame edge
        let run = [];
        const flush = () => { if (run.length > 1) items.push(path(run, { sw: 2 })); run = []; };
        for (let i = 1; i < pts.length; i++) {
            const seg = clipSeg(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], f.L, f.T, f.R, f.Bm);
            if (!seg) { flush(); continue; }
            if (!run.length) run.push(seg[0]);
            run.push(seg[1]);
            if (seg[1][0] !== pts[i][0] || seg[1][1] !== pts[i][1]) flush();
        }
        flush();
    }
    items.push(lbl(axV + (a > 0 ? -3 : 3), f.T + 9, `x = ${h}`, { anchor: a > 0 ? 'end' : 'start', missing: true, size: 8 }),
        lbl(a > 0 ? f.L + 3 : f.R - 3, ayH - 4, `y = ${k}`, { anchor: a > 0 ? 'start' : 'end', missing: true, size: 8 }));
    return fitPrims(items, 4);
}

// diagram: { type:'network', degrees:[…], edges:[[i,j]…] }
function networkPrims({ degrees, edges }) {
    const VW = 180, VH = 150, n = degrees.length;
    const cx = VW / 2, cy = VH / 2 + 4, R = Math.min(VW, VH) / 2 - 22;
    const pos = degrees.map((_, i) => { const ang = -Math.PI / 2 + (2 * Math.PI * i) / n; return { x: cx + R * Math.cos(ang), y: cy + R * Math.sin(ang), ang }; });
    const items = edges.map(([a, b]) => line([pos[a].x, pos[a].y], [pos[b].x, pos[b].y], { sw: 1.6, op: 0.85 }));
    pos.forEach((p, i) => {
        items.push(circle(p.x, p.y, 5, { fill: 'white', sw: 2 }),
            lbl(cx + (R + 13) * Math.cos(p.ang), cy + (R + 13) * Math.sin(p.ang) + 3, String(degrees[i]), { missing: true, size: 10 }));
    });
    return fitPrims(items, 5);
}

// ─── Stage 5 Path: circle theorems and distance–time graphs ─────────────────
// diagram: { type:'circle-theorem', pts:[{n, x, y}], edges:[[i,j]|[i,j,'dash']],
//   angles:[{at, from, to, v, right?}], lengths:[{from, to, v}], essential? }
// Point coordinates x, y are in units of the circle's radius, centre O at (0,0);
// index -1 means O. `v` is the label text ('?' is drawn in the missing colour).
// Angle labels sit inside the angle at `at`, between the rays to `from` and `to`.
function circleTheoremPrims({ pts = [], edges = [], angles = [], lengths = [] }, R = 70) {
    const cx = 106, cy = 98;
    const P = (i) => (i < 0 ? [cx, cy] : [cx + pts[i].x * R, cy - pts[i].y * R]);
    const unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const items = [circle(cx, cy, R, { fill: 'tint', sw: 1.8 })];
    for (const [i, j, style] of edges) {
        items.push(path([P(i), P(j)], { sw: 1.5, ...(style === 'dash' ? { dash: true } : {}) }));
    }
    items.push(circle(cx, cy, 2.4, { fill: 'g', stroke: 'g', sw: 0 }));
    // Neighbour directions of a point, and the direction away from every segment that meets it.
    const dirTo = (i, j) => unit([P(j)[0] - P(i)[0], P(j)[1] - P(i)[1]]);
    const nbrs = (i) => edges.flatMap(([a, b]) => (a === i ? [dirTo(i, b)] : b === i ? [dirTo(i, a)] : []));
    const awayDir = (i) => {
        const s = nbrs(i).reduce((acc, v) => [acc[0] + v[0], acc[1] + v[1]], [0, 0]);
        if (Math.hypot(s[0], s[1]) < 1e-6) return i < 0 ? [0, -1] : unit([P(i)[0] - cx, P(i)[1] - cy]);
        return unit([-s[0], -s[1]]);
    };
    const segs = edges.map(([i, j]) => [P(i), P(j)]);
    // True when no segment lies between a point's own label and the point.
    const inView = (V, c) => !segs.some(([p, q]) => {
        const o = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
        const V1 = [V[0] + (c[0] - V[0]) * 0.05, V[1] + (c[1] - V[1]) * 0.05];
        return o(V1, c, p) * o(V1, c, q) < 0 && o(p, q, V1) * o(p, q, c) < 0;
    });
    // The clear position nearest to V for text whose centre lies towards `dir` (or as near to that
    // direction as there is room). `from` is the gap between V and the text.
    const spotAround = (V, s, size, dir, from) => {
        const { hw, hh } = labelHalf(s, size), ob = obstaclesOf(items), cands = [];
        for (let k = 0; k < 36; k++) for (let r = from; r <= from + 24; r += 2) {
            const th = k * Math.PI / 18, d = [Math.cos(th), Math.sin(th)];
            const far = r + Math.min(hw / Math.max(1e-6, Math.abs(d[0])), hh / Math.max(1e-6, Math.abs(d[1])));
            const c = [V[0] + d[0] * far, V[1] + d[1] * far];
            cands.push({ x: c[0], y: c[1] + centreBase(size), c, cost: r - 7 * (d[0] * dir[0] + d[1] * dir[1]) });
        }
        cands.sort((p, q) => p.cost - q.cost);
        return cands.find(c => clearSpot(c, s, size, ob, [], 2.5) && inView(V, c.c)) || cands.find(c => clearSpot(c, s, size, ob, [], 1)) || cands[0];
    };
    pts.forEach((p, i) => { const [x, y] = P(i); items.push(circle(x, y, 2.6, { fill: 'g', stroke: 'g', sw: 0 })); });
    const rays = angles.map(a => [a.from, a.to].map(j => dirTo(a.at, j)));
    angles.forEach((a, k) => {
        const V = P(a.at), [u1, u2] = rays[k];
        if (a.right) items.push(rAng(V[0], V[1], u1[0], u1[1], u2[0], u2[1], 7));
        else items.push(...arcAt(V, P(a.from), P(a.to), 11));
    });
    pts.forEach((p, i) => {
        if (!p.n) return;
        const at = spotAround(P(i), p.n, 11, awayDir(i), 5);
        items.push(lbl(at.x, at.y, p.n, { size: 11 }));
    });
    angles.forEach((a, k) => {
        if (a.v === undefined) return;   // a right-angle mark needs no label
        const V = P(a.at), [u1, u2] = rays[k];
        // Inside the angle; one with no room for its label is labelled just outside its vertex.
        const spot = angleSpot(V, P(a.from), P(a.to), a.v, {
            sizes: [11, 10, 9], ob: obstaclesOf(items), inView, others: angles.filter(o => o.at !== a.at).map(o => P(o.at)),
        }) || { ...spotAround(V, a.v, 11, unit([-u1[0] - u2[0], -u1[1] - u2[1]]), 5), size: 11 };
        items.push(lbl(spot.x, spot.y, a.v, { missing: String(a.v).includes('?'), size: spot.size }));
    });
    for (const L of lengths) {
        // Beside the segment, as close as the text allows, on the side away from the reference point
        // (default: the centre O) where there is room.
        const A = P(L.from), B = P(L.to), M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], Rf = P(L.away ?? -1);
        let n = unit([-(B[1] - A[1]), B[0] - A[0]]);
        if (n[0] * (M[0] - Rf[0]) + n[1] * (M[1] - Rf[1]) < 0) n = [-n[0], -n[1]];
        const ob = obstaclesOf(items);
        let best = null, first = null;
        for (const size of [10, 9]) {
            const { hw, hh } = labelHalf(L.v, size), off = hw * Math.abs(n[0]) + hh * Math.abs(n[1]) + 3.5, cands = [];
            for (const d of [off, off + 4]) for (const f of [0.5, 0.4, 0.6, 0.3, 0.7, 0.8]) for (const sd of [1, -1]) {
                cands.push({ x: A[0] + (B[0] - A[0]) * f + n[0] * d * sd, y: A[1] + (B[1] - A[1]) * f + n[1] * d * sd + centreBase(size), size });
            }
            first ||= cands[0];
            best ||= cands.find(c => clearSpot(c, L.v, size, ob, [], 2.5));
        }
        best ||= first;
        items.push(lbl(best.x, best.y, L.v, { missing: String(L.v).includes('?'), size: best.size }));
    }
    const o = spotAround([cx, cy], 'O', 10, awayDir(-1), 4.5);
    items.push(text(o.x, o.y, 'O', { size: 10 }));
    return fitPrims(items, 6);
}

// diagram: { type:'distance-time', pts:[[t, d], …], xMax, yMax, xStep?, yStep?, start?, xTitle?, yTitle?,
//            parts?:['A', …], name?, other?:{ pts, name }, essential? }
// A journey (or any amount against time) as straight segments. `start` writes the times as clock times
// from that hour, `parts` letters the segments, and `other` is a second line, drawn dashed; `name` labels a line.
const clock = (h) => (h < 12 ? `${h} am` : `${h === 12 ? 12 : h - 12} pm`);
function distanceTimePrims({ pts = [], xMax = 6, yMax = 120, xStep, yStep, start, xTitle = 'Time (h)', yTitle = 'Distance (km)', parts = [], name, other }) {
    const fr = axesFrame({ xMin: 0, xMax, yMin: 0, yMax, W: 250, H: 170, xStep, yStep, xTitle: start == null ? xTitle : 'Time', yTitle, ...(start == null ? {} : { xLabel: (v) => clock(start + v) }) });
    const items = [...fr.items], at = ([t, d]) => [fr.X(t), fr.Y(d)], drawn = [];
    const journey = (points, dash) => {
        drawn.push(path(points.map(at), { sw: 2.2, dash }));
        for (const q of points) drawn.push(circle(...at(q), 2.8, { fill: 'g', stroke: 'g', sw: 0 }));
    };
    journey(pts, false);
    if (other) journey(other.pts, true);
    // Letters and names keep clear of the journeys; the gridlines may pass behind them.
    const names = [];
    const beside = (s, [p, q], [k, ...more], size, side) => {
        const [a, b] = [at(p), at(q)], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / len, (a[0] - b[0]) / len];
        const back = [-n[0], -n[1]], along = [k, ...more].map(f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
        const kept = [...fr.items.filter(it => !isGridLine(it)), ...drawn, ...names], from = kept.length;
        placeLabel(kept, s, along, side ? [side > 0 ? n : back] : [n, back], { size, clear: 3 });
        names.push(...kept.slice(from));
    };
    parts.forEach((s, i) => beside(s, [pts[i], pts[i + 1]], [0.5, 0.4, 0.6], 11));
    // A name goes where its line is furthest from the other one, on the side away from it.
    const level = (points, t) => { const i = points.findIndex(([x], k) => k && x >= t); return i < 0 || t < points[0][0] ? 0 : points[i - 1][1] + (points[i][1] - points[i - 1][1]) * (t - points[i - 1][0]) / (points[i][0] - points[i - 1][0]); };
    const nameLine = (s, points, rest) => {
        const [p, q] = points.slice(-2), gap = (f) => p[1] + (q[1] - p[1]) * f - level(rest, p[0] + (q[0] - p[0]) * f);
        const best = [0.5, 0.35, 0.65, 0.2, 0.8].reduce((f, g) => (Math.abs(gap(g)) > Math.abs(gap(f)) ? g : f));
        beside(s, [p, q], [best], 10, best && Math.sign(gap(best)));
    };
    if (name) nameLine(name, pts, other?.pts ?? [[0, 0], [xMax, 0]]);
    if (other?.name) nameLine(other.name, other.pts, pts);
    return fitPrims([...items, ...drawn, ...names], 4);
}

// ─── public entry points ─────────────────────────────────────────────────────
// A point far outside the circle (a tangent point at a steep angle) can push the
// drawing taller than the canvas allows. Redraw at a smaller radius only then;
// every diagram that already fits is drawn exactly as before.
function circleTheoremFit(d) {
    let p = circleTheoremPrims(d, 70);
    for (let R = 64; p.h > 196 && R >= 40; R -= 6) p = circleTheoremPrims(d, R);
    return p;
}

const BUILDERS = { rectangle: rectanglePrims, 'number-line': numberLinePrims, 'base-ten': baseTenPrims, array: arrayPrims, 'ten-frame': tenFramePrims, shapes: shapesPrims, 'grid-shape': gridShapePrims, ruler: rulerPrims, 'bar-model': barModelPrims, 'picture-graph': pictureGraphPrims, bag: bagPrims, 'scale-dial': scaleDialPrims, calendar: calendarPrims, objects: objectsPrims, jugs: jugsPrims, 'grid-map': gridMapPrims, angles: anglesPrims, protractor: protractorPrims, 'decimal-grid': decimalGridPrims, cubes: cubesPrims, 'sector-graph': sectorGraphPrims, 'divided-bar': dividedBarPrims, 'data-graph': dataGraphPrims, 'right-triangle': rightTrianglePrims, 'triangle-angles': triangleAnglesPrims, 'general-triangle': generalTrianglePrims, 'composite-prism': compositePrismPrims, 'triangle-area': triangleAreaPrims, circle: circlePrims, 'right-triangle-trig': rightTriangleTrigPrims, parabola: parabolaPrims, parallelogram: parallelogramPrims, trapezium: trapeziumPrims, 'parallel-transversal': parallelTransversalPrims, 'straight-line-angles': straightLineAnglesPrims, 'vertically-opposite': verticallyOppositePrims, 'number-plane': numberPlanePrims, rhombus: quadDiagonalsPrims, kite: quadDiagonalsPrims, sector: sectorPrims, 'coord-circle': coordCirclePrims, semicircle: semicirclePrims, hyperbola: hyperbolaPrims, network: networkPrims, 'line-graph': lineGraphPrims, similar: similarPrims, congruent: congruentPrims, 'quad-angles': quadAnglesPrims, 'joined-right-triangles': joinedRightTrianglesPrims, clock: clockPrims, fraction: fractionPrims, scene: scenePrims, bearing: bearingPrims, 'cuboid-diag': cuboidDiagPrims, table: tablePrims, venn: vennPrims, spinner: spinnerPrims, tree: treePrims, solid: solidPrims, 'stem-leaf': stemLeafPrims, 'box-plot': boxPlotPrims, 'box-plots': boxPlotsPrims, 'stem-leaf-b2b': stemLeafB2BPrims, 'dot-plot': dotPlotPrims, scatter: scatterPrims, 'circle-theorem': circleTheoremFit, 'distance-time': distanceTimePrims, histogram: histogramPrims, net: netPrims, compound: compoundPrims, 'area-model': areaModelPrims, balance: balancePrims, machine: machinePrims, 'number-pyramid': numberPyramidPrims, 'angle-parts': anglePartsPrims, pattern: patternPrims, 'factor-tree': factorTreePrims, 'number-venn': numberVennPrims, 'block-rows': blockRowsPrims, figure: figurePrims, 'similar-pair': similarPairPrims,
    choices: (d) => choicesPrims(d, buildPrims),
    // Stage 6: see docs/stages/stage-6-diagrams.md
    curves: curvesPrims, 'slope-field': slopeFieldPrims,
    'weighted-network': weightedNetworkPrims, 'activity-network': activityNetworkPrims, gantt: ganttPrims,
    'normal-curve': normalCurvePrims, density: densityPrims, 'prob-bars': probBarsPrims,
    vectors: vectorsPrims, 'axes-3d': axes3dPrims, 'complex-plane': complexPlanePrims, 'unit-circle': unitCirclePrims,
    'radial-survey': radialSurveyPrims, 'offset-survey': offsetSurveyPrims, 'floor-plan': floorPlanPrims, globe: globePrims, 'tower-3d': tower3dPrims, forces: forcesPrims, revolution: revolutionPrims,
    geometry: geometryPrims, 'solid-figure': solidFigurePrims, 'round-solid': roundSolidPrims, pareto: paretoPrims,
};
const GRAPH_TYPES = new Set(['number-plane', 'parabola', 'coord-circle', 'semicircle', 'hyperbola', 'curves', 'slope-field']);
// The most a diagram is enlarged: its 11 px labels then print at the size of the question's text.
const MAX_SCALE = 0.34;
/**
 * Millimetres per pixel a diagram prints at, in a column `wMM` wide. The preview draws it at the
 * same size (renderDiagramSVG). A small drawing is enlarged, but its labels never outgrow the text.
 */
export function printScale(diagram, prims, wMM = Infinity, ps = 1) {
    // Graph-style diagrams plot at equal x/y scale and carry small tick labels,
    // so (like essential data displays) they get a larger print scale.
    const big = diagram.essential || GRAPH_TYPES.has(diagram.type), tallest = diagram.type === 'choices' ? 84 : 54;
    const k = Math.max(big ? 0.30 : 0.24, Math.min(MAX_SCALE, 28 / prims.h));
    return Math.min(k * ps, wMM / prims.w, tallest * ps / prims.h);
}
/** Height (mm) a primitive diagram wants in a PDF column `wMM` wide. */
export function preferredHeightMM(diagram, wMM, ps, base) {
    const p = buildPrims(diagram);
    return p ? p.h * printScale(diagram, p, wMM, ps) + 2 * ps : base;
}
export const isPrimDiagram = (d) => !!d && d.type in BUILDERS;
export function buildPrims(diagram) {
    const b = diagram && BUILDERS[diagram.type];
    return b ? clearLabels(groupNumbers(b(diagram), diagram)) : null;
}

// Numbers of 1000 or more print grouped, as they do in the question: 35 000. Years stay whole: a row of
// labels that are all between 1800 and 2100. So do the cells of a spreadsheet, as it shows them.
const BIG = /^([−-]?\$?)(\d{4,})((?:\.\d+)?(?: ?(?:[a-zA-Z%°²³\/]{1,4}))?)$/;
function groupNumbers(prims, diagram) {
    if (!prims?.items || diagram.sheet) return prims;
    const big = prims.items.filter(it => it.t === 'text' && BIG.test(String(it.s)));
    const yearly = (it) => /^(?:1[89]|20)\d\d$/.test(String(it.s));
    for (const it of big) {
        const row = big.filter(o => Math.abs(o.y - it.y) < 1), column = big.filter(o => Math.abs(o.x - it.x) < 1);
        if (yearly(it) && (diagram.type === 'table' ? column.every(yearly) : row.length > 1 && row.every(yearly))) continue;
        it.grouped = true;
    }
    const list = big.filter(it => it.grouped);
    if (!list.length) return prims;
    for (const it of list) { it.s = String(it.s).replace(BIG, (_, a, d, c) => a + d.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + c); delete it.grouped; }
    // The longer labels may need a slightly wider canvas.
    const b = bboxOf(list), left = Math.max(0, 1 - b.x0), right = Math.max(0, b.x1 + 1 - prims.w);
    if (left) for (const it of prims.items) { if (it.pts) it.pts = it.pts.map(([x, y]) => [x + left, y]); if (it.x != null) it.x += left; if (it.cx != null) it.cx += left; }
    prims.w = Math.ceil(prims.w + left + right);
    return prims;
}

// A label drawn over a stroke moves to the nearest clear spot, keeping its anchor, so no
// label sits on a line. Labels already clear do not move. A spot must lie inside the
// canvas, off every stroke and off the other labels.
const LABEL_NUDGES = [];
for (let d = 2; d <= 18; d += 2) for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) LABEL_NUDGES.push([ux * d, uy * d]);
function clearLabels(prims) {
    if (!prims || !prims.items) return prims;
    let items = prims.items;
    const isStroke = it => it.t === 'path' || it.t === 'poly' || it.t === 'circle';
    const boxOf = (it, x = it.x, y = it.y) => {
        const w = String(it.s).length * it.size * 0.5;
        const x0 = it.anchor === 'end' ? x - w : it.anchor === 'start' ? x : x - w / 2;
        return { x0, x1: x0 + w, y0: y - it.size * 0.72, y1: y };
    };
    const hits = (b, list) => list.some(s => strokeHitsRect(s, { x0: b.x0 + 0.5, y0: b.y0 + 0.5, x1: b.x1 - 0.5, y1: b.y1 - 0.5 }));
    // The glyph box above is tight, for finding strokes. The canvas check uses the
    // label's full extent, as fitPrims and the diagram tests do: 0.55 em a character
    // wide (the PDF's font runs wider than the preview's) and one em above the
    // baseline (cap height plus accents), so a moved label is never cut off.
    const inCanvas = (it, x, y) => {
        const w = String(it.s).length * it.size * 0.55;
        const x0 = it.anchor === 'end' ? x - w : it.anchor === 'start' ? x : x - w / 2;
        return x0 >= 0 && y - it.size >= 0 && x0 + w <= (prims.w ?? Infinity) && y <= (prims.h ?? Infinity);
    };
    const overlaps = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    const grow = (b, m) => ({ x0: b.x0 - m, x1: b.x1 + m, y0: b.y0 - m, y1: b.y1 + m });
    const texts = items.filter(it => it.t === 'text' && it.size && it.s != null);
    for (const it of texts) {
        if (!hits(boxOf(it), items.filter(isStroke))) continue;
        // Grid lines are not obstacles here: where a label lands, they are cut (knockOutGrid).
        const obstacles = items.filter(s => isStroke(s) && !isGridLine(s));
        const others = texts.filter(o => o !== it).map(o => boxOf(o));
        for (const [dx, dy] of [[0, 0], ...LABEL_NUDGES]) {
            const b = boxOf(it, it.x + dx, it.y + dy);
            if (!inCanvas(it, it.x + dx, it.y + dy) || hits(b, obstacles) || others.some(o => overlaps(grow(o, 1), grow(b, 1)))) continue;
            it.x += dx; it.y += dy;
            items = knockOutGrid(items, [b]);
            break;
        }
    }
    prims.items = items;
    return prims;
}

// ─── SVG adapter ─────────────────────────────────────────────────────────────
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const STROKE = { g: GC, m: MC, l: 'currentColor', f: 'currentColor', none: 'none' };
function strokeAttr(o) {
    const col = STROKE[o.stroke] || 'currentColor';
    const op = o.op != null ? o.op : (o.stroke === 'l' ? 0.6 : o.stroke === 'f' ? 0.18 : null);
    return `stroke="${col}" stroke-width="${o.sw ?? 1.5}"` + (op != null ? ` stroke-opacity="${op}"` : '') +
        (o.dash ? ' stroke-dasharray="4 3"' : '') + ' stroke-linejoin="round" stroke-linecap="round"';
}
function fillAttr(f) {
    if (typeof f === 'string' && f[0] === '#') return `fill="${f}" fill-opacity="0.85"`;
    switch (f) {
        case 'tint':  return 'fill="currentColor" fill-opacity="0.07"';
        case 'gtint': return `fill="${GC}" fill-opacity="0.13"`;
        case 'gshade': return `fill="${GC}" fill-opacity="0.32"`;
        case 'mtint': return `fill="${MC}" fill-opacity="0.12"`;
        case 'white': return 'fill="white"';
        case 'g':     return `fill="${GC}"`;
        case 'm':     return `fill="${MC}"`;
        case 'l':     return 'fill="currentColor"';
        default:      return 'fill="none"';
    }
}
const pts2s = (pts) => pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

// What the drawing is, for a screen reader: its type and every label on it.
const TYPE_NAMES = {
    'right-triangle': 'right-angled triangle', 'right-triangle-trig': 'right-angled triangle', 'general-triangle': 'triangle',
    'triangle-angles': 'triangle', 'triangle-area': 'triangle', 'quad-angles': 'quadrilateral', 'composite-prism': 'two rectangular prisms',
    similar: 'similar triangles', congruent: 'two triangles', scene: 'sketch', 'cuboid-diag': 'rectangular prism',
    'line-graph': 'graph on a number plane', 'coord-circle': 'circle on a number plane', semicircle: 'semicircle on a number plane',
    'stem-leaf': 'stem-and-leaf plot', 'stem-leaf-b2b': 'back-to-back stem-and-leaf plot', scatter: 'scatter plot', tree: 'tree diagram',
    venn: 'Venn diagram', 'circle-theorem': 'circle geometry', 'distance-time': 'distance-time graph', bearing: 'bearings diagram', net: 'net of a solid', compound: 'compound shape', cubes: 'stack of cubes',
    'sector-graph': 'sector graph', 'divided-bar': 'divided bar graph', 'data-graph': 'graph of data',
    'area-model': 'rectangle cut into parts', 'angle-parts': 'angles side by side', pattern: 'growing pattern', 'factor-tree': 'factor tree', 'number-venn': 'Venn diagram of numbers', 'block-rows': 'rows of equal blocks', balance: 'balance scale', machine: 'function machine',
    curves: 'graph', 'slope-field': 'slope field', 'weighted-network': 'network', 'activity-network': 'activity network', gantt: 'Gantt chart', 'normal-curve': 'normal distribution', density: 'graph of a distribution', 'prob-bars': 'column graph of probabilities',
    vectors: 'vector diagram', 'axes-3d': 'three-dimensional axes', 'complex-plane': 'complex plane', 'unit-circle': 'unit circle',
    'radial-survey': 'survey of a block of land', 'offset-survey': 'survey of a block of land', 'floor-plan': 'plan', 'tower-3d': 'tower seen from two points on the ground', forces: 'diagram of forces', revolution: 'solid of revolution',
    geometry: 'figure', 'solid-figure': 'solid', 'round-solid': 'solid', pareto: 'Pareto chart',
};
export function describeDiagram(diagram, prims) {
    if (diagram.type === 'choices') return `Diagram: four drawings to choose from. ${diagram.options.map((o, i) => `${'ABCD'[i]}: ${describeDiagram(o, buildPrims(o)).replace('Diagram: ', '')}`).join('. ')}`;
    const name = diagram.type === 'solid' ? String(diagram.kind || 'solid').replace(/-/g, ' ') : TYPE_NAMES[diagram.type] || diagram.type.replace(/-/g, ' ');
    const labels = prims.items.filter(it => it.t === 'text').map(it => String(it.s).trim()).filter(Boolean);
    return `Diagram: ${name}${labels.length ? `. Labels: ${labels.slice(0, 60).join(', ')}` : ''}`;
}

export function primsToSVG(prims, label = '', widthMM = null) {
    let inner = '';
    for (const it of prims.items) {
        if (it.t === 'poly')        inner += `<polygon points="${pts2s(it.pts)}" ${fillAttr(it.fill)} ${strokeAttr(it)}/>`;
        else if (it.t === 'path')   inner += `<polyline points="${pts2s(it.pts)}" fill="none" ${strokeAttr(it)}/>`;
        else if (it.t === 'circle') inner += `<circle cx="${it.cx.toFixed(1)}" cy="${it.cy.toFixed(1)}" r="${it.r}" ${fillAttr(it.fill)} ${strokeAttr(it)}/>`;
        else if (it.t === 'text') {
            const fill = STROKE[it.color] || 'currentColor';
            inner += `<text x="${it.x.toFixed(1)}" y="${it.y.toFixed(1)}" text-anchor="${it.anchor}" fill="${fill}" ` +
                `font-size="${it.size}" font-weight="${it.bold || it.color === 'm' ? 'bold' : 'normal'}" font-family="Inter,sans-serif"` +
                (it.op != null && it.op < 1 ? ` opacity="${it.op}"` : '') + `>${esc(trueMinus(it.s))}</text>`;
        }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${prims.w} ${prims.h}" ` +
        `width="${prims.w}" height="${prims.h}" ${label ? `role="img" aria-label="${esc(label).replace(/"/g, '&quot;')}"` : 'aria-hidden="true"'} class="geo-diagram-svg"` +
        `${widthMM ? ` style="--print-w:${widthMM.toFixed(1)}mm"` : ''}>${inner}</svg>`;
}
