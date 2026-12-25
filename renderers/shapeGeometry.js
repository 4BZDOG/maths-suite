// renderers/shapeGeometry.js
// The named two-dimensional shapes the primary diagrams draw, as corner points, and the facts the
// question generators ask about them (sides, corners, right angles, lines of symmetry). The
// drawing (diagramShapes.js) and the questions read the same points, so a question about a
// drawing can never disagree with it.
//
// Points are centred on the origin, y down, in order round the shape. Corner 0 is listed first;
// side k runs from corner k to corner k + 1. Curved shapes have no corners: `curve` names them.

const regular = (n, r = 24, start = -90) => Array.from({ length: n }, (_, i) => {
    const a = ((start + (360 * i) / n) * Math.PI) / 180;
    return [r * Math.cos(a), r * Math.sin(a)];
});

export const SHAPE_KINDS = {
    'triangle':        { name: 'triangle', pts: regular(3, 26) },
    'tri-isosceles':   { name: 'triangle', pts: [[0, -26], [15, 20], [-15, 20]] },
    'tri-scalene':     { name: 'triangle', pts: [[-26, 18], [26, 18], [-14, -20]] },
    'tri-right':       { name: 'triangle', pts: [[-14, -24], [-14, 18], [30, 18]] },
    'tri-obtuse':      { name: 'triangle', pts: [[-18, 16], [28, 16], [-32, -10]] },
    'square':          { name: 'square', pts: [[-19, -19], [19, -19], [19, 19], [-19, 19]] },
    'rectangle':       { name: 'rectangle', pts: [[-28, -14], [28, -14], [28, 14], [-28, 14]] },
    'rhombus':         { name: 'rhombus', pts: [[0, -25], [16, 0], [0, 25], [-16, 0]] },
    'parallelogram':   { name: 'parallelogram', pts: [[-14, -15], [28, -15], [14, 15], [-28, 15]] },
    'trapezium':       { name: 'trapezium', pts: [[-13, -15], [13, -15], [28, 15], [-28, 15]] },
    'kite':            { name: 'kite', pts: [[0, -22], [18, -8], [0, 26], [-18, -8]] },
    'quad-irregular':  { name: 'quadrilateral', pts: [[-24, -6], [14, -22], [26, 18], [-10, 14]] },
    'pentagon':        { name: 'pentagon', pts: regular(5, 25) },
    'pentagon-irr':    { name: 'pentagon', pts: [[-19, -20], [11, -25], [25, 4], [3, 22], [-23, 11]] },
    'pentagon-house':  { name: 'pentagon', pts: [[0, -30], [21, -6], [21, 21], [-21, 21], [-21, -6]] },
    'hexagon':         { name: 'hexagon', pts: regular(6, 25, -60) },
    'hexagon-irr':     { name: 'hexagon', pts: [[-21, -23], [1, -23], [1, 0], [22, 0], [22, 22], [-21, 22]] },
    'heptagon':        { name: 'heptagon', pts: regular(7, 25) },
    'octagon':         { name: 'octagon', pts: regular(8, 25, -90 + 22.5) },
    'octagon-irr':     { name: 'octagon', pts: [[-23, -20], [-8, -20], [-8, 6], [8, 6], [8, -20], [23, -20], [23, 22], [-23, 22]] },
    'circle':          { name: 'circle', curve: 'circle' },
    'oval':            { name: 'oval', curve: 'oval' },
    'semicircle':      { name: 'semicircle', curve: 'semicircle' },
};

/** The corner points of a shape kind, turned `rot` degrees clockwise (curves give []). */
export function shapeCorners(kind, rot = 0) {
    const k = SHAPE_KINDS[kind];
    if (!k || !k.pts) return [];
    const a = (rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    return k.pts.map(([x, y]) => [x * c - y * s, x * s + y * c]);
}

const near = (a, b, tol) => Math.abs(a - b) <= tol;

/** Lengths of the sides, side k from corner k to corner k + 1. */
export function sideLengths(pts) {
    return pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
}

/** Interior angle at each corner, in degrees (the shapes are simple polygons, drawn either way round). */
export function cornerAngles(pts) {
    const n = pts.length, turn = Math.sign(pts.reduce((t, [x, y], i) => { const [p, q] = pts[(i + 1) % n]; return t + x * q - p * y; }, 0)) || 1;
    return pts.map((v, i) => {
        const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
        const u = [a[0] - v[0], a[1] - v[1]], w = [b[0] - v[0], b[1] - v[1]];
        const cross = u[0] * w[1] - u[1] * w[0], dot = u[0] * w[0] + u[1] * w[1];
        let deg = (Math.atan2(Math.abs(cross), dot) * 180) / Math.PI;
        // A reflex corner turns the other way from the shape's own direction.
        if (Math.sign(cross) === turn) deg = 360 - deg;
        return deg;
    });
}

export const rightAngleCount = (pts) => cornerAngles(pts).filter(a => near(a, 90, 0.5)).length;

/** A point named by `ref`: a corner number, or 'm3' for the middle of side 3. */
export function refPoint(pts, ref) {
    if (typeof ref === 'number') return pts[ref];
    const k = Number(String(ref).slice(1)), p = pts[k], q = pts[(k + 1) % pts.length];
    return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
}

/** Whether the line through a and b is a line of symmetry of the polygon pts. */
export function isSymmetryLine(pts, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    if (!L2) return false;
    const mirror = ([x, y]) => {
        const t = ((x - a[0]) * dx + (y - a[1]) * dy) / L2, fx = a[0] + t * dx, fy = a[1] + t * dy;
        return [2 * fx - x, 2 * fy - y];
    };
    return pts.every(p => { const m = mirror(p); return pts.some(q => near(q[0], m[0], 0.05) && near(q[1], m[1], 0.05)); });
}

/** Number of lines of symmetry of a polygon, counted over the lines through corners and side middles. */
export function symmetryLineCount(pts) {
    const refs = [...pts.map((_, i) => i), ...pts.map((_, i) => `m${i}`)], lines = [];
    const c = pts.reduce(([sx, sy], [x, y]) => [sx + x / pts.length, sy + y / pts.length], [0, 0]);
    for (const r of refs) {
        const p = refPoint(pts, r);
        if (Math.hypot(p[0] - c[0], p[1] - c[1]) < 1e-6 || !isSymmetryLine(pts, c, p)) continue;
        const ang = ((Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI + 360) % 180;
        if (!lines.some(l => near(l, ang, 0.5) || near(Math.abs(l - ang), 180, 0.5))) lines.push(ang);
    }
    return lines.length;
}
