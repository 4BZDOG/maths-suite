// Reads and measures the drawings of algebra questions: the value of a label for given letters, the value a letter
// must have for a drawing to be true to its labels, and the area and perimeter of a shape from its corners.
import assert from 'node:assert/strict';

// ── Reading an expression ────────────────────────────────────────────────────
export const bare = (s) => String(s).replace(/ (?:cm|m)$/, '').replace(/−/g, '-').replace(/\s?cm[²³]?$/, '');
export const lettersOf = (s) => [...new Set(bare(s).replace(/\\[a-z]+/g, '').match(/[a-z]/g) || [])];
const rules = new Map();
/** A label or an answer as a rule for its value, kept because the same one is worked out many times. */
function ruleFor(s) {
    const letters = new Set(), js = bare(s).replace(/\\d?frac\{(.+?)\}\{(.+?)\}/g, '(($1)/($2))').replace(/\\times/g, '*').replace(/[×]/g, '*').replace(/÷/g, '/')
        .replace(/\^?²|\^2/g, '**2').replace(/\^3|³/g, '**3')
        .replace(/([a-z])/g, (_, v) => { letters.add(v); return `(AT.${v})`; })
        .replace(/(\d|\))\s*(?=\()/g, '$1*').replace(/-\(([^()]*)\)\*\*(\d)/g, '-(($1)**$2)');
    return { letters, of: Function('AT', `return ${js}`) };
}
/** The value of a label or an answer when its letters are worth `at`. */
export function value(s, at = {}) {
    if (!rules.has(s)) rules.set(s, ruleFor(s));
    const { letters, of } = rules.get(s);
    for (const v of letters) assert.ok(v in at, `no value for ${v} in "${s}"`);
    return of(at);
}
export const maths = (s) => [...s.matchAll(/\$((?:\\.|[^$\\])*)\$/g)].map(m => m[1]);
/** What a clue says a letter is worth: "when $x = 4$". */
export const told = (clue) => Object.fromEntries(maths(clue).map(m => m.match(/^([a-z]) = (-?\d+)$/)).filter(Boolean).map(m => [m[1], Number(m[2])]));
export const answerAt = (q, at) => value(q.answer.replace(/^\((.+)\)\/(\d+)$/, '\\frac{$1}{$2}').replace(/^([a-z])\/(\d+)$/, '\\frac{$1}{$2}'), at);

// ── Measuring a shape ────────────────────────────────────────────────────────
export const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export const areaOf = (pts) => Math.abs(pts.reduce((t, p, i) => { const q = pts[(i + 1) % pts.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
export const roundOf = (pts) => pts.reduce((t, p, i) => t + dist(p, pts[(i + 1) % pts.length]), 0);
/** Every labelled length of a compound shape: its label and how long it is drawn. */
export const lengths = (d) => [
    ...d.sides.map(({ i, s }) => ({ s, len: dist(d.pts[i], d.pts[(i + 1) % d.pts.length]) })),
    ...[...(d.dims || []), ...(d.lines || [])].filter(l => l.s).map(({ a, b, s }) => ({ s, len: dist(a, b) })),
];
/** The value each letter must have for the drawing to be true to its labels. */
export function lettersFrom(list) {
    const at = {};
    for (const { s, len } of list) {
        const [v, ...more] = lettersOf(s);
        if (!v || more.length || s === '?' || v in at) continue;
        const zero = value(s, { [v]: 0 }), one = value(s, { [v]: 1 });
        at[v] = (len - zero) / (one - zero);
    }
    return at;
}
