// renderers/diagramAngles.js
// Angles side by side that make a right angle, a straight line or a full turn.
//
// angle-parts : { span: 90 | 180 | 360, parts:[{ a, s }, …], essential:true }
//   Each part is drawn at `a` degrees and labelled `s` (a number, an expression such as '(2x + 10)', or '?').
//   The parts go round clockwise: from the left-hand end of a line, or from the top of a right angle or a turn.
import { line, circle, lbl, fitPrims, arcAt, angleSpot, bisectorLabelAt, obstaclesOf } from './diagramKit.js';

const DEG = Math.PI / 180;

export function anglePartsPrims({ span, parts }) {
    const R = { 90: 96, 180: 84, 360: 74 }[span], r = { 90: 24, 180: 20, 360: 16 }[span], V = [0, 0];
    let turn = span === 180 ? 180 : 90;
    const ends = [turn, ...parts.map(p => (turn -= p.a))].map(t => [R * Math.cos(t * DEG), -R * Math.sin(t * DEG)]);
    const items = (span === 360 ? ends.slice(0, -1) : ends).map(p => line(V, p, { sw: 1.8 })), names = [];
    if (span === 90) items.push(line([0, -9], [9, -9], { sw: 1.2 }), line([9, -9], [9, 0], { sw: 1.2 }));
    if (span === 360) items.push(circle(0, 0, 2.4, { fill: 'g', stroke: 'g', sw: 0 }));
    parts.forEach((_, i) => items.push(...arcAt(V, ends[i], ends[i + 1], r)));
    parts.forEach(({ s }, i) => {
        if (s == null) return;
        const isQ = s === '?', text = isQ ? '?' : `${s}°`, size = isQ ? 13 : 11, [p, q] = [ends[i], ends[i + 1]];
        const at = angleSpot(V, p, q, text, { sizes: [size, size - 1], arcR: r, gap: 3, reach: 80, ob: obstaclesOf([...items, ...names]) })
            || { ...bisectorLabelAt(V, p, q, text, size, r, ends.map(e => [V, e])), size };
        names.push(lbl(at.x, at.y, text, { missing: isQ, size: at.size }));
    });
    return fitPrims([...items, ...names], 5);
}
