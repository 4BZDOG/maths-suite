// =============================================================
// generators/topics/measurement/length.js
// Length: perimeter, circumference and unit conversion.
// Every question asks for a length: area units belong to Area.
// =============================================================

import { fixedHU, rc, ri } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';
import { describedL, described, polygonShape, leaning, sectorShape } from '../../shared/compoundShapes.js';

const cm = (v) => `$${v}\\text{ cm}$`;

function rectanglePerimeter(l, w, u, clue) {
    const P = 2 * (l + w);
    return { clue, answer: String(P), answerDisplay: `$${P}\\text{ ${u}}$`,
        worked: `$P = 2(${l} + ${w}) = ${P}\\text{ ${u}}$`,
        diagram: { type: 'rectangle', unit: u, l, w, missing: 'perimeter' } };
}

// A product worked out with π ≈ 3.14 (at most 2 d.p.), then its value to 1 d.p.
function to1dp(product, value, u) {
    const exact = Number(value.toFixed(4)), shown = fixedHU(exact, 1);
    return { shown, steps: `${product} = ${exact}${Number(shown) === exact ? '' : ` \\approx ${shown}`}\\text{ ${u}}` };
}

// ---- Length: perimeter, circumference, unit conversion ----
export function genLength(rng, diff, allowedOps) {
    const OPS = ['perimeter', 'circumference', 'unit-convert'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);

    if (op === 'perimeter') {
        if (diff === 'Easy') {
            // length (w here) is always longer than width (h); a real object has a real size
            const h = ri(rng, 2, 12), w = h + ri(rng, 1, 8);
            if (rng() < 0.6) {
                return rectanglePerimeter(w, h, 'cm', rc(rng, [
                    `Find the perimeter of a rectangle ${cm(w)} long and ${cm(h)} wide.`,
                    `Calculate the perimeter of a rectangle ${cm(w)} long and ${cm(h)} wide.`,
                    `What is the perimeter of a rectangle with length ${cm(w)} and width ${cm(h)}?`,
                    `A rectangle has a length of ${cm(w)} and a width of ${cm(h)}. Determine its perimeter.`,
                ]));
            }
            const [clue, u, step, lo, hi] = rc(rng, [
                [(a, b) => `A rectangular table is ${a} long and ${b} wide. Find the perimeter of its top.`, 'cm', 10, 6, 9],
                [(a, b) => `A rectangular sign is ${a} long and ${b} wide. Find its perimeter.`, 'cm', 5, 5, 12],
                [(a, b) => `Find the distance around a rectangular picture frame that is ${a} long and ${b} wide.`, 'cm', 5, 3, 9],
                [(a, b) => `A rectangular garden is ${a} long and ${b} wide. How long is the fence around it?`, 'm', 1, 4, 12],
                [(a, b) => `A rectangular vegetable patch is ${a} long and ${b} wide. How many metres of edging go around it?`, 'm', 1, 2, 6],
            ]);
            const b = step * ri(rng, lo, hi), a = b + step * ri(rng, 1, 7);
            return rectanglePerimeter(a, b, u, clue(`$${a}\\text{ ${u}}$`, `$${b}\\text{ ${u}}$`));
        }
        if (diff === 'Medium') {
            const r = rng();
            if (r < 0.4) {
                const s = ri(rng, 3, 12), n = rc(rng, [3, 5, 6, 8]);
                const shape = { 3: 'triangle', 5: 'pentagon', 6: 'hexagon', 8: 'octagon' }[n];
                const named = n === 3 ? 'equilateral triangle' : `regular ${shape}`;
                const an = n === 3 ? 'an' : 'a';
                const polyClue = rc(rng, [
                    `${an === 'an' ? 'An' : 'A'} ${named} has sides of $${s}\\text{ cm}$. Find its perimeter.`,
                    `Each side of ${an} ${named} is $${s}\\text{ cm}$ long. Calculate its perimeter.`,
                    `Find the perimeter of ${an} ${named} with sides of $${s}\\text{ cm}$.`,
                ]);
                return { clue: polyClue,
                    answer: String(n * s), answerDisplay: `$${n * s}\\text{ cm}$`,
                    worked: `$P = ${n} \\times ${s} = ${n * s}\\text{ cm}$`,
                    diagram: described(polygonShape(Array(n).fill(s), 'cm', { show: [0] })) };
            }
            if (r < 0.7) {
                const b = ri(rng, 3, 12), a = b + ri(rng, 1, 6);   // two different sides, or it is a rhombus
                const paraClue = rc(rng, [
                    `A parallelogram has side lengths $${a}\\text{ cm}$ and $${b}\\text{ cm}$. Find its perimeter.`,
                    `Two adjacent sides of a parallelogram are $${a}\\text{ cm}$ and $${b}\\text{ cm}$. Calculate its perimeter.`,
                    `A parallelogram has sides of $${a}\\text{ cm}$ and $${b}\\text{ cm}$. What is its perimeter?`,
                    `Work out the perimeter of a parallelogram with adjacent sides $${a}\\text{ cm}$ and $${b}\\text{ cm}$.`,
                ]);
                return { clue: paraClue,
                    answer: String(2 * (a + b)), answerDisplay: `$${2 * (a + b)}\\text{ cm}$`,
                    worked: `$P = 2(${a} + ${b}) = ${2 * (a + b)}\\text{ cm}$`,
                    diagram: described(leaning(a, b, 'cm')) };
            }
            // the third side is longer than the difference of the others and shorter than their sum
            const a = ri(rng, 4, 12), b = ri(rng, 4, 12), c = ri(rng, Math.abs(a - b) + 2, Math.min(12, a + b - 2));
            const triClue = rc(rng, [
                `A triangle has sides $${a}\\text{ cm}$, $${b}\\text{ cm}$ and $${c}\\text{ cm}$. Find its perimeter.`,
                `Find the perimeter of a triangle whose sides are $${a}\\text{ cm}$, $${b}\\text{ cm}$ and $${c}\\text{ cm}$.`,
                `Calculate the perimeter of a triangle with sides $${a}\\text{ cm}$, $${b}\\text{ cm}$ and $${c}\\text{ cm}$.`,
            ]);
            return { clue: triClue,
                answer: String(a + b + c), answerDisplay: `$${a + b + c}\\text{ cm}$`,
                worked: `$P = ${a} + ${b} + ${c} = ${a + b + c}\\text{ cm}$`,
                diagram: described(polygonShape([a, b, c], 'cm')) };
        }
        // Hard
        const r = rng();
        if (r < 0.4) {
            // a corner cut from a rectangle leaves the perimeter as it was: 2(W + H)
            const W = ri(rng, 8, 20), H = ri(rng, 6, W - 1), p = ri(rng, 2, W - 3), q = ri(rng, 2, H - 3), P = 2 * (W + H);
            const cutClue = rc(rng, [
                `A rectangular garden is $${W}\\text{ m}$ long and $${H}\\text{ m}$ wide. A rectangle $${p}\\text{ m}$ by $${q}\\text{ m}$ is cut from one corner to make room for a shed. Find the perimeter of the garden that is left.`,
                `A paddock is a rectangle $${W}\\text{ m}$ by $${H}\\text{ m}$ with a $${p}\\text{ m}$ by $${q}\\text{ m}$ rectangle fenced off in one corner. Find the perimeter of the L-shaped part.`,
                `A $${p}\\text{ m}$ by $${q}\\text{ m}$ corner is removed from a rectangular floor $${W}\\text{ m}$ long and $${H}\\text{ m}$ wide. What is the perimeter of the L-shaped floor that remains?`,
                `An L-shaped lawn is made by paving a $${p}\\text{ m}$ by $${q}\\text{ m}$ corner of a $${W}\\text{ m}$ by $${H}\\text{ m}$ rectangle. How many metres of edging go around the lawn?`,
            ]);
            return { clue: cutClue,
                answer: String(P), answerDisplay: `$${P}\\text{ m}$`,
                worked: `The missing sides are $${W} - ${p} = ${W - p}\\text{ m}$ and $${H} - ${q} = ${H - q}\\text{ m}$. $P = ${W} + ${H - q} + ${p} + ${q} + ${W - p} + ${H} = ${P}\\text{ m}$`,
                diagram: describedL({ W, H, p, q }, 'm', { show: [0, 2, 3, 5] }) };
        }
        if (r < 0.7) {
            // perimeter given area and one side
            const w = ri(rng, 3, 10), l = w + ri(rng, 1, 8), A = l * w;
            const areaClue = rc(rng, [
                `A rectangle has area $${A}\\text{ cm}^2$ and width $${w}\\text{ cm}$. Find its perimeter.`,
                `The area of a rectangle is $${A}\\text{ cm}^2$ and its width is $${w}\\text{ cm}$. Calculate its perimeter.`,
                `A rectangle with area $${A}\\text{ cm}^2$ has a width of $${w}\\text{ cm}$. Find the perimeter of the rectangle.`,
                `A rectangle covers $${A}\\text{ cm}^2$ and is $${w}\\text{ cm}$ wide. Work out its perimeter.`,
            ]);
            return { clue: areaClue,
                answer: String(2 * (l + w)), answerDisplay: cm(2 * (l + w)),
                worked: `$l = ${A} \\div ${w} = ${l}\\text{ cm}$, so $P = 2(${l} + ${w}) = ${2 * (l + w)}\\text{ cm}$`,
                diagram: { type: 'rectangle', unit: 'cm', l, w, area: A, hide: 'l', missing: 'perimeter' } };
        }
        // missing side from a known perimeter
        const h = ri(rng, 4, 15), w = h + ri(rng, 1, 10), P = 2 * (w + h);
        const lenClue = rc(rng, [
            `A rectangle has perimeter $${P}\\text{ cm}$ and width $${h}\\text{ cm}$. Find its length.`,
            `Find the length of a rectangle with perimeter $${P}\\text{ cm}$ and width $${h}\\text{ cm}$.`,
            `A rectangle has a perimeter of $${P}\\text{ cm}$. Its width is $${h}\\text{ cm}$. What is its length?`,
        ]);
        return { clue: lenClue,
            answer: String(w), answerDisplay: cm(w),
            worked: `$l = \\frac{${P}}{2} - ${h} = ${P / 2} - ${h} = ${w}\\text{ cm}$`,
            diagram: { type: 'rectangle', unit: 'cm', l: w, w: h, perimeter: P, missing: 'l' } };
    }

    if (op === 'circumference') return circumference(rng, diff);

    // unit-convert — Easy: whole-number single-step; Medium: decimals, worded
    // contexts and mixed units; Hard: problems that need a conversion and another step.
    return _genLengthConvert(rng, diff);
}

const IN_PI = 'Leave your answer in terms of $\\pi$.';

// Easy: exact, from the radius or the diameter. Medium: a rounded value, or the arc of a semicircle or
// a quadrant. Hard: back to the radius, the whole edge of a semicircle or quadrant, or the turns of a wheel.
function circumference(rng, diff) {
    if (diff === 'Hard') return hardCircumference(rng);
    const r = ri(rng, 2, diff === 'Easy' ? 12 : 20), d = 2 * r;
    if (diff === 'Medium') {
        const k = rng();
        if (k < 0.35) {
            // numeric answer using π ≈ 3.14, rounded to 1 dp
            const { shown: Cnum, steps } = to1dp(`3.14 \\times ${d}`, 3.14 * d, 'cm'), rule = 'Use $\\pi \\approx 3.14$ and round to 1 decimal place.';
            const numClue = rc(rng, [
                `Find the circumference of a circle with diameter $${d}\\text{ cm}$. ${rule}`,
                `Calculate the circumference of a circle with diameter $${d}\\text{ cm}$. Use $\\pi \\approx 3.14$, rounding your answer to 1 decimal place.`,
                `Determine the circumference of a circle with diameter $${d}\\text{ cm}$. ${rule}`,
                `What is the circumference of a circle with diameter $${d}\\text{ cm}$? ${rule}`,
            ]);
            return { clue: numClue,
                answer: Cnum, answerDisplay: cm(Cnum),
                worked: `$C = \\pi d \\approx ${steps}$`,
                diagram: { type: 'circle', unit: 'cm', d, missing: 'circumference' } };
        }
        if (k < 0.6) {
            // a round object, with the size and unit it really has
            const [thing, ask, unit, lo, hi] = rc(rng, [
                ['A circular pond has', 'How long is the path around its edge', 'm', 3, 15],
                ['A circular garden bed has', 'How many metres of edging go around it', 'm', 2, 6],
                ['A bicycle wheel has', 'How far does the bicycle roll in one full turn of the wheel', 'cm', 25, 36],
                ['A round table has', 'What length of trim fits around its edge', 'cm', 40, 80],
                ['A cake tin has', 'What length of baking paper goes once around its side', 'cm', 9, 15],
                ['A Ferris wheel has', 'How far does a seat on the rim travel in one turn', 'm', 10, 40],
            ]);
            const R = ri(rng, lo, hi), useD = rng() < 0.5;
            const { shown: C, steps } = to1dp(useD ? `3.14 \\times ${2 * R}` : `2 \\times 3.14 \\times ${R}`, 6.28 * R, unit);
            return { clue: `${thing} a ${useD ? 'diameter' : 'radius'} of $${useD ? 2 * R : R}\\text{ ${unit}}$. ${ask}? Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
                answer: C, answerDisplay: `$${C}\\text{ ${unit}}$`,
                worked: `$C = ${useD ? '\\pi d' : '2\\pi r'} \\approx ${steps}$`,
                diagram: { type: 'circle', unit, ...(useD ? { d: 2 * R } : { r: R }), missing: 'circumference' } };
        }
        // the curved edge of a semicircle or a quadrant, exactly
        const half = rng() < 0.5, R = half ? r : 2 * ri(rng, 1, 10), k0 = half ? R : R / 2, name = half ? 'semicircle' : 'quadrant';
        const arcClue = rc(rng, [
            `Find the arc length (curved edge) of a ${name} with radius $${R}\\text{ cm}$. ${IN_PI}`,
            `Calculate the arc length of a ${name} with radius $${R}\\text{ cm}$. ${IN_PI}`,
            `Determine the arc length of a ${name} of radius $${R}\\text{ cm}$. ${IN_PI}`,
            `What is the arc length (curved edge) of a ${name} with radius $${R}\\text{ cm}$? ${IN_PI}`,
        ]);
        return { clue: arcClue,
            answer: `${coef(k0)}π`, answerDisplay: `$${coef(k0)}\\pi\\text{ cm}$`,
            worked: `A ${name} is $\\frac{1}{${half ? 2 : 4}}$ of a circle, so arc $= \\frac{1}{${half ? 2 : 4}} \\times 2 \\times \\pi \\times ${R} = ${coef(k0)}\\pi\\text{ cm}$`,
            diagram: { type: 'sector', unit: 'cm', r: R, theta: half ? 180 : 90, missing: 'arc' } };
    }
    const useD = rng() < 0.5;
    const what = useD ? `diameter $${d}` : `radius $${r}`;
    const exactClue = rc(rng, [
        `Find the circumference of a circle with ${what}\\text{ cm}$. ${IN_PI}`,
        `Calculate the circumference of a circle with ${what}\\text{ cm}$. ${IN_PI}`,
        `Determine the circumference of a circle with ${what}\\text{ cm}$. ${IN_PI}`,
        `What is the circumference of a circle with ${what}\\text{ cm}$? ${IN_PI}`,
        `Work out the circumference of a circle with ${what}\\text{ cm}$. ${IN_PI}`,
        `Give the circumference of a circle with ${what}\\text{ cm}$ exactly, in terms of $\\pi$.`,
    ]);
    return { clue: exactClue,
        answer: `${d}π`, answerDisplay: `$${d}\\pi\\text{ cm}$`,
        worked: useD ? `$C = \\pi d = ${d}\\pi\\text{ cm}$` : `$C = 2\\pi r = 2 \\times \\pi \\times ${r} = ${d}\\pi\\text{ cm}$`,
        diagram: { type: 'circle', unit: 'cm', ...(useD ? { d } : { r }), missing: 'circumference' } };
}

// A coefficient of π: 1 is not written.
const coef = (k) => (k === 1 ? '' : String(k));

function hardCircumference(rng) {
    const k = rng();
    if (k < 0.35) {
        const r = ri(rng, 2, 20), d = 2 * r;
        const radiusClue = rc(rng, [
            `A circle has circumference $${d}\\pi\\text{ cm}$. Find its radius.`,
            `A circle has circumference $${d}\\pi\\text{ cm}$. Calculate its radius.`,
            `A circle has circumference $${d}\\pi\\text{ cm}$. Determine the radius.`,
            `A circle has circumference $${d}\\pi\\text{ cm}$. What is its radius?`,
        ]);
        return { clue: radiusClue,
            answer: String(r), answerDisplay: cm(r),
            worked: `$r = \\frac{C}{2\\pi} = \\frac{${d}\\pi}{2\\pi} = ${r}\\text{ cm}$`,
            diagram: { type: 'circle', unit: 'cm', C: `${d}π`, missing: 'r', size: r } };
    }
    if (k < 0.7) {
        // the whole edge: the arc and the straight sides
        const half = rng() < 0.5, r = half ? ri(rng, 3, 15) : 2 * ri(rng, 2, 9), a = half ? r : r / 2, name = half ? 'semicircle' : 'quadrant';
        const edgeClue = rc(rng, [
            `Find the exact perimeter of a ${name} with radius $${r}\\text{ cm}$. Include the straight edge${half ? '' : 's'}.`,
            `A ${name} has a radius of $${r}\\text{ cm}$. Find its whole perimeter in terms of $\\pi$.`,
            `A piece of wire is bent into the outline of a ${name} with radius $${r}\\text{ cm}$. Give the exact length of the wire.`,
            `What is the exact distance all the way around a ${name} of radius $${r}\\text{ cm}$?`,
        ]);
        return { clue: edgeClue,
            answer: `${a}π + ${2 * r}`, answerDisplay: `$(${a}\\pi + ${2 * r})\\text{ cm}$`,
            worked: `Arc $= \\frac{1}{${half ? 2 : 4}} \\times 2 \\times \\pi \\times ${r} = ${a}\\pi\\text{ cm}$. The straight ${half ? 'edge is the diameter' : 'edges add to'} $2 \\times ${r} = ${2 * r}\\text{ cm}$. $P = (${a}\\pi + ${2 * r})\\text{ cm}$`,
            // a semicircle shows its radius, not the diameter, which is a step of the question
            diagram: half ? { ...described(sectorShape('half', r, 'cm')), sides: [], lines: [{ a: [0, 0], b: [r * 0.64, r * 0.768], s: `${r} cm`, dot: true, dash: true }] }
                : described(sectorShape('quadrant', r, 'cm')) };
    }
    // how many turns a wheel makes: the distance is a whole number of circumferences
    const [thing, lo, hi] = rc(rng, [['bicycle wheel', 5, 7], ['trundle wheel', 2, 4], ['trolley wheel', 1, 2], ['car wheel', 6, 7]]);
    const d = 10 * ri(rng, lo, hi), n = 10 * ri(rng, 2, 25), dist = Number((3.14 * d * n / 100).toFixed(2));
    const turnClue = rc(rng, [
        `A ${thing} has a diameter of $${d}\\text{ cm}$. How many full turns does it make when it rolls $${dist}\\text{ m}$? Use $\\pi \\approx 3.14$.`,
        `How many times does a ${thing} of diameter $${d}\\text{ cm}$ turn as it rolls $${dist}\\text{ m}$? Use $\\pi \\approx 3.14$.`,
        `A ${thing}, $${d}\\text{ cm}$ across, rolls $${dist}\\text{ m}$ along a path. Find the number of turns it makes. Use $\\pi \\approx 3.14$.`,
    ]);
    return { clue: turnClue,
        answer: String(n), answerDisplay: `$${n}$ turns`,
        worked: `One turn: $3.14 \\times ${d} = ${Number((3.14 * d).toFixed(1))}\\text{ cm} = ${Number((3.14 * d / 100).toFixed(3))}\\text{ m}$. Turns: $${dist} \\div ${Number((3.14 * d / 100).toFixed(3))} = ${n}$`,
        diagram: { type: 'circle', unit: 'cm', d } };
}

// Thousands grouping for long numerals in a clue (thin space in maths mode).
function _grp(n) {
    const str = String(n);
    if (str.includes('.') || Math.abs(n) < 10000) return str;
    return str.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
}

const _LEN_NAMES = { mm: 'millimetres', cm: 'centimetres', m: 'metres', km: 'kilometres' };

const _LEN_UNITS = [['cm', 'mm', 10], ['m', 'cm', 100], ['km', 'm', 1000], ['m', 'mm', 1000]];

const _clean = (x) => Number(Math.round(x * 1e6) / 1e6);

function _genLengthConvert(rng, diff) {
    if (diff === 'Hard') return hardConvert(rng);
    if (diff === 'Medium') {
        const r = rng();
        if (r < 0.25) {
            // mixed-unit conversion, e.g. "3 m 25 cm → cm"
            const mixed = [['m', 'cm', 100], ['km', 'm', 1000], ['cm', 'mm', 10]];
            const [big, small, factor] = rc(rng, mixed);
            const a = ri(rng, 1, 9), b = ri(rng, 1, factor - 1);
            const tot = a * factor + b;
            return { clue: `Convert $${a}\\text{ ${big}}\\ ${b}\\text{ ${small}}$ to ${small}.`,
                answer: String(tot), answerDisplay: `$${tot}\\text{ ${small}}$`,
                worked: `$${a} \\times ${factor} + ${b} = ${tot}\\text{ ${small}}$` };
        }
        const [big, small, factor] = rc(rng, _LEN_UNITS);
        const down = rng() < 0.5;                       // big → small, else small → big
        const from = down ? big : small, to = down ? small : big;
        let val, out;
        if (down) { val = ri(rng, 11, 99) / 10; out = _clean(val * factor); }
        else { const n = ri(rng, 11, 99); val = _clean(n * factor / 10); out = n / 10; }
        const worked = down ? `$${val} \\times ${factor} = ${out}\\text{ ${to}}$` : `$${val} \\div ${factor} = ${out}\\text{ ${to}}$`;
        if (r < 0.6) {
            return { clue: `Convert $${val}\\text{ ${from}}$ to ${to}.`,
                answer: String(out), answerDisplay: `$${out}\\text{ ${to}}$`, worked };
        }
        const scale = big + small;                       // choose a context that suits the unit size
        const thing = rc(rng, scale === 'kmm' ? ['A cycling path is', 'A river walk is', 'A hiking trail is']
            : scale === 'mcm' ? ['A piece of timber is', 'A ribbon is', 'A garden path is']
            : scale === 'cmmm' ? ['A pencil is', 'A leaf is', 'A screw is']
            : ['A metal rod is', 'A strip of tape is', 'A skirting board is']);
        return { clue: `${thing} $${val}\\text{ ${from}}$ long. Convert this length to ${_LEN_NAMES[to]}.`,
            answer: String(out), answerDisplay: `$${out}\\text{ ${to}}$`, worked };
    }
    // Easy: whole-number, single-step conversions
    const [big, small, factor] = rc(rng, _LEN_UNITS.slice(0, 3));
    if (rng() < 0.5) {
        const val = ri(rng, 2, 9);
        const fwd = rc(rng, [`Convert $${val}\\text{ ${big}}$ to ${small}.`, `Change $${val}\\text{ ${big}}$ to ${small}.`]);
        return { clue: fwd,
            answer: String(val * factor), answerDisplay: `$${val * factor}\\text{ ${small}}$`,
            worked: `$${val} \\times ${factor} = ${val * factor}\\text{ ${small}}$` };
    }
    const m = ri(rng, 1, 9), val = m * factor;
    const back = rc(rng, [`Convert $${val}\\text{ ${small}}$ to ${big}.`, `Change $${val}\\text{ ${small}}$ to ${big}.`]);
    return { clue: back,
        answer: String(m), answerDisplay: `$${m}\\text{ ${big}}$`,
        worked: `$${val} \\div ${factor} = ${m}\\text{ ${big}}$` };
}

// Hard: a length problem in mixed units, so a conversion is one step of two or more.
function hardConvert(rng) {
    const t = (v, u) => `$${_grp(v)}\\text{ ${u}}$`;
    const form = ri(rng, 0, 6);
    if (form === 0) {
        // pieces cut from a longer length
        const piece = 5 * ri(rng, 3, 16), n = ri(rng, 6, 24), total = _clean(piece * n / 100);
        const [stuff, one] = rc(rng, [['timber', 'pieces'], ['ribbon', 'pieces'], ['wire', 'pieces'], ['rope', 'lengths']]);
        return { clue: rc(rng, [
            `How many ${one} of ${stuff}, each ${t(piece, 'cm')} long, can be cut from ${t(total, 'm')}?`,
            `${t(total, 'm')} of ${stuff} is cut into equal ${one} ${t(piece, 'cm')} long. How many ${one} are there?`,
        ]), answer: String(n), answerDisplay: `$${n}$ ${one}`,
        worked: `$${total}\\text{ m} = ${piece * n}\\text{ cm}$, and $${piece * n} \\div ${piece} = ${n}$` };
    }
    if (form === 1) {
        // what is left after several pieces are cut
        const n = ri(rng, 3, 9), piece = 5 * ri(rng, 3, 15), roll = Math.ceil((n * piece + 20) / 100), left = _clean(roll - n * piece / 100);
        return { clue: rc(rng, [
            `$${n}$ pieces, each ${t(piece, 'cm')} long, are cut from a ${t(roll, 'm')} roll of tape. How many metres of tape are left?`,
            `A plumber cuts $${n}$ lengths of ${t(piece, 'cm')} from a ${t(roll, 'm')} pipe. How long is the piece left over, in metres?`,
        ]), answer: String(left), answerDisplay: t(left, 'm'),
        worked: `$${n} \\times ${piece} = ${n * piece}\\text{ cm} = ${_clean(n * piece / 100)}\\text{ m}$, and $${roll} - ${_clean(n * piece / 100)} = ${left}\\text{ m}$` };
    }
    if (form === 2) {
        // a total from three lengths in two units
        const a = ri(rng, 11, 39) / 10, b = 50 * ri(rng, 3, 19), c = ri(rng, 11, 39) / 10, sum = _clean(a + b / 1000 + c);
        return { clue: rc(rng, [
            `A bushwalk has three sections: ${t(a, 'km')}, ${t(b, 'm')} and ${t(c, 'km')}. Find its total length in kilometres.`,
            `Ava runs ${t(a, 'km')}, walks ${t(b, 'm')} and then runs another ${t(c, 'km')}. How many kilometres does she cover?`,
        ]), answer: String(sum), answerDisplay: t(sum, 'km'),
        worked: `$${b}\\text{ m} = ${_clean(b / 1000)}\\text{ km}$, and $${a} + ${_clean(b / 1000)} + ${c} = ${sum}\\text{ km}$` };
    }
    if (form === 3) {
        // laps of a track or a pool
        const [place, lap, per] = rc(rng, [['running track', 400, 'laps'], ['pool', 50, 'lengths'], ['pool', 25, 'lengths'], ['cycling track', 250, 'laps']]);
        const n = lap >= 250 ? ri(rng, 4, 30) : 4 * ri(rng, 5, 25), km = _clean(lap * n / 1000);
        return { clue: rc(rng, [
            `One ${per.slice(0, -1)} of a ${place} is ${t(lap, 'm')}. How many ${per} make ${t(km, 'km')}?`,
            `A ${place} is ${t(lap, 'm')} ${place === 'pool' ? 'long' : 'around'}. How many ${per} must be completed to cover ${t(km, 'km')}?`,
        ]), answer: String(n), answerDisplay: `$${n}$ ${per}`,
        worked: `$${km}\\text{ km} = ${_grp(_clean(km * 1000))}\\text{ m}$, and $${_grp(_clean(km * 1000))} \\div ${lap} = ${n}$` };
    }
    if (form === 4) {
        // the thickness of one sheet, tile or book
        const [thing, one, lo, hi] = rc(rng, [['sheets of cardboard', 'sheet', 2, 12], ['ceiling tiles', 'tile', 60, 180], ['exercise books', 'book', 30, 60], ['coins', 'coin', 15, 32]]);
        const each = ri(rng, lo, hi) / 10, n = 10 * ri(rng, 2, 8), stack = _clean(each * n / 10);
        return { clue: rc(rng, [
            `A stack of $${n}$ ${thing} is ${t(stack, 'cm')} high. How thick is one ${one}, in millimetres?`,
            `$${n}$ identical ${thing} make a pile ${t(stack, 'cm')} high. Find the thickness of each ${one} in millimetres.`,
        ]), answer: String(each), answerDisplay: t(each, 'mm'),
        worked: `$${stack}\\text{ cm} = ${_clean(stack * 10)}\\text{ mm}$, and $${_clean(stack * 10)} \\div ${n} = ${each}\\text{ mm}$` };
    }
    if (form === 5) {
        // the longer of two lengths, and by how much
        const base = ri(rng, 12, 48) / 10, gap = 5 * ri(rng, 1, 9), mm = _clean(base * 1000) + (rng() < 0.5 ? 1 : -1) * gap * 10;
        const winner = mm > base * 1000 ? t(mm, 'mm') : t(base, 'm');
        return { clue: rc(rng, [
            `Which is longer, ${t(base, 'm')} or ${t(mm, 'mm')}, and by how many centimetres?`,
            `One plank is ${t(base, 'm')} long and another is ${t(mm, 'mm')} long. Which is longer, and by how many centimetres?`,
        ]), answer: `${winner} by ${gap} cm`, answerDisplay: `${winner} by ${t(gap, 'cm')}`,
        worked: `$${base}\\text{ m} = ${_clean(base * 100)}\\text{ cm}$ and $${_grp(mm)}\\text{ mm} = ${_clean(mm / 10)}\\text{ cm}$. The difference is $${gap}\\text{ cm}$` };
    }
    // three lengths in three units, in order
    const m = ri(rng, 21, 89) / 10, [x, y] = rc(rng, [[-6, 4], [5, -8], [3, 9], [-7, -2], [8, 5], [-4, 7]]);
    const three = [[m * 100, t(m, 'm')], [m * 100 + x, t(Math.round(m * 100 + x), 'cm')], [m * 100 + y, t(Math.round(m * 1000 + y * 10), 'mm')]];
    const order = [...three].sort((p, q) => p[0] - q[0]).map(v => v[1]).join(', ');
    return { clue: rc(rng, [
        `Write these lengths in order, shortest first: ${three.map(v => v[1]).join(', ')}.`,
        `Order these lengths from shortest to longest: ${three.map(v => v[1]).join(', ')}.`,
    ]), answer: order, answerDisplay: order,
    worked: `In centimetres they are ${three.map(v => `$${Math.round(v[0])}$`).join(', ')}` };
}
