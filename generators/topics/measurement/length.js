// =============================================================
// generators/topics/measurement/length.js
// Length: perimeter, circumference and unit conversion.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3d).
// =============================================================

import { rc, ri } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';
import { describedL } from '../../shared/compoundShapes.js';

// ---- Length: perimeter, circumference, unit conversion ----
export function genLength(rng, diff, allowedOps) {
    const OPS = ['perimeter', 'circumference', 'unit-convert'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);

    if (op === 'perimeter') {
        if (diff === 'Easy') {
            let w = ri(rng, 2, 15), h = ri(rng, 2, 15);
            if (h > w) [w, h] = [h, w];   // length (w here) is never shorter than width (h)
            const rectClue = rc(rng, [
                `Find the perimeter of a rectangle $${w}\\text{ cm}$ long and $${h}\\text{ cm}$ wide.`,
                `Calculate the perimeter of a rectangle $${w}\\text{ cm}$ long and $${h}\\text{ cm}$ wide.`,
                `What is the perimeter of a rectangle with length $${w}\\text{ cm}$ and width $${h}\\text{ cm}$?`,
                `A rectangle has a length of $${w}\\text{ cm}$ and a width of $${h}\\text{ cm}$. Determine its perimeter.`,
                `A rectangular table is $${w}\\text{ cm}$ long and $${h}\\text{ cm}$ wide. Find the perimeter of its top.`,
                `A rectangular sign is $${w}\\text{ cm}$ long and $${h}\\text{ cm}$ wide. Find its perimeter.`,
                `Find the distance around a rectangular picture frame that is $${w}\\text{ cm}$ long and $${h}\\text{ cm}$ wide.`,
            ]);
            return { clue: rectClue,
                answer: String(2 * (w + h)), answerDisplay: `$${2 * (w + h)}\\text{ cm}$`,
                worked: `$P = 2(${w} + ${h}) = ${2 * (w + h)}\\text{ cm}$`,
                diagram: { type: 'rectangle', l: w, w: h, missing: 'perimeter' } };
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
                    worked: `$P = ${n} \\times ${s} = ${n * s}\\text{ cm}$` };
            }
            if (r < 0.7) {
                const a = ri(rng, 4, 14), b = ri(rng, 3, 12);
                const paraClue = rc(rng, [
                    `A parallelogram has side lengths $${a}\\text{ cm}$ and $${b}\\text{ cm}$. Find its perimeter.`,
                    `Two adjacent sides of a parallelogram are $${a}\\text{ cm}$ and $${b}\\text{ cm}$. Calculate its perimeter.`,
                    `A parallelogram has sides of $${a}\\text{ cm}$ and $${b}\\text{ cm}$. What is its perimeter?`,
                    `Work out the perimeter of a parallelogram with adjacent sides $${a}\\text{ cm}$ and $${b}\\text{ cm}$.`,
                ]);
                return { clue: paraClue,
                    answer: String(2 * (a + b)), answerDisplay: `$${2 * (a + b)}\\text{ cm}$`,
                    worked: `$P = 2(${a} + ${b}) = ${2 * (a + b)}\\text{ cm}$` };
            }
            const a = ri(rng, 4, 12), b = ri(rng, 4, 12), c = ri(rng, 4, 12);
            const triClue = rc(rng, [
                `A triangle has sides $${a}\\text{ cm}$, $${b}\\text{ cm}$ and $${c}\\text{ cm}$. Find its perimeter.`,
                `Find the perimeter of a triangle whose sides are $${a}\\text{ cm}$, $${b}\\text{ cm}$ and $${c}\\text{ cm}$.`,
                `Calculate the perimeter of a triangle with sides $${a}\\text{ cm}$, $${b}\\text{ cm}$ and $${c}\\text{ cm}$.`,
            ]);
            return { clue: triClue,
                answer: String(a + b + c), answerDisplay: `$${a + b + c}\\text{ cm}$`,
                worked: `$P = ${a} + ${b} + ${c} = ${a + b + c}\\text{ cm}$` };
        }
        // Hard
        const r = rng();
        if (r < 0.4) {
            // composite L-shape: six side lengths sum to the perimeter (= 2(W+H))
            const W = ri(rng, 8, 16), H = ri(rng, 6, 14), w = ri(rng, 2, W - 3), h = ri(rng, 2, H - 3);
            const sides = [W, h, w, H - h, W - w, H];
            const P = sides.reduce((x, y) => x + y, 0);
            const lClue = rc(rng, [
                `An L-shaped garden has sides of length $${sides.join(', ')}\\text{ m}$. Find its perimeter.`,
                `The L-shaped plot has sides of length $${sides.join(', ')}\\text{ m}$. Calculate its perimeter.`,
                `Find the perimeter of an L-shaped garden with sides of length $${sides.join(', ')}\\text{ m}$.`,
                `An L-shaped path has six sides of lengths $${sides.join(', ')}\\text{ m}$. Work out its perimeter.`,
                `Add the six side lengths $${sides.join(', ')}\\text{ m}$ of an L-shaped lawn to find its perimeter.`,
            ]);
            return { clue: lClue,
                answer: String(P), answerDisplay: `$${P}\\text{ m}$`,
                worked: `$P = ${sides.join(' + ')} = ${P}\\text{ m}$`,
                diagram: describedL({ W, H, p: w, q: H - h }, 'm') };
        }
        if (r < 0.7) {
            // perimeter given area and one side
            const l = ri(rng, 4, 15), w = ri(rng, 3, 12), A = l * w;
            const areaClue = rc(rng, [
                `A rectangle has area $${A}\\text{ cm}^2$ and width $${w}\\text{ cm}$. Find its perimeter.`,
                `The area of a rectangle is $${A}\\text{ cm}^2$ and its width is $${w}\\text{ cm}$. Calculate its perimeter.`,
                `A rectangle with area $${A}\\text{ cm}^2$ has a width of $${w}\\text{ cm}$. Find the perimeter of the rectangle.`,
                `A rectangle covers $${A}\\text{ cm}^2$ and is $${w}\\text{ cm}$ wide. Work out its perimeter.`,
            ]);
            return { clue: areaClue,
                answer: String(2 * (l + w)), answerDisplay: `$${2 * (l + w)}\\text{ cm}$`,
                worked: `$l = ${A} \\div ${w} = ${l}$, so $P = 2(${l} + ${w}) = ${2 * (l + w)}\\text{ cm}$` };
        }
        // missing side from a known perimeter
        const w = ri(rng, 5, 20), h = ri(rng, 4, 15), P = 2 * (w + h);
        const lenClue = rc(rng, [
            `A rectangle has perimeter $${P}\\text{ cm}$ and width $${h}\\text{ cm}$. Find its length.`,
            `Find the length of a rectangle with perimeter $${P}\\text{ cm}$ and width $${h}\\text{ cm}$.`,
            `A rectangle has a perimeter of $${P}\\text{ cm}$. Its width is $${h}\\text{ cm}$. What is its length?`,
        ]);
        return { clue: lenClue,
            answer: String(w), answerDisplay: `$${w}\\text{ cm}$`,
            worked: `$l = \\frac{${P}}{2} - ${h} = ${P / 2} - ${h} = ${w}\\text{ cm}$` };
    }

    if (op === 'circumference') {
        const r = ri(rng, 2, diff === 'Easy' ? 9 : 20), d = 2 * r;
        if (diff === 'Hard') {
            if (rng() < 0.5) {
                const radiusClue = rc(rng, [
                    `A circle has circumference $${d}\\pi\\text{ cm}$. Find its radius.`,
                    `A circle has circumference $${d}\\pi\\text{ cm}$. Calculate its radius.`,
                    `A circle has circumference $${d}\\pi\\text{ cm}$. Determine the radius.`,
                    `A circle has circumference $${d}\\pi\\text{ cm}$. What is its radius?`,
                ]);
                return { clue: radiusClue,
                    answer: String(r), answerDisplay: `$${r}\\text{ cm}$`,
                    worked: `$r = \\frac{C}{2\\pi} = \\frac{${d}\\pi}{2\\pi} = ${r}\\text{ cm}$` };
            }
            // arc length of a semicircle = πr (leave in terms of π)
            const arcClue = rc(rng, [
                `Find the arc length (curved edge) of a semicircle with radius $${r}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
                `Calculate the arc length of a semicircle with radius $${r}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
                `Determine the arc length of a semicircle of radius $${r}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
                `What is the arc length (curved edge) of a semicircle with radius $${r}\\text{ cm}$? Leave your answer in terms of $\\pi$.`,
            ]);
            return { clue: arcClue,
                answer: `${r}π`, answerDisplay: `$${r}\\pi\\text{ cm}$`,
                worked: `Arc $= \\tfrac{1}{2}\\times 2\\pi r = \\pi r = ${r}\\pi\\text{ cm}$` };
        }
        if (diff === 'Medium' && rng() < 0.45) {
            // numeric answer using π ≈ 3.14, rounded to 1 dp
            const Cnum = Math.round(3.14 * d * 10) / 10;
            const numClue = rc(rng, [
                `Find the circumference of a circle with diameter $${d}\\text{ cm}$. Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
                `Calculate the circumference of a circle with diameter $${d}\\text{ cm}$. Use $\\pi \\approx 3.14$, rounding your answer to 1 decimal place.`,
                `Determine the circumference of a circle with diameter $${d}\\text{ cm}$. Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
                `What is the circumference of a circle with diameter $${d}\\text{ cm}$? Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
            ]);
            return { clue: numClue,
                answer: String(Cnum), answerDisplay: `$${Cnum}\\text{ cm}$`,
                worked: `$C = \\pi d \\approx 3.14 \\times ${d} = ${Cnum}\\text{ cm}$` };
        }
        const useD = rng() < 0.5;
        const what = useD ? `diameter $${d}` : `radius $${r}`;
        const exactClue = rc(rng, [
            `Find the circumference of a circle with ${what}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Calculate the circumference of a circle with ${what}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Determine the circumference of a circle with ${what}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `What is the circumference of a circle with ${what}\\text{ cm}$? Leave your answer in terms of $\\pi$.`,
            `Work out the circumference of a circle with ${what}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Give the circumference of a circle with ${what}\\text{ cm}$ exactly, in terms of $\\pi$.`,
        ]);
        return { clue: exactClue,
            answer: `${d}π`, answerDisplay: `$${d}\\pi\\text{ cm}$`,
            worked: `$C = \\pi d = ${d}\\pi\\text{ cm}$` };
    }

    // unit-convert — Easy: whole-number single-step; Medium: decimals, worded
    // contexts and mixed units; Hard: area-unit conversions.
    return _genLengthConvert(rng, diff);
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
    if (diff === 'Hard') {
        // Area units: 1 m² = 10 000 cm², 1 cm² = 100 mm², 1 km² = 1 000 000 m²,
        // 1 ha = 10 000 m², 1 km² = 100 ha
        const AREA = [
            [10000, '\\text{m}^2', '\\text{cm}^2', '1\\text{ m}^2 = 10\\,000\\text{ cm}^2'],
            [100, '\\text{cm}^2', '\\text{mm}^2', '1\\text{ cm}^2 = 100\\text{ mm}^2'],
            [1000000, '\\text{km}^2', '\\text{m}^2', '1\\text{ km}^2 = 1\\,000\\,000\\text{ m}^2'],
            [10000, '\\text{ha}', '\\text{m}^2', '1\\text{ ha} = 10\\,000\\text{ m}^2'],
            [100, '\\text{km}^2', '\\text{ha}', '1\\text{ km}^2 = 100\\text{ ha}'],
        ];
        const [factor, bigU, smallU, rule] = rc(rng, AREA);
        if (rng() < 0.5) {
            const val = rng() < 0.5 ? ri(rng, 2, 9) : ri(rng, 11, 99) / 10;
            const out = _clean(val * factor);
            return { clue: rc(rng, [`Convert $${val}\\ ${bigU}$ to $${smallU}$.`, `Change $${val}\\ ${bigU}$ to $${smallU}$.`]),
                answer: String(out), answerDisplay: `$${_grp(out)}\\ ${smallU}$`,
                worked: `$${rule}$, so $${val} \\times ${_grp(factor)} = ${_grp(out)}\\ ${smallU}$` };
        }
        const m = rng() < 0.5 ? ri(rng, 2, 9) : ri(rng, 11, 99) / 10;
        const val = _clean(m * factor);
        return { clue: rc(rng, [`Convert $${_grp(val)}\\ ${smallU}$ to $${bigU}$.`, `Change $${_grp(val)}\\ ${smallU}$ to $${bigU}$.`]),
            answer: String(m), answerDisplay: `$${m}\\ ${bigU}$`,
            worked: `$${rule}$, so $${_grp(val)} \\div ${_grp(factor)} = ${m}\\ ${bigU}$` };
    }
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
