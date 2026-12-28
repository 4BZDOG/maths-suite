// renderers/diagramGrid.js
// What every graph shares: round axis steps, clipping to the plot window, and grid lines that give
// way to labels. Moved out of diagramPrims.js so that new graph builders can use the same rules.

// Nice axis step (1/2/5 × 10ⁿ) giving roughly `target` intervals over `span`.
export function niceStep(span, target = 6) {
    const raw = span / target || 1;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    for (const m of [1, 2, 5, 10]) if (m * mag >= raw) return m * mag;
    return 10 * mag;
}
export const fmtNum = (v) => String(Math.round(v * 1000) / 1000);

// Liang–Barsky clip of a segment to a rectangle (null when fully outside).
export function clipSeg(x1, y1, x2, y2, xl, yt, xr, yb) {
    let t0 = 0, t1 = 1;
    const dx = x2 - x1, dy = y2 - y1;
    for (const [p, q] of [[-dx, x1 - xl], [dx, xr - x1], [-dy, y1 - yt], [dy, yb - y1]]) {
        if (p === 0) { if (q < 0) return null; continue; }
        const r = q / p;
        if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
        else { if (r < t0) return null; if (r < t1) t1 = r; }
    }
    return [[x1 + t0 * dx, y1 + t0 * dy], [x1 + t1 * dx, y1 + t1 * dy]];
}

// A thin grid line (the zero axes are drawn at 1.2, so they are not grid) or a line of hatching
// (`hatch: true`): a label cuts either of them instead of keeping clear of it.
export const isGridLine = it => it.t === 'path' && it.hatch || it.t === 'path' && (it.stroke === 'l' || it.stroke === 'f') && it.sw < 1 && it.pts && it.pts.length === 2;
// Whether segment (a → b) passes through rectangle r (Liang–Barsky, edges count as hits).
export function segHitsRect([ax, ay], [bx, by], r) {
    let t0 = 0, t1 = 1;
    const dx = bx - ax, dy = by - ay;
    const p = [-dx, dx, -dy, dy], q = [ax - r.x0, r.x1 - ax, ay - r.y0, r.y1 - ay];
    for (let i = 0; i < 4; i++) {
        if (p[i] === 0) { if (q[i] < 0) return false; continue; }
        const t = q[i] / p[i];
        if (p[i] < 0) { if (t > t1) return false; t0 = Math.max(t0, t); }
        else { if (t < t0) return false; t1 = Math.min(t1, t); }
    }
    return true;
}
// Distances from (cx, cy) to the nearest and farthest points of rectangle r.
export function distRange(cx, cy, r) {
    const nx = Math.max(r.x0, Math.min(cx, r.x1)), ny = Math.max(r.y0, Math.min(cy, r.y1));
    const far = Math.max(...[[r.x0, r.y0], [r.x0, r.y1], [r.x1, r.y0], [r.x1, r.y1]].map(([x, y]) => Math.hypot(cx - x, cy - y)));
    return { near: Math.hypot(cx - nx, cy - ny), far };
}
// Whether a drawn stroke (path, polygon outline or circle outline) passes through rectangle r.
export function strokeHitsRect(it, r) {
    if (it.t === 'circle') {
        // The outline is crossed when the rectangle reaches both inside and outside the circle.
        // A 0.6 band allows for the drawn outline being a polygon inside the circle.
        const d = distRange(it.cx, it.cy, r);
        return d.near <= it.r + 0.6 && it.r - 0.6 <= d.far;
    }
    const pts = it.pts || [];
    if (it.t !== 'path' && it.t !== 'poly') return false;
    for (let i = 0; i + 1 < pts.length; i++) if (segHitsRect(pts[i], pts[i + 1], r)) return true;
    return it.t === 'poly' && pts.length > 2 && segHitsRect(pts[pts.length - 1], pts[0], r);
}
// Cuts every grid line where it crosses a label box (padded by 1), so no grid line runs through a label.
export function knockOutGrid(items, boxes) {
    const keep = (lo, hi, c0, c1) => {
        const parts = [];
        if (c0 > lo) parts.push([lo, Math.min(c0, hi)]);
        if (c1 < hi) parts.push([Math.max(c1, lo), hi]);
        return parts.filter(([p, q]) => q - p > 0.01);
    };
    let out = items;
    for (const b of boxes) {
        out = out.flatMap(it => {
            if (!isGridLine(it)) return [it];
            const [[ax, ay], [bx, by]] = it.pts;
            if (ax === bx) {
                if (ax <= b.x0 - 1 || ax >= b.x1 + 1) return [it];
                return keep(Math.min(ay, by), Math.max(ay, by), b.y0 - 1, b.y1 + 1).map(([p, q]) => ({ ...it, pts: [[ax, p], [ax, q]] }));
            }
            if (ay === by) {
                if (ay <= b.y0 - 1 || ay >= b.y1 + 1) return [it];
                return keep(Math.min(ax, bx), Math.max(ax, bx), b.x0 - 1, b.x1 + 1).map(([p, q]) => ({ ...it, pts: [[p, ay], [q, ay]] }));
            }
            // a sloping line of hatching: keep the parts before and after the label
            const seg = clipSeg(ax, ay, bx, by, b.x0 - 1, b.y0 - 1, b.x1 + 1, b.y1 + 1);
            if (!seg) return [it];
            return [[[ax, ay], seg[0]], [seg[1], [bx, by]]].filter(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 1).map(pts => ({ ...it, pts }));
        });
    }
    return out;
}
