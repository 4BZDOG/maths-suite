// =============================================================
// generators/topics/measurement/properties.js
// Properties of Geometrical Figures: angle relationships (Stage 4),
// congruence, similarity, quadrilaterals and circle geometry (Stage 5).
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3d).
// =============================================================

import { fixedHU, rc, ri } from '../../genUtils.js';
import { genGeometry } from './geometryEngine.js';
import { RETRY, retry } from '../../shared/retry.js';
import { pickOp } from '../../shared/opPicker.js';
import { groupThin } from '../../shared/number.js';

// ---- Similar figures, Easy and Medium: the kinds beside the plain matching-side question ----
const _TRI_SIDES = [[3, 4, 5], [4, 5, 6], [5, 6, 7], [2, 3, 4], [5, 5, 8], [6, 8, 10]];
const _TRI_EVEN = [[4, 6, 8], [6, 8, 10], [4, 4, 6], [2, 4, 4], [8, 10, 12], [6, 6, 10]];
function _similarRatioEasyMore(rng, kind) {
    const k = rc(rng, [2, 3, 4, 5]);
    if (kind === 'reduce') {
        const small = ri(rng, 3, 10), big = small * k;
        const clue = rc(rng, [
            `Triangle B is a reduction of triangle A with scale factor $\\frac{1}{${k}}$. A side of triangle A is $${big}$ cm. Find the matching side of triangle B.`,
            `A triangle is reduced by a scale factor of $\\frac{1}{${k}}$. One side of the original triangle is $${big}$ cm. How long is the matching side of the reduced triangle?`,
            `A photo of a triangle is reduced with scale factor $\\frac{1}{${k}}$. A side of the original triangle is $${big}$ cm. Find the matching side in the reduced photo.`,
        ]);
        return { clue, answer: String(small), answerDisplay: `${small} cm`,
            worked: `Reduced side $= ${big} \\times \\frac{1}{${k}} = ${small}$ cm`,
            diagram: { type: 'similar', small: ['? cm', '', ''], big: [`${big} cm`, '', ''] } };
    }
    if (kind === 'factor') {
        const w = ri(rng, 2, 6);
        let h = ri(rng, 3, 9);
        if (h === w) h += 1;
        const clue = rc(rng, [
            `Rectangle A measures $${w}$ cm by $${h}$ cm. Rectangle B is {{concept:similar}} to A and measures $${w * k}$ cm by $${h * k}$ cm. What is the scale factor from A to B?`,
            `A rectangle $${w}$ cm by $${h}$ cm is enlarged to a similar rectangle $${w * k}$ cm by $${h * k}$ cm. Find the scale factor of the enlargement.`,
            `Two similar rectangles measure $${w}$ cm by $${h}$ cm and $${w * k}$ cm by $${h * k}$ cm. What scale factor takes the smaller rectangle to the larger one?`,
        ]);
        return { clue, answer: String(k), answerDisplay: `$${k}$`,
            worked: `Scale factor $= ${w * k} \\div ${w} = ${k}$ (and $${h * k} \\div ${h} = ${k}$ too)` };
    }
    if (kind === 'perimeter') {
        const [a, b, c] = rc(rng, _TRI_SIDES);
        const per = (a + b + c) * k;
        const clue = rc(rng, [
            `A triangle has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. It is enlarged with scale factor $${k}$. Find the perimeter of the enlarged triangle.`,
            `A triangle with sides $${a}$ cm, $${b}$ cm and $${c}$ cm is enlarged by scale factor $${k}$. What is the perimeter of the new triangle?`,
            `Triangle B is an enlargement of triangle A with scale factor $${k}$. Triangle A has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. Find the perimeter of triangle B.`,
        ]);
        return { clue, answer: String(per), answerDisplay: `${per} cm`,
            worked: `Sides of the enlarged triangle: $${a * k}$, $${b * k}$ and $${c * k}$ cm, so the perimeter is $${a * k} + ${b * k} + ${c * k} = ${per}$ cm`,
            diagram: { type: 'similar', small: [`${a} cm`, `${b} cm`, `${c} cm`], big: ['', '', ''] } };
    }
    // ratio: the scale factor written as a ratio of matching sides
    const s0 = ri(rng, 3, 10);
    const clue = rc(rng, [
        `Two similar shapes have matching sides in the ratio $1 : ${k}$. A side of the smaller shape is $${s0}$ cm. Find the matching side of the larger shape.`,
        `The sides of two similar triangles are in the ratio $1 : ${k}$. A side of the smaller triangle is $${s0}$ cm. How long is the matching side of the larger triangle?`,
        `Matching sides of two similar figures are in the ratio $1 : ${k}$. The smaller figure has a side of $${s0}$ cm. Find the matching side on the larger figure.`,
    ]);
    return { clue, answer: String(s0 * k), answerDisplay: `${s0 * k} cm`,
        worked: `The ratio $1 : ${k}$ means a scale factor of $${k}$, so the side is $${s0} \\times ${k} = ${s0 * k}$ cm` };
}
function _similarRatioMediumMore(rng, kind) {
    const k = rc(rng, [1.5, 2, 2.5, 3]);
    if (kind === 'rect-side') {
        const w = 2 * ri(rng, 2, 5);
        let h = 2 * ri(rng, 3, 7);
        if (h <= w) h = w + 2;
        const W = w * k, H = h * k;
        const clue = rc(rng, [
            `Rectangle A is $${w}$ cm by $${h}$ cm. Rectangle B is {{concept:similar}} to A, and its longer side is $${H}$ cm. Find the shorter side of rectangle B.`,
            `A rectangle measures $${w}$ cm by $${h}$ cm. A similar rectangle has a longer side of $${H}$ cm. How long is its shorter side?`,
            `Two rectangles are similar. The first is $${w}$ cm by $${h}$ cm, and the second has a longer side of $${H}$ cm. Find the second rectangle's shorter side.`,
        ]);
        return { clue, answer: String(W), answerDisplay: `${W} cm`,
            worked: `Scale factor $= \\frac{${H}}{${h}} = ${k}$. Shorter side $= ${w} \\times ${k} = ${W}$ cm.` };
    }
    if (kind === 'perimeter') {
        const [a, b, c] = rc(rng, _TRI_EVEN);
        const kk = rc(rng, [1.5, 2.5, 3]);
        const per = (a + b + c) * kk;
        const clue = rc(rng, [
            `The smaller of two similar triangles has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. The shortest side of the larger triangle is $${a * kk}$ cm. Find the perimeter of the larger triangle.`,
            `Two triangles are similar. The smaller has sides $${a}$ cm, $${b}$ cm and $${c}$ cm, and the larger has a shortest side of $${a * kk}$ cm. What is the perimeter of the larger triangle?`,
        ]);
        return { clue, answer: String(per), answerDisplay: `${per} cm`,
            worked: `Scale factor $= \\frac{${a * kk}}{${a}} = ${kk}$. Perimeter $= (${a} + ${b} + ${c}) \\times ${kk} = ${per}$ cm.`,
            diagram: { type: 'similar', small: [`${a} cm`, `${b} cm`, `${c} cm`], big: [`${a * kk} cm`, '', ''] } };
    }
    // test: are two rectangles similar? Matching sides must share one scale factor.
    const w = 2 * ri(rng, 2, 5);
    let h = 2 * ri(rng, 3, 7);
    if (h <= w) h = w + 2;
    const W = w * k, yes = rng() < 0.5;
    const H = yes ? h * k : h * k + rc(rng, [-2, -1, 1, 2]);
    const clue = rc(rng, [
        `Rectangle A is $${w}$ cm by $${h}$ cm and rectangle B is $${W}$ cm by $${H}$ cm. Are the rectangles {{concept:similar}}? Give a reason.`,
        `Is a $${w}$ cm by $${h}$ cm rectangle similar to a $${W}$ cm by $${H}$ cm rectangle? Explain using scale factors.`,
    ]);
    const kH = Math.round((H / h) * 1000) / 1000;
    return yes
        ? { clue, answer: 'Yes', answerDisplay: `Yes, both scale factors are $${k}$`,
            worked: `$${W} \\div ${w} = ${k}$ and $${H} \\div ${h} = ${k}$: the same, so they are similar.` }
        : { clue, answer: 'No', answerDisplay: 'No, the scale factors differ',
            worked: `$${W} \\div ${w} = ${k}$ but $${H} \\div ${h} ${Number.isInteger(H / h * 1000) ? '=' : '\\approx'} ${kH}$: different, so they are not similar.` };
}

// ---- Similar figures, Hard (Core, MA5-GEO-C-01): scale factors only, never area or volume ----
//   Four routines, each a different kind of problem from Medium (find a side from two matching sides):
//   a. two-step: the scale factor (as a fraction) is found from two matching sides, then used to reduce a side;
//   b. the scale factor as a decimal from two matching sides (terminating decimals only);
//   c. scale drawings / maps: 1 : n converted to a real distance, or a real distance to a map length;
//   d. two-step similar triangles: a line parallel to the base across a triangle, with a part-length given.
//   e-h (_similarRatioHardMore): named similar triangles, shadows, a map's scale from two lengths,
//   and the perimeter of a similar triangle.
function _similarRatioHard(rng) {
    const v = ri(rng, 0, 7);
    if (v >= 4) return _similarRatioHardMore(rng, ['named', 'shadow', 'map-scale', 'perimeter'][v - 4]);

    if (v === 0) {
        const [p, q] = rc(rng, [[1, 2], [1, 4], [3, 4], [2, 5], [3, 5], [1, 5], [3, 8], [5, 8], [3, 10], [7, 10], [2, 3], [3, 7]]);
        for (let t = 0; t < 8; t++) {
            const m = ri(rng, 2, 6);
            const big = q * m, small = p * m;
            const X = q * ri(rng, 2, 9);       // side on the large triangle, a multiple of q
            const ans = X / q * p;
            if ([big, small, X].includes(ans)) continue;
            const ph = rc(rng, [
                `A large triangle has a side of $${big}$ cm. A similar small triangle has the matching side $${small}$ cm. Using the scale factor from the large triangle to the small triangle, find the matching side on the small triangle for a side of $${X}$ cm on the large triangle.`,
                `Two similar triangles have matching sides of $${big}$ cm (large) and $${small}$ cm (small). Find the scale factor from large to small, then use it to reduce a side of $${X}$ cm on the large triangle.`,
                `A large figure is reduced to a similar small figure. A side of $${big}$ cm on the large figure matches a side of $${small}$ cm on the small figure. Work out the scale factor for the reduction, then find the small figure's length for a side of $${X}$ cm on the large figure.`,
            ]);
            return {
                clue: ph, answer: String(ans), answerDisplay: `${ans} cm`,
                worked: `Scale factor $= \\frac{${small}}{${big}} = \\frac{${p}}{${q}}$. Reduced side $= ${X} \\times \\frac{${p}}{${q}} = ${ans}$ cm.`,
            };
        }
        return null;
    }

    if (v === 1) {
        // Terminating decimal scale factors only (denominators 2, 4, 5, 8, 10, 20).
        const [p, q] = rc(rng, [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [3, 8], [1, 8], [3, 10], [7, 10], [9, 10], [1, 20]]);
        const m = ri(rng, 2, 6);
        const big = q * m, small = p * m;
        const ans = String(p / q);
        const ph = rc(rng, [
            `A large triangle has a side of $${big}$ cm. The matching side of a similar small triangle is $${small}$ cm. Find the scale factor from the large triangle to the small triangle as a decimal.`,
            `Two similar figures have matching sides of $${big}$ cm and $${small}$ cm. Write the scale factor from the larger figure to the smaller figure as a decimal.`,
            `A large shape is reduced to a similar small shape. A side of $${big}$ cm on the large shape matches a side of $${small}$ cm on the small shape. Give the scale factor of the reduction as a decimal.`,
        ]);
        return {
            clue: ph, answer: ans, answerDisplay: ans,
            worked: `Scale factor $= \\frac{${small}}{${big}} = \\frac{${p}}{${q}} = ${ans}$`,
        };
    }

    if (v === 2) {
        // Scale drawing or map: 1 : n. Every answer is a whole number or a terminating decimal.
        // 1:100 000 is left out: there 1 cm = 1 km, so the answer would be printed in the question.
        const n = rc(rng, [10000, 20000, 25000, 50000]);
        if (rng() < 0.5) {
            // Map length (cm, one decimal place) to actual distance (km).
            const Lt = ri(rng, 12, 60);                 // map length in tenths of a cm
            const cm = Lt * n / 10;                     // actual length in cm (whole)
            const ans = Number(fixedHU((cm / 100000), 6));
            const ph = rc(rng, [
                `On a map drawn to a scale of $1 : ${groupThin(n)}$, two towns are $${Lt / 10}$ cm apart. Find the actual distance between the towns in km.`,
                `A map has a scale of $1 : ${groupThin(n)}$. Two landmarks are $${Lt / 10}$ cm apart on the map. How far apart are they in real life, in km?`,
                `Using a scale of $1 : ${groupThin(n)}$, a distance on a map is $${Lt / 10}$ cm. Calculate the real distance in kilometres.`,
            ]);
            return {
                clue: ph, answer: String(ans), answerDisplay: `${ans} km`,
                worked: `Actual distance $= ${Lt / 10} \\times ${n} = ${cm}$ cm, and $${cm} \\div 100\\,000 = ${ans}$ km.`,
            };
        }
        // Real distance (km, one decimal place) to a map length (cm).
        const Dt = ri(rng, 10, 90);                     // real distance in tenths of a km
        const mapCm = Number(fixedHU((Dt * 10000 / n), 6));
        const ph = rc(rng, [
            `A road is $${Dt / 10}$ km long. How long is it on a map drawn to a scale of $1 : ${groupThin(n)}$? Give your answer in cm.`,
            `A map is drawn to a scale of $1 : ${groupThin(n)}$. A walking track is $${Dt / 10}$ km long. Find its length on the map in cm.`,
        ]);
        return {
            clue: ph, answer: String(mapCm), answerDisplay: `${mapCm} cm`,
            worked: `$${Dt / 10}$ km $= ${Dt * 10000}$ cm, and $${Dt * 10000} \\div ${n} = ${mapCm}$ cm.`,
        };
    }

    // Two-step similar triangles: DE is parallel to BC, with D on AB and E on AC.
    const a = ri(rng, 2, 8), b = ri(rng, 2, 10), t = ri(rng, 2, 5);
    const d = a * t, bc = t * (a + b);              // DE = a t, so BC = DE × (a + b) / a = t (a + b)
    const ph = rc(rng, [
        `In triangle $ABC$, $D$ is on $AB$ and $E$ is on $AC$, with $DE$ parallel to $BC$. $AD = ${a}$ cm, $DB = ${b}$ cm and $DE = ${d}$ cm. Find the length of $BC$.`,
        `Triangle $ABC$ has $DE$ parallel to $BC$, with $D$ on $AB$ and $E$ on $AC$. If $AD = ${a}$ cm, $DB = ${b}$ cm and $DE = ${d}$ cm, calculate $BC$.`,
        `A line $DE$ is drawn parallel to the base $BC$ of triangle $ABC$, with $D$ on $AB$ and $E$ on $AC$. Given $AD = ${a}$ cm, $DB = ${b}$ cm and $DE = ${d}$ cm, find $BC$.`,
    ]);
    return {
        clue: ph, answer: String(bc), answerDisplay: `${bc} cm`,
        worked: `$AB = ${a} + ${b} = ${a + b}$ cm, so the scale factor is $\\frac{${a + b}}{${a}}$. $BC = ${d} \\times \\frac{${a + b}}{${a}} = ${bc}$ cm.`,
    };
}

function _similarRatioHardMore(rng, kind) {
    if (kind === 'named') {
        // AB : PQ = s : t, so QR = BC × t / s.
        for (let tries = 0; tries < 10; tries++) {
            const a = ri(rng, 2, 5), b = ri(rng, 2, 9), s = ri(rng, 2, 6), t = ri(rng, 2, 6);
            if (a === b || s === t) continue;
            const AB = a * s, BC = b * s, PQ = a * t, QR = b * t;
            if ([AB, BC, PQ].includes(QR)) continue;
            const [T1, T2] = rc(rng, [['ABC', 'PQR'], ['LMN', 'XYZ'], ['DEF', 'STU']]);
            const [A, B, C] = T1.split(''), [P2, Q, R2] = T2.split('');
            const ph = rc(rng, [
                `Triangle $${T1}$ is similar to triangle $${T2}$, with $${A}$ matching $${P2}$, $${B}$ matching $${Q}$ and $${C}$ matching $${R2}$. $${A}${B} = ${AB}$ cm, $${B}${C} = ${BC}$ cm and $${P2}${Q} = ${PQ}$ cm. Find $${Q}${R2}$.`,
                `In similar triangles $${T1}$ and $${T2}$, the vertices match in order ($${A}$ to $${P2}$, $${B}$ to $${Q}$, $${C}$ to $${R2}$). Given $${A}${B} = ${AB}$ cm, $${B}${C} = ${BC}$ cm and $${P2}${Q} = ${PQ}$ cm, find the length of $${Q}${R2}$.`,
            ]);
            return {
                clue: ph, answer: String(QR), answerDisplay: `${QR} cm`,
                worked: `Scale factor $= \\frac{${P2}${Q}}{${A}${B}} = \\frac{${PQ}}{${AB}} = \\frac{${t}}{${s}}$, so $${Q}${R2} = ${BC} \\times \\frac{${t}}{${s}} = ${QR}$ cm.`,
            };
        }
        return null;
    }
    if (kind === 'shadow') {
        // The post and the tree make similar triangles with their shadows.
        let h10, s0, k, h0, S, ans;
        do {
            h10 = ri(rng, 12, 19); s0 = rc(rng, [2, 3, 4, 5]); k = ri(rng, 3, 8);
            h0 = h10 / 10; S = s0 * k; ans = Number((h10 * k / 10).toFixed(2));
        } while ([h0, s0, S].includes(ans));
        const [obj, big] = rc(rng, [['post', 'tree'], ['person', 'building'], ['stick', 'flagpole']]);
        const ph = rc(rng, [
            `A $${h0}$ m ${obj} casts a shadow $${s0}$ m long. At the same time, a ${big} casts a shadow $${S}$ m long. Find the height $h$ of the ${big}, in metres.`,
            `At one time of day, a ${obj} of height $${h0}$ m has a $${s0}$ m shadow and a nearby ${big} has a $${S}$ m shadow. The two make similar triangles. Find the ${big}'s height $h$ in metres.`,
        ]);
        return {
            clue: ph, answer: String(ans), answerDisplay: `${ans} m`,
            worked: `Scale factor $= \\frac{${S}}{${s0}} = ${k}$, so $h = ${h0} \\times ${k} = ${ans}$ m.`,
        };
    }
    if (kind === 'map-scale') {
        // A map length and the real distance give the scale 1 : n.
        const n = rc(rng, [10000, 20000, 25000, 50000]), L = ri(rng, 2, 20);
        const D = Number((L * n / 100000).toFixed(6));
        const ph = rc(rng, [
            `On a map, a road that is $${D}$ km long is drawn $${L}$ cm long. Write the scale of the map in the form $1 : n$.`,
            `Two towns $${D}$ km apart are $${L}$ cm apart on a map. Find the map's scale, written as $1 : n$.`,
        ]);
        return {
            clue: ph, answer: `1:${n}`, answerDisplay: `$1 : ${groupThin(n)}$`,
            worked: `$${D}$ km $= ${groupThin(D * 100000)}$ cm, and $${groupThin(D * 100000)} \\div ${L} = ${groupThin(n)}$, so the scale is $1 : ${groupThin(n)}$.`,
        };
    }
    // perimeter: the scale factor from the shortest sides, then the perimeter scales by it.
    for (let tries = 0; tries < 10; tries++) {
        const [a, b, c] = rc(rng, [[3, 4, 5], [4, 5, 7], [5, 6, 8], [4, 6, 7], [6, 8, 9], [2, 3, 4], [5, 7, 10], [3, 5, 7]]);
        const k = rc(rng, [2, 3, 4, 1.5, 2.5]);
        const s = a * k, per = (a + b + c) * k;
        if (!Number.isInteger(s) || !Number.isInteger(per) || [a, b, c, s].includes(per)) continue;
        const ph = rc(rng, [
            `A triangle has sides of $${a}$ cm, $${b}$ cm and $${c}$ cm. A similar triangle has its shortest side $${s}$ cm. Find the perimeter of the similar triangle.`,
            `The sides of a triangle are $${a}$ cm, $${b}$ cm and $${c}$ cm. It is enlarged to a similar triangle whose shortest side is $${s}$ cm. What is the perimeter of the enlarged triangle?`,
        ]);
        return {
            clue: ph, answer: String(per), answerDisplay: `${per} cm`,
            worked: `Scale factor $= \\frac{${s}}{${a}} = ${k}$, and the perimeter $= (${a} + ${b} + ${c}) \\times ${k} = ${per}$ cm.`,
        };
    }
    return null;
}

// ---- Similar figures: area and volume ratios (Path, MA5-GEO-P-01) ----
//   Easy:   area of an enlargement from the linear scale factor k (answer k² × area).
//   Medium: volume from k (answer k³ × volume), or the linear scale factor k from two areas.
//   Hard:   go between area and volume ratios: area ratio -> volume, area ratio -> length,
//           volume ratio -> area.
// Two similar figures or boxes, captioned with what the question gives.
const _pair = (solid, small, big) => ({ type: 'similar-pair', solid, small: { cap: small }, big: { cap: big } });

function _similarAreaVolume(rng, diff) {
    if (diff === 'Easy') {
        const k = rc(rng, [2, 3, 4, 5]);
        const areaSmall = ri(rng, 5, 20);
        const areaLarge = areaSmall * k * k;
        const ph = rc(rng, [
            `Two similar figures have a scale factor of $${k}$. The area of the smaller figure is $${areaSmall}$ cm². Find the area of the larger figure.`,
            `A figure is enlarged by a scale factor of $${k}$ to give a similar figure. If the smaller figure has an area of $${areaSmall}$ cm², what is the area of the larger figure?`,
            `Two similar shapes have linear scale factor $${k}$. The smaller shape has area $${areaSmall}$ cm². Calculate the area of the larger shape.`,
            `The area of a small figure is $${areaSmall}$ cm². A similar, larger figure has a linear scale factor of $${k}$. Find the area of the larger figure.`,
            `A small figure has area $${areaSmall}$ cm². It is enlarged, with a linear scale factor of $${k}$, to a similar figure. What is the area of the enlarged figure?`,
            `The linear scale factor between two similar figures is $${k}$. If the smaller figure has area $${areaSmall}$ cm², find the area of the larger figure.`,
        ]);
        return {
            clue: ph, answer: String(areaLarge), answerDisplay: `$${areaLarge}$ cm²`,
            worked: `Area ratio $= ${k}^2 = ${k * k}$. Larger area $= ${areaSmall} \\times ${k * k} = ${areaLarge}$ cm².`,
            diagram: _pair(false, `Area = ${areaSmall} cm²`, 'Area = ?'),
        };
    }

    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // Volume from the linear scale factor.
            const k = rc(rng, [2, 3, 4]);
            const vSmall = ri(rng, 2, 20);
            const vLarge = vSmall * k * k * k;
            const ph = rc(rng, [
                `Two similar prisms have a linear scale factor of $${k}$. The smaller prism has a volume of $${vSmall}$ cm³. Find the volume of the larger prism.`,
                `A solid is enlarged by a linear scale factor of $${k}$ to give a similar solid. The original has a volume of $${vSmall}$ cm³. Calculate the volume of the enlarged solid.`,
                `Two similar containers have a linear scale factor of $${k}$ between them. The smaller container holds $${vSmall}$ cm³. What is the volume of the larger container?`,
                `The linear scale factor between two similar solids is $${k}$. If the smaller solid has a volume of $${vSmall}$ cm³, find the volume of the larger solid.`,
                `A small model has a volume of $${vSmall}$ cm³. The full-size model is similar, with a linear scale factor of $${k}$. Find the volume of the full-size model.`,
            ]);
            return {
                clue: ph, answer: String(vLarge), answerDisplay: `$${vLarge}$ cm³`,
                worked: `Volume ratio $= ${k}^3 = ${k ** 3}$. Larger volume $= ${vSmall} \\times ${k ** 3} = ${vLarge}$ cm³.`,
                diagram: _pair(true, `V = ${vSmall} cm³`, 'V = ?'),
            };
        }
        // Linear scale factor from two areas: k = √(larger / smaller).
        const k = rc(rng, [2, 3, 4, 5]);
        const aSmall = ri(rng, 2, 20);
        const aLarge = aSmall * k * k;
        if (aSmall === k || aLarge === k) return null;
        const ph = rc(rng, [
            `Two similar figures have areas of $${aSmall}$ cm² and $${aLarge}$ cm². Find the linear scale factor from the smaller figure to the larger figure.`,
            `The areas of two similar shapes are $${aSmall}$ cm² and $${aLarge}$ cm². What is the linear scale factor between the shapes?`,
            `A shape with area $${aSmall}$ cm² is enlarged to a similar shape with area $${aLarge}$ cm². Find the linear scale factor of the enlargement.`,
            `Two similar figures have areas $${aSmall}$ cm² and $${aLarge}$ cm². Calculate the linear scale factor from the smaller to the larger figure.`,
        ]);
        return {
            clue: ph, answer: String(k), answerDisplay: String(k),
            worked: `Area ratio $= \\frac{${aLarge}}{${aSmall}} = ${k * k}$, so the linear scale factor $= \\sqrt{${k * k}} = ${k}$.`,
            diagram: _pair(false, `Area = ${aSmall} cm²`, `Area = ${aLarge} cm²`),
        };
    }

    // Hard
    const v = ri(rng, 0, 2);
    if (v === 0) {
        // Ratio of areas p² : q² gives k = p / q; the volume of the larger solid is V × (q / p)³.
        const [p, q] = rc(rng, [[2, 3], [2, 5], [3, 4], [3, 5], [4, 5], [5, 6], [3, 7]]);
        const m = ri(rng, 1, 6);
        const V = p ** 3 * m, ans = q ** 3 * m;
        if ([V, p * p, q * q].includes(ans)) return null;
        const ph = rc(rng, [
            `Two similar prisms have surface areas in the ratio $${p * p} : ${q * q}$. The smaller prism has a volume of $${V}$ cm³. Find the volume of the larger prism.`,
            `The surface areas of two similar solids are in the ratio $${p * p}:${q * q}$. If the smaller solid has a volume of $${V}$ cm³, calculate the volume of the larger solid.`,
        ]);
        return {
            clue: ph, answer: String(ans), answerDisplay: `$${ans}$ cm³`,
            worked: `Linear scale factor $= \\sqrt{\\frac{${p * p}}{${q * q}}} = \\frac{${p}}{${q}}$. Larger volume $= ${V} \\times \\frac{${q ** 3}}{${p ** 3}} = ${ans}$ cm³.`,
            diagram: _pair(true, `V = ${V} cm³`, 'V = ?'),
        };
    }
    if (v === 1) {
        // Ratio of areas p² : q² and a side of the smaller figure: the matching side is side × q / p.
        const [p, q] = rc(rng, [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6]]);
        const s = ri(rng, 2, 9);
        const side = p * s, ans = q * s;
        if ([side, p * p, q * q].includes(ans)) return null;
        const ph = rc(rng, [
            `Two similar shapes have areas in the ratio $${p * p} : ${q * q}$. A side of the smaller shape is $${side}$ cm. Find the length of the matching side on the larger shape.`,
            `The areas of two similar figures are in the ratio $${p * p}:${q * q}$. One side of the smaller figure measures $${side}$ cm. Calculate the matching side of the larger figure.`,
        ]);
        return {
            clue: ph, answer: String(ans), answerDisplay: `${ans} cm`,
            worked: `Length scale factor $= \\sqrt{\\frac{${p * p}}{${q * q}}} = \\frac{${p}}{${q}}$. Matching side $= ${side} \\times \\frac{${q}}{${p}} = ${ans}$ cm.`,
            diagram: { type: 'similar-pair', small: { side: `${side} cm` }, big: { side: '? cm' } },
        };
    }
    // Ratio of volumes p³ : q³ gives k = p / q; the area of the smaller solid is A × (p / q)².
    const [p, q] = rc(rng, [[2, 3], [2, 5], [3, 4], [3, 5], [4, 5]]);
    const m = ri(rng, 1, 6);
    const A = q * q * m, ans = p * p * m;
    if ([A, p ** 3, q ** 3].includes(ans)) return null;
    const ph = rc(rng, [
        `Two similar containers have volumes in the ratio $${p ** 3} : ${q ** 3}$. The larger container has a surface area of $${A}$ cm². Find the surface area of the smaller container.`,
        `The volumes of two similar solids are in the ratio $${p ** 3}:${q ** 3}$. If the larger solid has a surface area of $${A}$ cm², calculate the surface area of the smaller solid.`,
    ]);
    return {
        clue: ph, answer: String(ans), answerDisplay: `$${ans}$ cm²`,
        worked: `Linear scale factor $= \\frac{${p}}{${q}}$. Smaller area $= ${A} \\times \\frac{${p * p}}{${q * q}} = ${ans}$ cm².`,
        diagram: _pair(true, 'SA = ?', `SA = ${A} cm²`),
    };
}

// ============================================================
// PROPERTIES OF GEOMETRICAL FIGURES (Stage 5)
// Congruence tests, similarity ratio, quadrilateral properties
// ============================================================
// ============================================================
// CIRCLE GEOMETRY (Stage 5 Path, MA5-CIR-P-01)
// Circle theorems. Diagrams are drawn in units of the radius with centre O at (0,0);
// point index -1 in a diagram means O. Every answer gives the angle (or length) and
// the theorem that justifies it.
// ============================================================
const _onCirc = (deg) => ({ x: Math.cos(deg * Math.PI / 180), y: Math.sin(deg * Math.PI / 180) });

function _genCircleGeometry(rng, diff) {
    if (diff === 'Easy') {
        const k = ri(rng, 0, 3);
        if (k === 0) {
            // Angle at the centre is twice the angle at the circumference (one step)
            const t = ri(rng, 20, 75);
            const A = 200, B = 200 + 2 * t, C = 20 + t;
            const pA = _onCirc(A), pB = _onCirc(B), pC = _onCirc(C);
            return {
                clue: rc(rng, [
                    `$A$, $B$ and $C$ lie on a circle with centre $O$, and $\\angle ACB = ${t}$°. Find $\\angle AOB$.`,
                    `Points $A$, $B$ and $C$ are on a circle with centre $O$. $\\angle ACB = ${t}$°. Calculate $\\angle AOB$.`,
                    `The circle has centre $O$. $\\angle ACB = ${t}$° where $C$ is on the circle. Find $\\angle AOB$, the angle at the centre standing on the same arc $AB$.`,
                ]),
                answer: String(2 * t),
                answerDisplay: `$${2 * t}$° (angle at centre = 2 × circumference angle)`,
                worked: `Angle at the centre is twice the angle at the circumference: $\\angle AOB = 2 \\times ${t}° = ${2 * t}°$.`,
                diagram: { type: 'circle-theorem', essential: true,
                    pts: [{ n: 'A', ...pA }, { n: 'B', ...pB }, { n: 'C', ...pC }],
                    edges: [[0, 2], [2, 1], [-1, 0], [-1, 1]],
                    angles: [{ at: -1, from: 0, to: 1, v: '?' }, { at: 2, from: 0, to: 1, v: `${t}°` }] },
            };
        }
        if (k === 1) {
            // Angle in a semicircle is 90° (one step)
            const c = ri(rng, 50, 130);
            return {
                clue: rc(rng, [
                    `$AB$ is a diameter of a circle with centre $O$, and $C$ is another point on the circle. Find $\\angle ACB$.`,
                    `Points $A$, $B$ and $C$ lie on a circle. $AB$ is a diameter. Find $\\angle ACB$.`,
                    `$AB$ is a diameter of the circle, centre $O$. $C$ is any point on the circle, not $A$ or $B$. Find $\\angle ACB$.`,
                ]),
                answer: '90',
                answerDisplay: '$90$° (angle in a semicircle)',
                worked: 'An angle in a semicircle is a right angle, so $\\angle ACB = 90°$.',
                diagram: { type: 'circle-theorem', essential: true,
                    pts: [{ n: 'A', x: -1, y: 0 }, { n: 'B', x: 1, y: 0 }, { n: 'C', ..._onCirc(c) }],
                    edges: [[0, 1], [0, 2], [2, 1]],
                    angles: [{ at: 2, from: 0, to: 1, v: '?' }] },
            };
        }
        if (k === 2) {
            // Opposite angles of a cyclic quadrilateral are supplementary (one step)
            const a = ri(rng, 60, 120);
            const x4 = Math.round((360 - 2 * a) * 0.4), x1 = Math.round(a * 0.6), x2 = 2 * a - x1;
            const pA = 200, pB = pA + x4, pC = pB + x1, pD = pC + x2;
            return {
                clue: rc(rng, [
                    `$ABCD$ is a cyclic quadrilateral (all four vertices lie on a circle). $\\angle DAB = ${a}$°. Find $\\angle BCD$.`,
                    `Quadrilateral $ABCD$ has all its vertices on a circle. $\\angle DAB = ${a}$°. Calculate $\\angle BCD$.`,
                    `$A$, $B$, $C$ and $D$ lie on a circle, in that order. $\\angle DAB = ${a}$°. Find the angle $\\angle BCD$.`,
                ]),
                answer: String(180 - a),
                answerDisplay: `$${180 - a}$° (opposite angles of a cyclic quad sum to 180°)`,
                worked: `Opposite angles of a cyclic quadrilateral add to $180°$: $\\angle BCD = 180 - ${a} = ${180 - a}°$.`,
                diagram: { type: 'circle-theorem', essential: true,
                    pts: [{ n: 'A', ..._onCirc(pA) }, { n: 'B', ..._onCirc(pB) }, { n: 'C', ..._onCirc(pC) }, { n: 'D', ..._onCirc(pD) }],
                    edges: [[0, 1], [1, 2], [2, 3], [3, 0]],
                    angles: [{ at: 0, from: 3, to: 1, v: `${a}°` }, { at: 2, from: 1, to: 3, v: '?' }] },
            };
        }
        // Angles in the same segment are equal (one step)
        // Chord AB subtends 2t on the minor arc, so C and D (on the major arc) both see it at t
        const t = ri(rng, 25, 75);
        const pA = 200, pB = 200 + 2 * t, major = 360 - 2 * t;
        const pC = pB + ri(rng, Math.round(major * 0.15), Math.round(major * 0.4));
        const pD = pB + ri(rng, Math.round(major * 0.6), Math.round(major * 0.85));
        return {
            clue: rc(rng, [
                `$A$, $B$, $C$ and $D$ lie on a circle, and $\\angle ACB = ${t}$°. Find $\\angle ADB$.`,
                `Points $A$, $B$, $C$ and $D$ are on the same circle. $\\angle ACB = ${t}$°. Calculate $\\angle ADB$.`,
                `$C$ and $D$ are both on the same arc $AB$ of a circle. $\\angle ACB = ${t}$°. Find $\\angle ADB$.`,
            ]),
            answer: String(t),
            answerDisplay: `$${t}$° (angles in the same segment are equal)`,
            worked: `Angles subtended by the same arc $AB$ are equal, so $\\angle ADB = \\angle ACB = ${t}°$.`,
            diagram: { type: 'circle-theorem', essential: true,
                pts: [{ n: 'A', ..._onCirc(pA) }, { n: 'B', ..._onCirc(pB) }, { n: 'C', ..._onCirc(pC) }, { n: 'D', ..._onCirc(pD) }],
                edges: [[0, 1], [0, 2], [2, 1], [0, 3], [3, 1]],
                angles: [{ at: 2, from: 0, to: 1, v: `${t}°` }, { at: 3, from: 0, to: 1, v: '?' }] },
        };
    }

    if (diff === 'Medium') {
        const k = ri(rng, 0, 2);
        if (k === 0) {
            // Isosceles triangle from two radii, then the angle at the circumference (two steps)
            const t = ri(rng, 15, 70);
            const a0 = ri(rng, 0, 359), arc = 180 - 2 * t;
            const bDeg = a0 + arc, cDeg = (bDeg + a0 + 360) / 2;
            return {
                clue: rc(rng, [
                    `$O$ is the centre of a circle, and $A$, $B$ and $C$ are points on it, with $C$ on the major arc $AB$. $OA$ and $OB$ are radii and $\\angle OAB = ${t}$°. Find $\\angle ACB$.`,
                    `The centre of a circle is $O$. $C$ lies on the major arc $AB$. Given $\\angle OAB = ${t}$° and $OA = OB$ (radii), find $\\angle ACB$.`,
                ]),
                answer: String(90 - t),
                answerDisplay: `$${90 - t}$° (half the angle at the centre)`,
                worked: `Triangle $OAB$ is isosceles, so $\\angle AOB = 180 - 2 \\times ${t} = ${arc}°$. Then $\\angle ACB = \\frac{1}{2} \\times ${arc} = ${90 - t}°$.`,
                diagram: { type: 'circle-theorem', essential: true,
                    pts: [{ n: 'A', ..._onCirc(a0) }, { n: 'B', ..._onCirc(bDeg) }, { n: 'C', ..._onCirc(cDeg) }],
                    edges: [[-1, 0], [-1, 1], [0, 1], [0, 2], [2, 1]],
                    angles: [{ at: 0, from: -1, to: 1, v: `${t}°` }, { at: 2, from: 0, to: 1, v: '?' }] },
            };
        }
        if (k === 1) {
            // Tangent is perpendicular to the radius, then the angle sum of triangle OAT (two steps)
            const t = ri(rng, 25, 55), a0 = ri(rng, 0, 359);
            const cs = Math.cos(t * Math.PI / 180);
            const T = { x: Math.cos((a0 + t) * Math.PI / 180) / cs, y: Math.sin((a0 + t) * Math.PI / 180) / cs };
            const A = _onCirc(a0);
            return {
                clue: rc(rng, [
                    `$AT$ is a tangent to a circle with centre $O$, touching the circle at $A$. $\\angle AOT = ${t}$°. Find $\\angle ATO$.`,
                    `$T$ is a point outside a circle with centre $O$. $TA$ is a tangent touching the circle at $A$. $\\angle AOT = ${t}$°. Calculate $\\angle ATO$.`,
                ]),
                answer: String(90 - t),
                answerDisplay: `$${90 - t}$° (tangent is perpendicular to the radius)`,
                worked: `The tangent is perpendicular to the radius, so $\\angle OAT = 90°$. Then $\\angle ATO = 180 - 90 - ${t} = ${90 - t}°$.`,
                diagram: { type: 'circle-theorem', essential: true,
                    pts: [{ n: 'A', ...A }, { n: 'T', ...T }],
                    edges: [[-1, 0], [0, 1], [-1, 1]],
                    angles: [{ at: 0, from: -1, to: 1, right: true }, { at: -1, from: 0, to: 1, v: `${t}°` }, { at: 1, from: -1, to: 0, v: '?' }] },
            };
        }
        // Two tangents from an external point are equal: kite OAPB has right angles (two steps)
        const p = ri(rng, 60, 120), c = 180 - p, h = c / 2;
        const pP = { x: 1 / Math.cos(h * Math.PI / 180), y: 0 };
        return {
            clue: rc(rng, [
                `$PA$ and $PB$ are tangents to a circle with centre $O$, touching the circle at $A$ and $B$. $\\angle APB = ${p}$°. Find $\\angle AOB$.`,
                `Two tangents from the point $P$ touch a circle, centre $O$, at $A$ and $B$. $\\angle APB = ${p}$°. Calculate $\\angle AOB$.`,
            ]),
            answer: String(c),
            answerDisplay: `$${c}$° (quadrilateral OAPB, right angles at A and B)`,
            worked: `Quadrilateral $OAPB$ has right angles at $A$ and $B$ (tangent perpendicular to radius), so $\\angle AOB = 360 - 90 - 90 - ${p} = ${c}°$.`,
            diagram: { type: 'circle-theorem', essential: true,
                pts: [{ n: 'A', ..._onCirc(-h) }, { n: 'B', ..._onCirc(h) }, { n: 'P', ...pP }],
                edges: [[-1, 0], [-1, 1], [2, 0], [2, 1], [-1, 2, 'dash']],
                angles: [{ at: 0, from: -1, to: 2, right: true }, { at: 1, from: -1, to: 2, right: true },
                    { at: 2, from: 0, to: 1, v: `${p}°` }, { at: -1, from: 0, to: 1, v: '?' }] },
        };
    }

    // Hard: a chord and Pythagoras, or a tangent length and Pythagoras
    // Triples with a/c >= 0.3, so the drawn chord keeps clear of the centre
    const [a, b, c] = rc(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [20, 21, 29]]);
    const kk = rc(rng, [1, 2]);
    if (rng() < 0.5) {
        // Chord: radius c, distance a from the centre to the chord, half-chord b (Pythagoras)
        const R = c * kk, dist = a * kk, half = b * kk;
        return {
            clue: rc(rng, [
                `A circle has centre $O$ and radius $${R}$ cm. A chord $AB$ is $${dist}$ cm from $O$, measured along the perpendicular from $O$ to the chord, which meets it at $M$. Find the length of $AB$.`,
                `The radius of a circle, centre $O$, is $${R}$ cm. The perpendicular from $O$ to the chord $AB$ has length $${dist}$ cm. Calculate the length of $AB$.`,
                `Chord $AB$ of a circle with centre $O$ is bisected by the perpendicular from $O$, which has length $${dist}$ cm. If the radius is $${R}$ cm, find the length of $AB$.`,
                `A chord $AB$ is $${dist}$ cm from the centre $O$ of a circle of radius $${R}$ cm. Find the full length of the chord $AB$.`,
            ]),
            answer: String(2 * half),
            answerDisplay: `${2 * half} cm`,
            worked: `The perpendicular from $O$ bisects the chord, so $\\frac{AB}{2} = \\sqrt{${R}^2 - ${dist}^2} = ${half}$ cm, and $AB = ${2 * half}$ cm.`,
            diagram: { type: 'circle-theorem', essential: true,
                pts: [{ n: 'A', x: -b / c, y: -a / c }, { n: 'B', x: b / c, y: -a / c }, { n: '', x: 0, y: -a / c }],
                edges: [[-1, 0], [-1, 1], [-1, 2, 'dash'], [0, 1]],
                angles: [{ at: 2, from: -1, to: 0, right: true }],
                lengths: [{ from: -1, to: 0, v: `${R} cm`, away: 2 }, { from: -1, to: 2, v: `${dist} cm`, away: 0 }, { from: 0, to: 1, v: '?' }] },
        };
    }
    // Tangent: radius a, centre-to-point distance c, tangent length b (Pythagoras)
    const r = a * kk, OP = c * kk, tl = b * kk;
    return {
        clue: rc(rng, [
            `$PT$ is a tangent to a circle with centre $O$, touching the circle at $T$. The radius is $${r}$ cm and $OP = ${OP}$ cm. Find the length of the tangent $PT$.`,
            `A tangent $PT$ touches a circle, centre $O$, at $T$. If $OT = ${r}$ cm and $OP = ${OP}$ cm, calculate $PT$.`,
            `From an external point $P$, a tangent $PT$ touches a circle with centre $O$ at $T$. Given $OT = ${r}$ cm and $OP = ${OP}$ cm, find the tangent length $PT$.`,
            `$P$ is $${OP}$ cm from the centre $O$ of a circle of radius $${r}$ cm. Find the length of the tangent from $P$ to the circle.`,
        ]),
        answer: String(tl),
        answerDisplay: `${tl} cm`,
        worked: `The tangent is perpendicular to the radius, so $PT = \\sqrt{${OP}^2 - ${r}^2} = ${tl}$ cm.`,
        diagram: { type: 'circle-theorem', essential: true,
            pts: [{ n: 'T', x: a / c, y: b / c }, { n: 'P', x: c / a, y: 0 }],
            edges: [[-1, 0], [0, 1], [-1, 1, 'dash']],
            angles: [{ at: 0, from: -1, to: 1, right: true }],
            lengths: [{ from: -1, to: 0, v: `${r} cm`, away: 1 }, { from: -1, to: 1, v: `${OP} cm`, away: 0 }, { from: 0, to: 1, v: '?' }] },
    };
}

function genPropsOfFigures(rng, diff, allowedOps) {
    return retry(() => genPropsOfFiguresOnce(rng, diff, allowedOps), 100);
}

function genPropsOfFiguresOnce(rng, diff, allowedOps) {
    const OPS = ['congruent-tests', 'similar-ratio', 'similar-area-volume', 'quad-properties', 'circle-geometry'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);

    if (op === 'circle-geometry') return _genCircleGeometry(rng, diff);

    if (op === 'congruent-tests') {
        const tests = [
            { name: 'SSS', desc: 'three pairs of equal sides' },
            { name: 'SAS', desc: 'two equal sides and the included angle' },
            { name: 'AAS', desc: 'two equal angles and a side that is not between them' },
            { name: 'RHS', desc: 'right angle, equal hypotenuse and one equal side' },
        ];
        if (diff === 'Easy') {
            const t = rc(rng, tests);
            // Named wordings: the triangle names are maths, so each name pair is its own question
            // (4 pairs x 4 tests = 16), on top of the four unnamed wordings.
            const [n1, n2] = rc(rng, [['ABC', 'DEF'], ['PQR', 'XYZ'], ['LMN', 'STU'], ['JKL', 'GHI']]);
            const clue = rc(rng, [
                    `Two triangles share ${t.desc}. State the {{concept:congruence test}} that applies.`,
                    `Two triangles have ${t.desc}. Which {{concept:congruence test}} applies?`,
                    `Two triangles have ${t.desc}. Name the test that proves they are congruent.`,
                    `Triangles $${n1}$ and $${n2}$ share ${t.desc}. State the {{concept:congruence test}} that applies.`,
                    `Triangles $${n1}$ and $${n2}$ have ${t.desc}. Which {{concept:congruence test}} applies?`,
                ]);
            return {
                clue,
                answer: t.name,
                answerDisplay: t.name,
                noWorking: true,
                worked: `${t.desc} → ${t.name}`,
                // A clue that names the triangles has its vertex letters on the diagram.
                diagram: { type: 'congruent', test: t.name, ...(clue.includes(`$${n1}$`) ? { names: [n1, n2] } : {}) },
            };
        }
        if (diff === 'Medium') {
            // The matching marks on the two triangles are the evidence; name the test they prove.
            // Twelve vertex-letter pairs x five named wordings + two unnamed = 62 wordings per test.
            const t = rc(rng, tests);
            const [n1, n2] = rc(rng, [
                ['ABC', 'DEF'], ['PQR', 'XYZ'], ['LMN', 'STU'], ['JKL', 'GHI'],
                ['BCD', 'EFG'], ['KLM', 'NOP'], ['RST', 'UVW'], ['FGH', 'JKM'],
                ['TUV', 'WXY'], ['CDE', 'HIJ'], ['MNO', 'PQS'], ['ORS', 'ABX'],
            ]);
            const clue = rc(rng, [
                    'The markings show the equal sides and angles in two triangles. Which {{concept:congruence test}} proves the triangles are congruent?',
                    'Equal sides and angles are marked on each triangle. State the {{concept:congruence test}} that proves they are congruent.',
                    `Triangles $${n1}$ and $${n2}$ are marked as shown. Which {{concept:congruence test}} proves they are congruent?`,
                    `Triangles $${n1}$ and $${n2}$ have equal parts marked. State the {{concept:congruence test}} that proves they are congruent.`,
                    `Use the markings on triangles $${n1}$ and $${n2}$ to name the {{concept:congruence test}} that proves they are congruent.`,
                    `Triangles $${n1}$ and $${n2}$ are marked with equal sides and angles. Name the {{concept:congruence test}} that proves they are congruent.`,
                    `The marks on triangles $${n1}$ and $${n2}$ show which parts are equal. Which {{concept:congruence test}} proves they are congruent?`,
                ]);
            return {
                clue,
                answer: t.name,
                answerDisplay: t.name,
                worked: `The marks show ${t.desc} → ${t.name}.`,
                diagram: { type: 'congruent', test: t.name, essential: true, ...(clue.includes(`$${n1}$`) ? { names: [n1, n2] } : {}) },
            };
        }
        // Hard: given measurements, identify the test and find a missing value
        const trip = rng() < 0.5 ? rc(rng, [[5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15]]) : null;
        const a = trip ? trip[0] : ri(rng, 5, 12), b = trip ? trip[1] : ri(rng, 5, 12);
        const c = Math.round(Math.sqrt(a * a + b * b) * 100) / 100;
        const isClean = Number.isInteger(c);
        if (isClean) {
            return {
                clue: rc(rng, [
                    `Triangle PQR has a right angle at Q, with $PQ = ${a}$ cm and $QR = ${b}$ cm. Triangle XYZ has a right angle at Y with $XY = ${a}$ cm and hypotenuse $XZ = ${c}$ cm. Are these triangles congruent? State the test.`,
                    `Triangles ABC and DEF each have a right angle, at B and at E. In ABC, $AB = ${a}$ cm and $BC = ${b}$ cm. In DEF, $DE = ${a}$ cm and the hypotenuse $DF = ${c}$ cm. Are they congruent? State the test.`,
                    `Two right-angled triangles each have a hypotenuse of $${c}$ cm and a shorter side of $${a}$ cm. Are they congruent? State the test.`,
                ]),
                answer: 'Yes, RHS',
                answerDisplay: 'Yes, RHS',
                worked: `Both have a right angle, equal side ($${a}$ cm) and equal hypotenuse ($${c}$ cm) → RHS, so they are congruent.`,
            };
        }
        const ang = ri(rng, 30, 80);
        return {
            clue: rc(rng, [
                `Two triangles both have sides $${a}$ cm and $${b}$ cm with an included angle of $${ang}°$. Are they congruent? State the test.`,
                `Triangles ABC and DEF have $AB = ${a}$ cm, $AC = ${b}$ cm and $\\angle A = ${ang}$°, and $DE = ${a}$ cm, $DF = ${b}$ cm and $\\angle D = ${ang}$°. State the congruence test that applies.`,
                `Two triangles have two sides of $${a}$ cm and $${b}$ cm, with an included angle of $${ang}$° between them. Are they congruent? State the test.`,
                `Two triangles have a pair of sides $${a}$ cm and $${b}$ cm, with the angle of $${ang}$° held between them. What test, if any, shows they are congruent?`,
                `Triangle LMN has $LM = ${a}$ cm and $MN = ${b}$ cm, with $\\angle M = ${ang}$°. Triangle RST has $RS = ${a}$ cm and $ST = ${b}$ cm, with $\\angle S = ${ang}$°. Are they congruent? State the test.`,
            ]),
            answer: 'Yes, SAS',
            answerDisplay: 'Yes, SAS',
            worked: `Two equal sides ($${a}$ cm, $${b}$ cm) and the included angle ($${ang}°$) → SAS, so they are congruent.`,
        };
    }

    if (op === 'similar-ratio') {
        if (diff === 'Easy') {
            // Stage 5 Core has only this op for the topic, so Easy mixes five one-step kinds:
            // enlarge a side, reduce one (fraction scale factor), find the scale factor,
            // the perimeter of an enlarged triangle, and a scale factor given as a ratio.
            const kind = rc(rng, ['enlarge', 'reduce', 'factor', 'perimeter', 'ratio']);
            if (kind !== 'enlarge') return _similarRatioEasyMore(rng, kind);
            const k = rc(rng, [2, 3, 4, 5]);
            const orig = ri(rng, 3, 10);
            const image = orig * k;
            const ph = rc(rng, [
                `Two triangles are {{concept:similar}} with scale factor $${k}$. A side on the smaller triangle is $${orig}$ cm. Find the matching side on the larger triangle.`,
                `Two similar triangles have scale factor $${k}$. A side on the smaller triangle measures $${orig}$ cm. What is the corresponding side on the larger triangle?`,
                `The larger of two similar triangles is an enlargement with scale factor $${k}$. A side of the smaller triangle is $${orig}$ cm. Find the matching side of the larger triangle.`,
                `A small triangle is enlarged by scale factor $${k}$ to form a similar large triangle. One side of the small triangle is $${orig}$ cm. Calculate the length of the matching side in the large triangle.`,
                `A small triangle is enlarged with scale factor $${k}$. One side of the small triangle is $${orig}$ cm. Find the matching side on the enlarged triangle.`,
                `Two similar triangles are related by scale factor $${k}$. A side of the smaller one measures $${orig}$ cm. Calculate the matching side on the larger one.`,
                `Two similar triangles have scale factor $${k}$ between them. If a side on the smaller triangle is $${orig}$ cm, what is the matching side on the larger triangle?`,
                `Two similar triangles have scale factor $${k}$. The smaller triangle has a side of $${orig}$ cm. Work out the corresponding side on the larger triangle.`,
                `The smaller of two similar triangles has a side of $${orig}$ cm. The two triangles have scale factor $${k}$. How long is the matching side on the larger triangle?`,
                `A triangle is enlarged to a similar triangle with scale factor $${k}$. A side of the original triangle is $${orig}$ cm. How long is the matching side of the enlarged triangle?`,
                `Triangle B is an enlargement of triangle A with scale factor $${k}$. A side of triangle A is $${orig}$ cm. Find the matching side of triangle B.`,
                `Triangle Y is similar to triangle X, with scale factor $${k}$ from X to Y. A side of X is $${orig}$ cm. What is the length of the matching side of Y?`,
            ]);
            return {
                clue: ph,
                answer: String(image),
                answerDisplay: `${image} cm`,
                worked: `Scaled side $= ${orig} \\times ${k} = ${image}$ cm`,
                diagram: { type: 'similar', small: [`${orig} cm`, '', ''], big: ['? cm', '', ''] },
            };
        }
        if (diff === 'Medium') {
            // Four two-step kinds: the scale factor from a matching pair then a side (below),
            // a missing rectangle side, an enlarged triangle's perimeter, and whether two
            // rectangles are similar.
            const kind = rc(rng, ['pair', 'pair', 'rect-side', 'perimeter', 'test']);
            if (kind !== 'pair') return _similarRatioMediumMore(rng, kind);
            // Find the scale factor, then a missing side
            // The asked side must be a different side of PQR from the given pair, and its
            // matching length must not already appear in the clue (else the answer is given).
            const k = rc(rng, [2, 3, 4, 1.5, 2.5]);
            const a = ri(rng, 4, 10);
            const aImg = a * k;
            if (!Number.isInteger(aImg)) return null;
            let b = ri(rng, 3, 8);
            for (let t = 0; t < 12 && (b === a || [a, aImg].includes(b * k) || !Number.isInteger(b * k)); t++) b = ri(rng, 3, 8);
            const bImg = b * k;
            if (b === a || !Number.isInteger(bImg) || [a, aImg, b].includes(bImg)) return null;
            const ph = rc(rng, [
                `Two similar triangles have corresponding sides $${a}$ cm and $${aImg}$ cm. Find the side corresponding to $${b}$ cm.`,
                `Two similar triangles have a pair of corresponding sides of $${a}$ cm and $${aImg}$ cm. What is the length of the side that corresponds to $${b}$ cm?`,
                `Triangles ABC and DEF are similar. If $${a}$ cm in ABC matches $${aImg}$ cm in DEF, find the length in DEF that matches $${b}$ cm in ABC.`,
                `Two similar triangles have corresponding sides $${a}$ cm and $${aImg}$ cm. Calculate the side corresponding to a side of $${b}$ cm.`,
                `Triangles PQR and STU are similar. The side $${a}$ cm in PQR matches the side $${aImg}$ cm in STU. Find the side in STU that matches the $${b}$ cm side of PQR.`,
                `The lengths $${a}$ cm and $${aImg}$ cm are matching sides of two similar triangles. Find the matching length for a side of $${b}$ cm.`,
                `Triangles JKL and MNO are similar. The side $${a}$ cm in JKL matches the side $${aImg}$ cm in MNO. What is the length in MNO that matches the $${b}$ cm side of JKL?`,
                `Two similar triangles have a pair of matching sides, $${a}$ cm and $${aImg}$ cm. Find the length of the side matching a side of $${b}$ cm.`,
                `If two similar triangles have corresponding sides of $${a}$ cm and $${aImg}$ cm, what is the length that corresponds to $${b}$ cm?`,
                `Two similar triangles are drawn with sides $${a}$ cm and $${aImg}$ cm matching each other. Find the matching side for a $${b}$ cm side.`,
                `In two similar triangles, a side of $${a}$ cm corresponds to a side of $${aImg}$ cm. Find the side that corresponds to a side of $${b}$ cm.`,
                `A pair of similar triangles has sides $${a}$ cm and $${aImg}$ cm in matching positions. Find the length in the same position as a $${b}$ cm side.`,
            ]);
            return {
                clue: ph,
                answer: String(bImg),
                answerDisplay: `${bImg} cm`,
                worked: `Scale factor $= \\frac{${aImg}}{${a}} = ${k}$. Missing side $= ${b} \\times ${k} = ${bImg}$ cm.`,
                diagram: { type: 'similar', small: [`${a} cm`, `${b} cm`, ''], big: [`${aImg} cm`, '? cm', ''] },
            };
        }
        return _similarRatioHard(rng);
    }

    if (op === 'similar-area-volume') return _similarAreaVolume(rng, diff);

    // quad-properties
    // Each shape: Easy descriptions (each one true of that shape only, 23 in all) and the
    // Medium facts (sym = lines of symmetry, rot = order of rotational symmetry,
    // pairs = pairs of parallel sides, bisect / eqDiag = diagonals bisect / are equal).
    const quads = [
        { name: 'square', sym: 4, rot: 4, pairs: 2, bisect: true, eqDiag: true, descs: [
            'four equal sides and four right angles',
            'four right angles and all sides equal',
            'four equal sides and equal diagonals that meet at right angles',
            'four right angles and diagonals that bisect each other at right angles',
        ] },
        { name: 'rectangle', sym: 2, rot: 2, pairs: 2, bisect: true, eqDiag: true, descs: [
            'four right angles, two pairs of equal opposite sides and adjacent sides of different lengths',
            'four right angles and adjacent sides of different lengths',
            'four right angles and two pairs of parallel sides with unequal adjacent sides',
        ] },
        { name: 'rhombus', sym: 2, rot: 2, pairs: 2, bisect: true, eqDiag: false, descs: [
            'four equal sides and opposite angles equal but no right angles',
            'four equal sides and no right angles',
            'four equal sides and diagonals that bisect each other at right angles but are unequal',
            'four equal sides and two pairs of parallel sides with no right angles',
        ] },
        { name: 'parallelogram', sym: 0, rot: 2, pairs: 2, bisect: true, eqDiag: false, descs: [
            'two pairs of parallel sides with unequal adjacent sides and no right angles',
            'rotational symmetry of order 2 but no lines of symmetry',
            'opposite sides equal and parallel with no lines of symmetry',
            'two pairs of parallel sides and opposite angles equal, with no right angles and unequal adjacent sides',
        ] },
        { name: 'trapezium', sym: 0, rot: 1, pairs: 1, bisect: false, eqDiag: false, descs: [
            'exactly one pair of parallel sides',
            'one pair of parallel sides and diagonals that do not bisect each other',
            'exactly one pair of parallel sides and no equal sides',
        ] },
        { name: 'kite', sym: 1, rot: 1, pairs: 0, bisect: false, eqDiag: false, descs: [
            'two pairs of adjacent equal sides but not all four sides equal',
            'two pairs of adjacent equal sides and one diagonal that bisects the other at right angles',
            'two pairs of adjacent equal sides and no parallel sides',
            'one pair of opposite equal angles and two pairs of adjacent equal sides',
        ] },
    ];
    if (diff === 'Easy') {
        // 23 descriptions x 9 frames = 207 wordings, so a set of 12 seldom repeats one.
        const q = rc(rng, quads);
        const d = rc(rng, q.descs);
        const ph = rc(rng, [
            `Name the quadrilateral with ${d}.`,
            `Which quadrilateral has ${d}?`,
            `Identify the quadrilateral that has ${d}.`,
            `What is the name of the quadrilateral with ${d}?`,
            `A quadrilateral has ${d}. What is its name?`,
            `Which type of quadrilateral has ${d}?`,
            `Give the name of the quadrilateral that has ${d}.`,
            `Which quadrilateral is described as having ${d}?`,
            `Name the shape that is a quadrilateral with ${d}.`,
        ]);
        return { clue: ph, answer: q.name, answerDisplay: q.name, noWorking: true, worked: `${d} → ${q.name}` };
    }
    if (diff === 'Medium') {
        // Five facts about each shape, 168 wordings in all; the answer is a count or Yes / No.
        const form = ri(rng, 0, 4);
        const q = rc(rng, quads);
        const n = q.name;
        if (form === 0) {
            return {
                clue: rc(rng, [
                    `How many lines of {{concept:symmetry}} does a ${n} have?`,
                    `Count the lines of {{concept:symmetry}} in a ${n}.`,
                    `State the number of lines of {{concept:symmetry}} of a ${n}.`,
                    `How many lines of {{concept:symmetry}} are there in a ${n}?`,
                    `Find the number of lines of {{concept:symmetry}} of a ${n}.`,
                    `What number of lines of {{concept:symmetry}} does a ${n} have?`,
                ]),
                answer: String(q.sym),
                answerDisplay: `${q.sym}`,
                noWorking: true,
                worked: `A ${q.name} has ${q.sym} line${q.sym !== 1 ? 's' : ''} of symmetry.`,
            };
        }
        if (form === 1) {
            return {
                clue: rc(rng, [
                    `What is the order of {{concept:rotational symmetry}} of a ${n}?`,
                    `State the order of {{concept:rotational symmetry}} of a ${n}.`,
                    `Find the order of {{concept:rotational symmetry}} of a ${n}.`,
                    `Give the order of {{concept:rotational symmetry}} for a ${n}.`,
                    `Determine the order of {{concept:rotational symmetry}} of a ${n}.`,
                    `What is the {{concept:rotational symmetry}} order of a ${n}?`,
                ]),
                answer: String(q.rot),
                answerDisplay: `${q.rot}`,
                noWorking: true,
                worked: `A ${q.name} fits onto itself ${q.rot} time${q.rot !== 1 ? 's' : ''} in a full turn, so its order is ${q.rot}.`,
            };
        }
        if (form === 2) {
            return {
                clue: rc(rng, [
                    `How many pairs of {{concept:parallel}} sides does a ${n} have?`,
                    `Count the pairs of {{concept:parallel}} sides in a ${n}.`,
                    `State the number of pairs of {{concept:parallel}} sides of a ${n}.`,
                    `How many pairs of {{concept:parallel}} sides are there in a ${n}?`,
                    `Find the number of pairs of {{concept:parallel}} sides in a ${n}.`,
                    `What number of pairs of {{concept:parallel}} sides does a ${n} have?`,
                ]),
                answer: String(q.pairs),
                answerDisplay: `${q.pairs}`,
                noWorking: true,
                worked: `A ${q.name} has ${q.pairs} pair${q.pairs !== 1 ? 's' : ''} of parallel sides.`,
            };
        }
        if (form === 3) {
            return {
                clue: rc(rng, [
                    `Do the diagonals of a ${n} {{concept:bisect}} each other? Answer yes or no.`,
                    `Do the diagonals of a ${n} cut each other in half? Answer yes or no.`,
                    `Does a ${n} have diagonals that {{concept:bisect}} each other? Answer yes or no.`,
                    `Are the diagonals of a ${n} bisected by each other? Answer yes or no.`,
                    `Do the two diagonals of a ${n} bisect each other? Answer yes or no.`,
                    `Do the diagonals of a ${n} meet at their midpoints? Answer yes or no.`,
                ]),
                answer: q.bisect ? 'Yes' : 'No',
                answerDisplay: q.bisect ? 'Yes' : 'No',
                noWorking: true,
                worked: `The diagonals of a ${q.name} ${q.bisect ? 'bisect' : 'do not bisect'} each other.`,
            };
        }
        // "always" matters: an isosceles trapezium has equal diagonals, but not every trapezium does.
        return {
            clue: rc(rng, [
                `Are the diagonals of a ${n} always equal in length? Answer yes or no.`,
                `Do the diagonals of a ${n} always have equal lengths? Answer yes or no.`,
                `Is one diagonal of a ${n} always the same length as the other? Answer yes or no.`,
                `Are both diagonals of every ${n} the same length? Answer yes or no.`,
                `Do the diagonals of a ${n} always measure the same? Answer yes or no.`,
                `Are the two diagonals of a ${n} always equal? Answer yes or no.`,
            ]),
            answer: q.eqDiag ? 'Yes' : 'No',
            answerDisplay: q.eqDiag ? 'Yes' : 'No',
            noWorking: true,
            worked: `The diagonals of a ${q.name} ${q.eqDiag ? 'are always equal' : 'are not always equal'} in length${q.name === 'trapezium' ? ' (an isosceles trapezium has equal diagonals, but not every trapezium does)' : ''}.`,
        };
    }
    // Hard: find missing angle in a quadrilateral
    const a1 = ri(rng, 60, 110), a2 = ri(rng, 60, 110), a3 = ri(rng, 50, 100);
    const a4 = 360 - a1 - a2 - a3;
    if (a4 < 30 || a4 > 170) return RETRY;
    const ph = rc(rng, [
        `A quadrilateral has angles $${a1}°$, $${a2}°$, and $${a3}°$. Find the {{concept:fourth angle}}.`,
        `Three angles of a quadrilateral are $${a1}°$, $${a2}°$ and $${a3}°$. Calculate the {{concept:fourth angle}}.`,
        `A quadrilateral has three angles of $${a1}°$, $${a2}°$ and $${a3}°$. Find the size of the {{concept:fourth angle}}.`,
        `Find the {{concept:fourth angle}} of a quadrilateral whose other three angles are $${a1}°$, $${a2}°$ and $${a3}°$.`,
        `Three angles of a quadrilateral measure $${a1}°$, $${a2}°$ and $${a3}°$. What is the {{concept:fourth angle}}?`,
        `The angles of a quadrilateral are $${a1}°$, $${a2}°$ and $${a3}°$, and the fourth angle is unknown. Find the fourth angle.`,
        `Find the missing angle of a quadrilateral whose other three angles are $${a1}°$, $${a2}°$ and $${a3}°$. Give the {{concept:fourth angle}} in degrees.`,
        `Three of the four interior angles of a quadrilateral are $${a1}°$, $${a2}°$ and $${a3}°$. Work out the size of the fourth angle.`,
        `The first three angles of a quadrilateral are $${a1}°$, $${a2}°$ and $${a3}°$. Work out the {{concept:fourth angle}}.`,
        `Find the {{concept:fourth angle}} of a quadrilateral when three of its angles are $${a1}°$, $${a2}°$ and $${a3}°$.`,
        `A quadrilateral has interior angles $${a1}°$, $${a2}°$ and $${a3}°$ and one unknown angle. What is the {{concept:fourth angle}}?`,
        `Calculate the {{concept:fourth angle}} of a quadrilateral with angles $${a1}°$, $${a2}°$, $${a3}°$ and one unknown angle.`,
    ]);
    return {
        clue: ph,
        answer: String(a4),
        answerDisplay: `$${a4}°$`,
        worked: `Angle sum $= 360°$. Fourth angle $= 360 - ${a1} - ${a2} - ${a3} = ${a4}°$.`,
        diagram: { type: 'quad-angles', angles: [a1, a2, a3, '?'] },
    };
}

// ---- Properties of Geometrical Figures: angle relationships (S4)
//      + congruence / similarity / quadrilateral properties (S5) ----
export function genProperties(rng, diff, allowedOps, opts = {}) {
    const GEO = ['angles'];
    const PROP = ['congruent-tests', 'similar-ratio', 'similar-area-volume', 'quad-properties', 'circle-geometry'];
    const useGeo = GEO.filter(k => allowedOps.includes(k));
    const useProp = PROP.filter(k => allowedOps.includes(k));
    if (useProp.length && (!useGeo.length || rng() < 0.5)) {
        return genPropsOfFigures(rng, diff, useProp, opts);
    }
    if (useGeo.length) return genGeometry(rng, diff, useGeo, opts);
    return null;
}
