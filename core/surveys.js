// core/surveys.js
// Land, places on the Earth and heights sighted from the ground, written once as data for the drawing
// and the answer key. Bearings and angles are in degrees, clockwise from north. Nothing here draws.

const RAD = Math.PI / 180;
const step = (a) => ((a % 360) + 360) % 360;

// ─── Radial survey: { stations: [{ name, bearing, dist }] } measured from a point inside the block ───
/** Each corner as [east, north] of the point measured from. */
export const cornersOf = ({ stations }) => stations.map(s => [s.dist * Math.sin(s.bearing * RAD), s.dist * Math.cos(s.bearing * RAD)]);
/** The triangles between neighbouring lines: [{ names, angle, side, area }], side being the boundary length. */
export const trianglesOf = ({ stations }) => stations.map((s, i) => {
    const t = stations[(i + 1) % stations.length], angle = step(t.bearing - s.bearing);
    return { names: s.name + t.name, angle, side: Math.sqrt(s.dist ** 2 + t.dist ** 2 - 2 * s.dist * t.dist * Math.cos(angle * RAD)), area: s.dist * t.dist * Math.sin(angle * RAD) / 2 };
});
export const radialArea = (d) => trianglesOf(d).reduce((s, t) => s + t.area, 0);
export const radialPerimeter = (d) => trianglesOf(d).reduce((s, t) => s + t.side, 0);

// ─── Offset survey: { at: [0, 10, 20], above: [5, 8, 6], below?: [0, 4, 0] } ───
/** The area by trapeziums, which is the trapezoidal rule when the offsets are evenly spaced. */
export const offsetArea = ({ at, above, below }) => [above, below].filter(Boolean).reduce((sum, h) => sum + at.slice(1).reduce((s, x, i) => s + (x - at[i]) * (h[i] + h[i + 1]) / 2, 0), 0);

// ─── Places on the Earth: { lat, lon }, north and east positive ───
export const EARTH_RADIUS = 6400;                 // km, the value on the NESA reference sheet
/** The distance along a great circle, in km. */
export function greatCircle(p, q, R = EARTH_RADIUS) {
    const c = Math.sin(p.lat * RAD) * Math.sin(q.lat * RAD) + Math.cos(p.lat * RAD) * Math.cos(q.lat * RAD) * Math.cos((p.lon - q.lon) * RAD);
    return R * Math.acos(Math.max(-1, Math.min(1, c)));
}
/** "34°S", "151°E", "0°". */
export const latText = (v) => `${Math.abs(v)}°${v > 0 ? 'N' : v < 0 ? 'S' : ''}`;
export const lonText = (v) => `${Math.abs(v)}°${v > 0 && v < 180 ? 'E' : v < 0 ? 'W' : ''}`;

// ─── A tower sighted from the ground: { h, from: [{ name, bearing, elevation }] } ───
// `bearing` is the direction of the observer from the foot of the tower.
/** Each observer's distance from the foot and place as [east, north]. */
export const observersOf = ({ h, from }) => from.map(o => { const dist = h / Math.tan(o.elevation * RAD); return { ...o, dist, at: [dist * Math.sin(o.bearing * RAD), dist * Math.cos(o.bearing * RAD)] }; });
/** The distance between the first two observers and the angle between them at the foot. */
export function baseline(d) {
    const [a, b] = observersOf(d), t = step(b.bearing - a.bearing);
    return { length: Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]), angle: Math.min(t, 360 - t) };
}
