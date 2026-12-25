// renderers/diagramSections.js
// Solids drawn from a cross-section: prisms of any shape, solids with a part removed, and tanks of
// water. They are extra kinds of the 'solid' diagram (solidPrims in diagramPrims.js adds the block
// that says what to find).
//
//   'trapezium-prism' {a,b,ht,L}     a is the lower parallel side, b the upper one
//   'right-prism'     {a,b,c,L}      right-angled triangle: legs a (base) and b, hypotenuse c
//   'half-cylinder'   {r|d,L}        lying on its flat face
//   'pipe'            {R,r,L}        a hollow cylinder lying down
//   'steps'           {l1,h1,l2,h2,w}  a block on a block, level at one end
//   'groove'          {l,w,h,b,t}    a box with a triangular channel along its length
//   'end-area'        {A,L,n?}       a prism known by the area of its end; n is the end's sides (4, 5 or 6)
//   'bored'           {l,w,h,hole}   a box with a hole through its height: hole {l,w} or {r}
//   'tank'            {l,w,h,depth?} an open box, filled to `depth`. The depth is labelled, unless `gap` (the
//                     distance from the top) or `shown` (text such as "3/4 full") is given. `water` is text
//                     such as "96 L", written in the water
//
// extrude() finds the hidden lines by measuring: a point on an edge is hidden when a face nearer
// the front covers it.
import {
    poly, path, line, circle, lbl, text, rAng, ellipsePts, dimTicks, centreBase, dashG, sfx, bboxOf, placeLabel,
} from './diagramKit.js';

const area2 = (P) => P.reduce((t, [x, y], i) => { const [p, q] = P[(i + 1) % P.length]; return t + x * q - p * y; }, 0);
const inside = ([x, y], P) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [a, b] = P[i], [p, q] = P[j];
        if (b > y !== q > y && x < (p - a) * (y - b) / (q - b) + a) c = !c;
    }
    return c;
};
const edgeDist = ([x, y], P) => Math.min(...P.map(([a, b], i) => {
    const [p, q] = P[(i + 1) % P.length], L = (p - a) ** 2 + (q - b) ** 2 || 1;
    const u = Math.max(0, Math.min(1, ((x - a) * (p - a) + (y - b) * (q - b)) / L));
    return Math.hypot(x - a - u * (p - a), y - b - u * (q - b));
}));

/**
 * The solid swept by moving a face along the screen vector D, away from the viewer.
 * @param {number[][]} face the near face, in pixels
 * @param {number[]} D the sweep
 * @param {{ smooth?: boolean|((i:number)=>boolean), holes?: {pts:number[][], smooth?:boolean, far?:boolean}[], dashed?: boolean }} [opts]
 *   smooth: vertices on a curve, which have no edge of their own; dashed: false leaves the hidden edges out;
 *   a hole's far: false leaves out its rim at the back
 */
function extrude(face, D, { smooth = false, holes = [], dashed = true } = {}) {
    const loops = [{ pts: face, smooth }, ...holes].map(({ pts, smooth: s = false, far = true }, k) => {
        // turn every loop so that the solid is on the same side of each edge
        const flip = (area2(pts) > 0) === (k > 0), P = flip ? [...pts].reverse() : pts, n = P.length;
        const soft = (i) => (typeof s === 'function' ? s(flip ? n - 1 - i : i) : s);
        const seen = P.map(([x, y], i) => { const [p, q] = P[(i + 1) % n]; return (q - y) * D[0] - (p - x) * D[1] > 1e-6; });
        return { P, n, soft, seen, far };
    });
    const at = ([x, y], t) => [x + D[0] * t, y + D[1] * t];
    // the depth at which the side face on edge i covers a screen point, or null
    const depth = ({ P, n }, i, [x, y]) => {
        const [a, b] = P[i], [p, q] = P[(i + 1) % n], det = (p - a) * D[1] - (q - b) * D[0];
        if (Math.abs(det) < 1e-9) return null;
        const u = ((x - a) * D[1] - (y - b) * D[0]) / det, t = ((p - a) * (y - b) - (q - b) * (x - a)) / det;
        return u > 0.005 && u < 0.995 && t >= 0 && t <= 1 ? t : null;
    };
    const hidden = (s, T) => {
        if (T > 0.02 && inside(s, face) && edgeDist(s, face) > 0.7 && !holes.some(h => inside(s, h.pts))) return true;
        return loops.some(l => l.P.some((_, i) => { const t = depth(l, i, s); return t != null && t < T - 0.03; }));
    };
    // cuts a polyline (points with their depth) into seen and hidden runs
    const dashes = [], strokes = [];
    const draw = (pts) => {
        const run = [];
        for (let i = 0; i < pts.length - 1; i++) {
            const [a, Ta] = pts[i], [b, Tb] = pts[i + 1], m = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5));
            for (let j = 0; j < m; j++) {
                const p = (v) => [a[0] + (b[0] - a[0]) * v / m, a[1] + (b[1] - a[1]) * v / m];
                run.push({ p: p(j), q: p(j + 1), h: hidden(p(j + 0.5), Ta + (Tb - Ta) * (j + 0.5) / m), end: j === m - 1 });
            }
        }
        for (let i = 0; i < run.length;) {
            let j = i;
            const keep = [run[i].p];
            while (j < run.length && run[j].h === run[i].h) { if (run[j].end || j === run.length - 1 || run[j + 1].h !== run[i].h) keep.push(run[j].q); j++; }
            if (Math.hypot(keep[0][0] - keep.at(-1)[0], keep[0][1] - keep.at(-1)[1]) > 2 || keep.length > 3) (run[i].h ? dashes : strokes).push(keep);
            i = j;
        }
    };
    const sides = [];
    for (const l of loops) {
        const { P, n, soft, seen } = l;
        P.forEach((V, i) => {
            const before = seen[(i + n - 1) % n];
            if (!soft(i) || before !== seen[i]) draw([[V, 0], [at(V, 1), 1]]);
        });
        if (l.far) draw([...P, P[0]].map(V => [at(V, 1), 1]));
        if (l === loops[0]) for (let i = 0; i < n; i++) {
            // neighbouring faces of a curve are shaded as one
            if (!seen[i] || (soft(i) && seen[(i + n - 1) % n])) continue;
            const pts = [P[i]], faces = [];
            for (let j = i; ; j = (j + 1) % n) { faces.push(j); pts.push(P[(j + 1) % n]); if (!soft((j + 1) % n) || !seen[(j + 1) % n] || faces.length > n) break; }
            sides.push({ faces, pts: [...pts, ...[...pts].reverse().map(V => at(V, 1))] });
        }
    }
    // the deepest side first
    const over = (f, s) => { for (const i of f.faces) { const t = depth(loops[0], i, s); if (t != null) return t; } return null; };
    const behind = (f, g) => {
        for (const i of f.faces) for (let a = 1; a < 10; a++) for (let t = 0.05; t < 1; t += 0.1) {
            const [V, W] = [loops[0].P[i], loops[0].P[(i + 1) % loops[0].n]], s = at([V[0] + (W[0] - V[0]) * a / 10, V[1] + (W[1] - V[1]) * a / 10], t);
            const d = over(g, s);
            if (d != null && d < t - 0.03) return true;
        }
        return false;
    };
    const shade = (pts, fill = 'tint') => [poly(pts, { fill: 'white', stroke: 'none', sw: 0 }), poly(pts, { fill, stroke: 'none', sw: 0 })];
    const items = [], left = [...sides];
    while (left.length) {
        const i = Math.max(0, left.findIndex(f => !left.some(g => g !== f && behind(g, f))));
        items.push(...shade(left.splice(i, 1)[0].pts));
    }
    items.push(...shade(face, 'gtint'), ...holes.flatMap(h => shade(h.pts, 'gshade')));
    items.push(...(dashed ? dashes : []).map(p => path(p, { dash: true, op: 0.55, sw: 1.3 })), ...strokes.map(p => path(p, { sw: 1.8 })));
    items.push(poly(face, { fill: 'none', sw: 1.8 }), ...holes.map(h => poly(h.pts, { fill: 'none', sw: 1.6 })));
    return items;
}

// A cross-section in its own units (y up) → pixels, with the sweep for a length L beside it.
function placed(section, L) {
    const xs = section.map(p => p[0]), ys = section.map(p => p[1]);
    const [x0, y1, w, h] = [Math.min(...xs), Math.max(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    const k = Math.min(104 / w, 78 / h), run = Math.max(30, Math.min(66, 0.5 * L * k));
    return { M: ([x, y]) => [(x - x0) * k, (y1 - y) * k], k, D: [run * 0.84, -run * 0.54] };
}
// The face of a box seen from above, for a hole cut down through it.
function topFace(l, w, h, wide = 112) {
    const k = Math.min(wide / l, 1.4 * 72 / h, 110 / w), a = [w * k * 0.5, -w * k * 0.36], H = Math.max(26, Math.min(76, h * k));
    return { at: (x, y) => [x * k + a[0] * y / w, a[1] * y / w], H };
}

const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const DIM = { stroke: 'l', sw: 1, op: 0.7 };

/**
 * The drawing of one of the kinds above, with its labels, or null for a kind it doesn't know.
 * @param {string} kind
 * @param {Object} dims a number is given its unit; a string ("1.2 m", "w") is written as it is
 * @param {string} unit
 * @param {string} [find] the key of the measurement to mark with "?"
 */
export function sectionPrims(kind, dims, unit, find) {
    const items = [], NAME = { ht: 'h', b1: 'b' };
    const val = (v) => (typeof v === 'number' ? `${v}${sfx(unit)}` : String(v));
    const say = (key, name = NAME[key] || key) => (key === find ? { s: `${name} = ?`, asked: true } : { s: `${name} = ${val(dims[key])}`, asked: false });
    const plain = (key, name) => (key === find ? { s: `${name || key} = ?`, asked: true } : { s: val(dims[key]), asked: false });
    const put = ({ s, asked }, m, ways, clear) => placeLabel(items, s, m, ways, { asked, size: 10, clear });
    const right = (V, D) => mid(V, [V[0] + D[0], V[1] + D[1]]);
    // the middle of a front edge, and of the back edge that matches it
    const both = (V, W, D) => { const m = mid(V, W); return [m, [m[0] + D[0], m[1] + D[1]]]; };
    // a vertical measurement on the left, with its own line
    const upright = (l, x, y0, y1) => { items.push(...dimTicks([x, y0], [x, y1], 3, DIM)); put(l, [x, (y0 + y1) / 2], [[-1, 0]]); };
    // a note above the solid with a line to the part it names
    const note = ({ s, asked }, to) => {
        const b = bboxOf(items), y = b.y0 - 11, x = Math.max(b.x0 + s.length * 2.8, to[0] - 14);
        items.push(line([x, y + 4], to, DIM), circle(to[0], to[1], 1.5, { fill: 'l', stroke: 'l', sw: 0 }), lbl(x, y, s, { missing: asked, size: 10 }));
    };

    if (kind === 'trapezium-prism') {
        const { a, b, ht, L } = dims, off = (b - a) / 2;
        const { M, D } = placed([[0, 0], [a, 0], [a + off, ht], [-off, ht]], L), P = [[0, 0], [a, 0], [a + off, ht], [-off, ht]].map(M);
        items.push(...extrude(P, D));
        put(plain('a'), mid(P[0], P[1]), [[0, 1]]);
        put(plain('b'), both(P[2], P[3], D), [[0, -1]]);
        upright(plain('ht', 'h'), -10, P[0][1], P[3][1]);
        put(plain('L'), right(P[1], D), [[0.6, 0.8]]);
    } else if (kind === 'right-prism') {
        const { a, b, L } = dims, S = [[0, 0], [a, 0], [0, b]], { M, D } = placed(S, L), P = S.map(M);
        items.push(...extrude(P, D), rAng(...P[0], 1, 0, 0, -1, 6, 1));
        put(plain('a'), mid(P[0], P[1]), [[0, 1]]);
        put(plain('b'), mid(P[0], P[2]), [[-1, 0]]);
        const n = [P[1][1] - P[2][1], P[1][0] - P[2][0]], h = Math.hypot(...n);
        put(plain('c'), both(P[1], P[2], D), [[n[0] / h, -n[1] / h]]);
        put(plain('L'), right(P[1], D), [[0.6, 0.8]]);
    } else if (kind === 'half-cylinder') {
        const r = dims.r ?? dims.d / 2, L = dims.L, S = [[r, 0], ...ellipsePts(0, 0, r, r, 0, Math.PI, 40).slice(1, -1), [-r, 0]];
        const { M, D } = placed(S, typeof L === 'number' ? L : 2 * r), P = S.map(M), O = M([0, 0]);
        items.push(...extrude(P, D, { smooth: (i) => i > 0 && i < P.length - 1 }), circle(...O, 1.8, { fill: 'g', stroke: 'g', sw: 0 }));
        if (dims.r != null) {
            const E = M([-r * 0.64, r * 0.768]);
            items.push(line(O, E, dashG));
            put(say('r'), mid(O, E), [[1, -0.2], [-0.8, 0.6]]);
        } else put(say('d'), O, [[0, 1]]);
        put(plain('L'), right(P[0], D), [[0.6, 0.8]]);
    } else if (kind === 'pipe') {
        const { R, r, L } = dims, big = Number(R) || 10, small = Number(r) || big * 0.6, ring = (q) => ellipsePts(0, 0, q, q, 0, 2 * Math.PI, 56).slice(0, -1);
        const { M, D } = placed(ring(big), L), P = ring(big).map(M), O = M([0, 0]);
        items.push(...extrude(P, D, { smooth: true, dashed: false, holes: [{ pts: ring(small).map(M), smooth: true, far: false }] }));
        // each radius runs to its own circle and on to its label outside the pipe
        for (const [key, q, turn] of [['R', big, 0.42], ['r', small, -0.42]]) {
            const u = [-Math.cos(turn), Math.sin(turn)], E = M([u[0] * q, u[1] * q]), F = M([u[0] * big * 1.12, u[1] * big * 1.12]);
            items.push(line(O, E, { sw: 1.4 }), circle(...E, 1.5, { fill: 'g', stroke: 'g', sw: 0 }));
            if (key === 'r') items.push(line(E, F, DIM));
            const l = say(key);
            items.push(lbl(F[0] - 4, F[1] + centreBase(10), l.s, { anchor: 'end', missing: l.asked, size: 10 }));
        }
        items.push(circle(...O, 1.8, { fill: 'g', stroke: 'g', sw: 0 }));
        const s = Math.hypot(...D), E = [O[0] - D[1] / s * (P[0][0] - O[0]), O[1] + D[0] / s * (P[0][0] - O[0])];
        put(plain('L'), right(E, D), [[0.55, 0.83]]);
    } else if (kind === 'steps') {
        const { l1, h1, l2, h2, w } = dims, S = [[0, 0], [l1, 0], [l1, h1], [l2, h1], [l2, h1 + h2], [0, h1 + h2]];
        const { M, D } = placed(S, w), P = S.map(M), J = M([0, h1]);
        items.push(...extrude(P, D), line(J, P[3], dashG));
        put(plain('l1'), mid(P[0], P[1]), [[0, 1]]);
        put(plain('l2'), both(P[4], P[5], D), [[0, -1]]);
        upright(plain('h1'), -10, P[0][1], J[1]);
        upright(plain('h2'), -10, J[1], P[5][1]);
        put(plain('w'), right(P[1], D), [[0.6, 0.8]]);
    } else if (kind === 'groove') {
        const { l, w, h, b, t } = dims, S = [[0, 0], [w, 0], [w, h], [(w + b) / 2, h], [w / 2, h - t], [(w - b) / 2, h], [0, h]];
        const { M, D } = placed(S, l), P = S.map(M);
        items.push(...extrude(P, D));
        put(plain('w'), mid(P[0], P[1]), [[0, 1]]);
        upright(plain('h'), -10, P[0][1], P[6][1]);
        put(plain('l'), right(P[1], D), [[0.6, 0.8]]);
        note({ s: `groove: base ${val(b)}, height ${val(t)}` }, [P[4][0], P[4][1] - 3]);
    } else if (kind === 'end-area') {
        const END = { 4: [[0, 0], [10, 0], [8, 6], [2, 6]], 5: [[1, 0], [9, 0], [11, 4], [6, 7.5], [0, 5]], 6: [[2.4, 0], [7.2, 0], [9.6, 4.16], [7.2, 8.31], [2.4, 8.31], [0, 4.16]] }[dims.n || 6];
        const { M, D } = placed(END, 0.7 * dims.L), P = END.map(M), c = mid([Math.min(...P.map(p => p[0])), 0], [Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))]);
        items.push(...extrude(P, D, { dashed: false }), text(c[0], c[1] + centreBase(10), `A = ${val(dims.A)}²`, { size: 10 }));
        const low = P[1];
        put(plain('L'), right(low, D), [[0.6, 0.8]]);
    } else if (kind === 'bored') {
        const { l, w, h, hole } = dims, { at, H } = topFace(l, w, h), F = [at(0, 0), at(l, 0), at(l, w), at(0, w)], D = [0, H];
        const known = (v, d) => (typeof v === 'number' ? v : d);
        const [hl, hw] = [known(hole.l, l / 2), known(hole.w, w * 0.45)], [x, y] = [(l - hl) / 2, (w - hw) / 2], hr = known(hole.r, Math.min(l, w) / 4);
        const round = hole.r != null, pts = round ? ellipsePts(0, 0, hr, hr, 0, 2 * Math.PI, 48).slice(0, -1).map(([a, b]) => at(l / 2 + a, w / 2 + b))
            : [at(x, y), at(x + hl, y), at(x + hl, y + hw), at(x, y + hw)];
        items.push(...extrude(F, D, { holes: [{ pts, smooth: round }] }));
        put(plain('l'), [F[0][0] / 2 + F[1][0] / 2, H], [[0, 1]]);
        upright(plain('h'), -10, H, 0);
        put(plain('w'), [mid(F[1], F[2])[0], mid(F[1], F[2])[1] + H], [[0.6, 0.8]]);
        const asked = round ? hole.r === '?' : typeof hole.w !== 'number';
        note({ s: round ? `hole: r = ${val(hole.r)}` : `hole: ${val(hole.l)} × ${val(hole.w)}`, asked }, at(l / 2, w / 2));
    } else if (kind === 'tank') {
        const { l, w, h, depth } = dims, { at, H } = topFace(l, w, h, 150), F = [at(0, 0), at(l, 0), at(l, w), at(0, w)];
        items.push(...extrude(F, [0, H]).filter(it => it.fill !== 'gtint'));
        if (depth != null) {
            // how full it is drawn: the depth given, or part full when that is the question
            const d = Math.max(0.12, Math.min(0.92, depth === '?' || find === 'depth' ? 0.6 : depth / h)) * H, y = H - d, low = (p, q) => [p[0], p[1] + q];
            items.push(poly([low(F[0], y), low(F[1], y), low(F[2], y), low(F[2], H), low(F[1], H), low(F[0], H)], { fill: 'gshade', stroke: 'none', sw: 0 }),
                poly([low(F[0], y), low(F[1], y), low(F[2], y), low(F[3], y)], { fill: 'gtint', sw: 1.1, dash: true }));
            // the amount of water sits clear of the dashed back edge of the base, in the taller part
            const back = -F[2][1];
            if (dims.water) items.push(text(F[1][0] / 2, (back > d - back ? H - back / 2 : H - (d + back) / 2) + centreBase(10), dims.water, { size: 10 }));
            const X = F[2][0] + 9, base = F[2][1] + H, [from, to] = dims.gap ? [base - H, base - d] : [base, base - d];
            const s = depth === '?' || find === 'depth' ? { s: 'depth = ?', asked: true } : { s: dims.gap ? val(dims.gap) : dims.shown || `${val(depth)} deep`, asked: false };
            items.push(...(dims.shown ? [] : dimTicks([X, from], [X, to], 3, DIM)));
            items.push(lbl(X + (dims.shown ? 0 : 7), (from + to) / 2 + centreBase(10), s.s, { anchor: 'start', missing: s.asked, size: 10 }));
        }
        put(plain('l'), [F[1][0] / 2, H], [[0, 1]]);
        if (h != null) upright(plain('h'), -10, H, 0);
        put(plain('w'), [mid(F[1], F[2])[0], mid(F[1], F[2])[1] + H], [[0.6, 0.8]]);
    } else return null;
    return items;
}
