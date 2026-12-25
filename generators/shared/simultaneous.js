// generators/shared/simultaneous.js — pairs of linear equations in x and y: writing one, and solving two of them.
// An equation is [a, b, r] for ax + by = r.

import { lcm } from '../genUtils.js';
import { signed, tex } from './expressions.js';

/** "2x + 3y = 12". `show` writes the numbers on the right, such as cents as dollars. */
export const equation = ([a, b, r], show = String) => `${tex({ x: a, y: b })} = ${show(r)}`;
/** The equation ax + by = r that x and y make true. */
export const made = (a, b, x, y) => [a, b, a * x + b * y];
/** The answer both simultaneous-equation skills give. */
export const pairAnswer = (x, y) => ({ answer: `x=${x},y=${y}`, answerDisplay: `$x = ${x},\\ y = ${y}$` });

const br = (n) => (String(n).startsWith('-') ? `(${n})` : n), times = (k, n) => (k === 1 ? br(n) : `${k} \\times ${br(n)}`);
/** The other letter, from one of the equations: "$y = 11 - 3 \times 2 = 5$". */
function backInto(e, i, known, show) {
    const a = e[i], b = e[1 - i], r = e[2], other = 'xy'[1 - i], v = show((r - a * known) / b);
    if (b === 1) return `$${other} = ${show(r)} ${a < 0 ? '+' : '-'} ${times(Math.abs(a), show(known))} = ${v}$`;
    if (b === -1 && a > 0) return `$${other} = ${a === 1 ? show(known) : times(a, show(known))}${r ? ` ${signed(-r)}` : ''} = ${v}$`;
    return `$${tex({ [other]: b })} ${a * known < 0 ? '-' : '+'} ${show(Math.abs(a * known))} = ${show(r)}$, so $${other} = ${v}$`;
}
/** How many of the two equations have to be multiplied before a letter can be removed. */
export function multiplied(p, q) {
    return Math.min(...[1, 0].filter(i => p[i] && q[i]).map(i => { const L = lcm(Math.abs(p[i]), Math.abs(q[i])); return (L > Math.abs(p[i])) + (L > Math.abs(q[i])); }));
}
/**
 * The working for two equations by elimination, with as little multiplying as it can be done with: the terms in one
 * letter are made the same size, and the equations are added or subtracted.
 */
export function eliminate(p, q, show = String) {
    const plan = [1, 0].filter(i => p[i] && q[i]).map(i => {
        const L = lcm(Math.abs(p[i]), Math.abs(q[i])), k = [L / Math.abs(p[i]), L / Math.abs(q[i])], add = p[i] * q[i] < 0;
        return { i, k, add, cost: 100 * ((k[0] > 1) + (k[1] > 1)) + k[0] * k[1] + !add };
    }).sort((m, n) => m.cost - n.cost)[0];
    const { i, k, add } = plan, keep = 1 - i, [P, Q] = [p.map(n => n * k[0]), q.map(n => n * k[1])], both = k[0] > 1 && k[1] > 1, one = k[0] > 1 ? 0 : 1, eq = (e) => equation(e, show);
    const [big, small] = P[keep] > Q[keep] ? [P, Q] : [Q, P], left = add ? P.map((n, j) => n + Q[j]) : big.map((n, j) => n - small[j]);
    const known = left[2] / left[keep], v = 'xy'[keep], sum = left[keep] === 1 ? `$${v} = ${show(known)}$` : `$${tex({ [v]: left[keep] })} = ${show(left[2])}$, so $${v} = ${show(known)}$`;
    const [first, other] = [[P, Q][one], [P, Q][1 - one]];
    const how = both ? `Multiply the first equation by $${k[0]}$ and the second by $${k[1]}$: $${eq(P)}$ and $${eq(Q)}$. ${add ? 'Add these' : 'Subtract'}: `
        : k[one] > 1 ? `Multiply $${eq([p, q][one])}$ by $${k[one]}$: $${eq(first)}$. ${add ? `Add $${eq(other)}$` : first === big ? `Subtract $${eq(other)}$ from this` : `Subtract this from $${eq(other)}$`}: `
            : add ? 'Add the equations: ' : `Subtract $${eq(small)}$ from $${eq(big)}$: `;
    // the other letter comes from the equation with the easiest numbers
    const from = [p, q].sort((m, n) => (Math.abs(m[i]) - Math.abs(n[i])) || (Math.abs(m[keep]) - Math.abs(n[keep])))[0];
    return `${how}${sum}. Then ${backInto(from, keep, known, show)}`;
}
/** The working when y is known as mx + c: it is put into ax + by = r. */
export function substitute([m, c], [a, b, r]) {
    const k = a + b * m, d = b * c, x = (r - d) / k, inside = tex({ x: m, '': c });
    const lead = a ? `${tex({ x: a })} ${b < 0 ? '-' : '+'} ` : b < 0 ? '-' : '', put = `${lead}${Math.abs(b) === 1 ? '' : Math.abs(b)}${(m && c) || Math.abs(b) > 1 ? `(${inside})` : inside}`;
    const tidy = d ? `$${tex({ x: k, '': d })} = ${r}$${k === 1 ? '' : `, so $${tex({ x: k })} = ${r - d}$`} and ` : k === 1 ? '' : `$${tex({ x: k })} = ${r}$ and `;
    return `Substitute $y = ${inside}$: $${put} = ${r}$, so ${tidy}$x = ${x}$. Then $y = ${m === 1 ? x : m === -1 ? `-${br(x)}` : `${m} \\times ${br(x)}`}${c ? ` ${signed(c)}` : ''} = ${m * x + c}$`;
}
